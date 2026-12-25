import { supabase } from '../supabase';
import type {
  AdminAccount,
  CampaignRecord,
  CategoryRecord,
  DisputeRecord,
  ProductRecord,
  ReturnRecord,
  ReviewRecord,
  SupportTicket,
  VendorRecord,
  WithdrawalRecord,
} from '../types';
import type { BackendAdapter, BackendErrorCode, BackendResult, ExpectationId } from './contracts';
import { mapCategory } from './read-client';
import { unavailableBackend } from './unavailable';

export type RefreshSlice = 'catalog' | 'lists' | 'settings' | 'queues';
export type RefreshHandler = (slice: RefreshSlice) => Promise<void> | void;

function classifyError(message: string): BackendErrorCode {
  const m = message.toLowerCase();
  if (
    m.includes('administrator privileges') ||
    m.includes('super_admin') ||
    m.includes('permission') ||
    m.includes('not authorized') ||
    m.includes('denied') ||
    m.includes('rls')
  ) {
    return 'unauthorized';
  }
  if (
    m.includes('invalid') ||
    m.includes('required') ||
    m.includes('cannot') ||
    m.includes('no longer') ||
    m.includes('not found') ||
    m.includes('already')
  ) {
    return 'validation_error';
  }
  return 'request_failed';
}

function failLive<T>(expectation: ExpectationId, message: string): BackendResult<T> {
  return {
    ok: false,
    expectation,
    code: classifyError(message),
    message,
  };
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `category-${Date.now()}`;
}

async function runRpc(
  expectation: ExpectationId,
  fn: string,
  args: Record<string, unknown>,
): Promise<BackendResult<Record<string, unknown>>> {
  if (!supabase) {
    return {
      ok: false,
      expectation,
      code: 'backend_not_connected',
      message: `Supabase client is not configured — ${expectation}`,
    };
  }
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) {
      return failLive(expectation, error.message);
    }
    const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
    if (payload.success === false) {
      return failLive(expectation, String(payload.error || 'Operation rejected by server.'));
    }
    return { ok: true, data: payload };
  } catch (e) {
    return failLive(expectation, e instanceof Error ? e.message : 'Unexpected backend error.');
  }
}

export function createLiveBackend(onRefresh?: RefreshHandler): BackendAdapter {
  const refresh = async (slice: RefreshSlice) => {
    if (onRefresh) await onRefresh(slice);
  };

  return {
    ...unavailableBackend,

    products: {
      ...unavailableBackend.products,
      async setFeatured(id: string, featured: boolean): Promise<BackendResult<ProductRecord>> {
        const res = featured
          ? await runRpc('BE-029', 'set_orbid_featured_product', { p_product_id: id, p_display_order: 0 })
          : await runRpc('BE-029', 'remove_orbid_featured_product', { p_product_id: id });
        if (!res.ok) return res;
        await refresh('catalog');
        return {
          ok: true,
          data: {
            id,
            title: '',
            description: '',
            vendor: '—',
            vendorId: '',
            category: '',
            subcategory: '',
            price: 0,
            stock: 0,
            status: 'live',
            featured,
            images: [],
            updatedAt: new Date().toISOString(),
          },
        };
      },
    },

    categories: {
      ...unavailableBackend.categories,
      async create(input: { name: string; parentId: string | null }): Promise<BackendResult<CategoryRecord>> {
        if (!supabase) return unavailableBackend.categories.create(input);
        const name = input.name.trim();
        if (!name) return failLive('BE-032', 'Category name is required.');
        try {
          const { data, error } = await supabase
            .from('orbid_categories')
            .insert({
              name,
              slug: slugify(name),
              parent_id: input.parentId,
              is_active: true,
            })
            .select('*')
            .single();
          if (error) return failLive('BE-032', error.message);
          await refresh('catalog');
          return { ok: true, data: mapCategory(data as Record<string, unknown>) };
        } catch (e) {
          return failLive('BE-032', e instanceof Error ? e.message : 'Failed to create category.');
        }
      },

      async setVisibility(id: string, active: boolean): Promise<BackendResult<CategoryRecord>> {
        if (!supabase) return unavailableBackend.categories.setVisibility(id, active);
        try {
          const { data, error } = await supabase
            .from('orbid_categories')
            .update({ is_active: active })
            .eq('id', id)
            .select('*')
            .single();
          if (error) return failLive('BE-033', error.message);
          await refresh('catalog');
          return { ok: true, data: mapCategory(data as Record<string, unknown>) };
        } catch (e) {
          return failLive('BE-033', e instanceof Error ? e.message : 'Failed to update category visibility.');
        }
      },
    },

    vendors: {
      ...unavailableBackend.vendors,
      async decideDocument(
        id: string,
        docName: string,
        decision: 'approved' | 'rejected',
      ): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.decideDocument(id, docName, decision);
        try {
          const { data: docs, error: lookupError } = await supabase
            .from('orbid_kyc_documents')
            .select('id, status')
            .eq('user_id', id)
            .eq('doc_type', docName)
            .order('created_at', { ascending: false })
            .limit(1);
          if (lookupError) return failLive('BE-048', lookupError.message);
          const doc = docs?.[0] as { id?: string; status?: string } | undefined;
          if (!doc?.id) return failLive('BE-048', `No KYC document "${docName}" found for this vendor.`);
          const rpcDecision = decision === 'approved' ? 'verified' : 'rejected';
          const res = await runRpc('BE-048', 'decide_orbid_kyc_document', {
            p_document_id: doc.id,
            p_decision: rpcDecision,
            p_notes: null,
          });
          if (!res.ok) return res;
          await refresh('lists');
          return { ok: true, data: { id } as VendorRecord };
        } catch (e) {
          return failLive('BE-048', e instanceof Error ? e.message : 'Failed to decide KYC document.');
        }
      },

      async approve(id: string): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.approve(id);
        try {
          const { data: apps, error: lookupError } = await supabase
            .from('orbid_capability_applications')
            .select('id')
            .eq('user_id', id)
            .order('submitted_at', { ascending: false })
            .limit(1);
          if (lookupError) return failLive('BE-049', lookupError.message);
          const appId = (apps?.[0] as { id?: string } | undefined)?.id;
          const res = appId
            ? await runRpc('BE-049', 'decide_orbid_capability_application', {
                p_application_id: appId,
                p_decision: 'approved',
                p_notes: null,
              })
            : await runRpc('BE-049', 'decide_seller_verification', {
                p_seller_id: id,
                p_decision: 'approved',
                p_notes: null,
              });
          if (!res.ok) return res;
          await refresh('lists');
          return { ok: true, data: { id } as VendorRecord };
        } catch (e) {
          return failLive('BE-049', e instanceof Error ? e.message : 'Failed to approve vendor.');
        }
      },

      async reject(id: string, reason: string): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.reject(id, reason);
        try {
          const { data: apps, error: lookupError } = await supabase
            .from('orbid_capability_applications')
            .select('id')
            .eq('user_id', id)
            .order('submitted_at', { ascending: false })
            .limit(1);
          if (lookupError) return failLive('BE-050', lookupError.message);
          const appId = (apps?.[0] as { id?: string } | undefined)?.id;
          const res = appId
            ? await runRpc('BE-050', 'decide_orbid_capability_application', {
                p_application_id: appId,
                p_decision: 'rejected',
                p_notes: reason || null,
              })
            : await runRpc('BE-050', 'decide_seller_verification', {
                p_seller_id: id,
                p_decision: 'rejected',
                p_notes: reason || null,
              });
          if (!res.ok) return res;
          await refresh('lists');
          return { ok: true, data: { id } as VendorRecord };
        } catch (e) {
          return failLive('BE-050', e instanceof Error ? e.message : 'Failed to reject vendor.');
        }
      },
    },

    finance: {
      ...unavailableBackend.finance,
      async forwardWithdrawal(id: string, note?: string): Promise<BackendResult<WithdrawalRecord>> {
        const res = await runRpc('BE-086', 'forward_orbid_withdrawal', {
          p_withdrawal_id: id,
          p_notes: note ?? null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as WithdrawalRecord };
      },

      async decideWithdrawal(
        id: string,
        decision: 'approved' | 'rejected',
        note?: string,
      ): Promise<BackendResult<WithdrawalRecord>> {
        const rpcDecision = decision === 'approved' ? 'processing' : 'rejected';
        const res = await runRpc('BE-087', 'decide_orbid_withdrawal', {
          p_withdrawal_id: id,
          p_decision: rpcDecision,
          p_provider_reference: null,
          p_notes: note ?? null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as WithdrawalRecord };
      },

      async markWithdrawalPaid(id: string): Promise<BackendResult<WithdrawalRecord>> {
        const res = await runRpc('BE-088', 'decide_orbid_withdrawal', {
          p_withdrawal_id: id,
          p_decision: 'successful',
          p_provider_reference: null,
          p_notes: null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as WithdrawalRecord };
      },
    },

    chinese: {
      ...unavailableBackend.chinese,
      async decideWithdrawal(
        id: string,
        decision: 'approved' | 'rejected',
        note?: string,
      ): Promise<BackendResult<WithdrawalRecord>> {
        const res = await runRpc('BE-117', 'decide_chinese_withdrawal', {
          p_withdrawal_id: id,
          p_decision: decision,
          p_notes: note ?? null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as WithdrawalRecord };
      },
    },

    customers: {
      ...unavailableBackend.customers,
      async respondSupport(id: string, response: string): Promise<BackendResult<SupportTicket>> {
        const res = await runRpc('BE-067', 'admin_respond_support_request', {
          p_id: id,
          p_response: response,
          p_status: 'in_progress',
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id } as SupportTicket };
      },

      async setSupportStatus(id: string, status: SupportTicket['status']): Promise<BackendResult<SupportTicket>> {
        const res = await runRpc('BE-068', 'admin_respond_support_request', {
          p_id: id,
          p_response: null,
          p_status: status,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id } as SupportTicket };
      },
    },

    orders: {
      ...unavailableBackend.orders,
      async decideReturn(id: string, decision: 'approved' | 'rejected'): Promise<BackendResult<ReturnRecord>> {
        const expectation: ExpectationId = decision === 'approved' ? 'BE-076' : 'BE-077';
        const res = decision === 'approved'
          ? await runRpc(expectation, 'resolve_orbid_return', {
              p_return_id: id,
              p_outcome: 'refund',
              p_notes: null,
            })
          : await runRpc(expectation, 'respond_orbid_return', {
              p_return_id: id,
              p_action: 'reject',
              p_notes: 'Rejected by admin',
            });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as ReturnRecord };
      },

      async resolveDispute(id: string, resolution: string): Promise<BackendResult<DisputeRecord>> {
        const res = await runRpc('BE-079', 'resolve_orbid_dispute', {
          p_dispute_id: id,
          p_resolution: 'resolved',
          p_notes: resolution.trim() || null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as DisputeRecord };
      },
    },

    promotions: {
      ...unavailableBackend.promotions,
      async decideCampaign(
        id: string,
        decision: 'live' | 'rejected',
        reason?: string,
      ): Promise<BackendResult<CampaignRecord>> {
        const rpcDecision = decision === 'live' ? 'approved' : 'rejected';
        const res = await runRpc('BE-125', 'decide_ad_campaign', {
          p_campaign_id: id,
          p_decision: rpcDecision,
          p_reason: reason ?? null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id } as CampaignRecord };
      },

      async setFeaturedProduct(id: string, featured: boolean): Promise<BackendResult<ProductRecord>> {
        const res = featured
          ? await runRpc('BE-130', 'set_orbid_featured_product', { p_product_id: id, p_display_order: 0 })
          : await runRpc('BE-130', 'remove_orbid_featured_product', { p_product_id: id });
        if (!res.ok) return res;
        await refresh('catalog');
        return {
          ok: true,
          data: {
            id,
            title: '',
            description: '',
            vendor: '—',
            vendorId: '',
            category: '',
            subcategory: '',
            price: 0,
            stock: 0,
            status: 'live',
            featured,
            images: [],
            updatedAt: new Date().toISOString(),
          },
        };
      },
    },

    trust: {
      ...unavailableBackend.trust,
      async setReviewVisibility(id: string, visible: boolean): Promise<BackendResult<ReviewRecord>> {
        if (!supabase) return unavailableBackend.trust.setReviewVisibility(id, visible);
        try {
          const { data: reports, error: lookupError } = await supabase
            .from('orbid_review_reports')
            .select('id')
            .eq('review_id', id)
            .order('created_at', { ascending: false })
            .limit(1);
          if (lookupError) return failLive('BE-141', lookupError.message);
          const reportId = (reports?.[0] as { id?: string } | undefined)?.id;
          if (!reportId) {
            return failLive('BE-141', 'No moderation report found for this review; direct review moderation requires an active report.');
          }
          const res = await runRpc('BE-141', 'resolve_review_report', {
            p_report_id: reportId,
            p_outcome: visible ? 'keep' : 'hide',
            p_notes: null,
          });
          if (!res.ok) return res;
          await refresh('lists');
          return { ok: true, data: { id } as ReviewRecord };
        } catch (e) {
          return failLive('BE-141', e instanceof Error ? e.message : 'Failed to moderate review.');
        }
      },
    },

    settings: {
      ...unavailableBackend.settings,
      async updateAdminRole(
        id: string,
        role: AdminAccount['role'],
        previousRole?: AdminAccount['role'],
      ): Promise<BackendResult<AdminAccount>> {
        const mappedRole = role === 'accountant' ? 'finance_admin' : role;
        const mappedPrev = previousRole === 'accountant' ? 'finance_admin' : previousRole;
        const grantRes = await runRpc('BE-172', 'admin_set_role', {
          p_target_user: id,
          p_role: mappedRole,
          p_grant: true,
        });
        if (!grantRes.ok) return grantRes;

        if (mappedPrev && mappedPrev !== mappedRole) {
          const revokeRes = await runRpc('BE-172', 'admin_set_role', {
            p_target_user: id,
            p_role: mappedPrev,
            p_grant: false,
          });
          if (!revokeRes.ok) {
            await refresh('settings');
            return revokeRes;
          }
        }

        await refresh('settings');
        return {
          ok: true,
          data: {
            id,
            assignmentKey: `${id}:${mappedRole}`,
            name: '',
            email: '',
            role: mappedRole,
            status: 'active',
            lastActive: new Date().toISOString().slice(0, 10),
          },
        };
      },
    },
  };
}
