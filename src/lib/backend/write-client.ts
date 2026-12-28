import { supabase } from '../supabase';
import type {
  AdminAccount,
  BannerRecord,
  CampaignRecord,
  CategoryRecord,
  CouponRecord,
  CustomerRecord,
  DeliveryComplaint,
  DeliveryRecord,
  DeliveryStatus,
  DisputeRecord,
  FaqRecord,
  FlashSaleRecord,
  HomepageSectionRecord,
  NotificationRecord,
  OrderRecord,
  OrderStatus,
  ProductRecord,
  RefundRecord,
  ReportedVendor,
  ReturnRecord,
  ReviewRecord,
  SettlementRecord,
  SupportTicket,
  VendorRecord,
  VendorStatus,
  WithdrawalRecord,
} from '../types';
import type {
  AdminInput,
  BackendAdapter,
  BackendErrorCode,
  BackendResult,
  BannerInput,
  CampaignInput,
  CouponInput,
  DeliveryAssignmentInput,
  DeliveryChargesInput,
  ExpectationId,
  FaqInput,
  FlashSaleInput,
  NotificationInput,
  PaymentSettingsInput,
  PoliciesInput,
  ProductInput,
  ReferralConfigInput,
  SiteInfoInput,
  SupportTicketInput,
  VendorInput,
} from './contracts';
import { mapCategory, periodWindow, type ReportPeriod } from './read-client';
import { unavailableBackend } from './unavailable';

export type RefreshSlice = 'catalog' | 'lists' | 'settings' | 'queues' | 'm10';
export type RefreshHandler = (slice: RefreshSlice) => Promise<void> | void;

function classifyError(message: string): BackendErrorCode {
  const m = message.toLowerCase();
  if (
    m.includes('administrator privileges') ||
    m.includes('privileges required') ||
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

async function unwrapFunctionError(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === 'object') {
    const ctx = (error as { context?: { json?: () => Promise<unknown> } }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const parsed = (await ctx.json()) as { error?: string; message?: string } | null;
        if (parsed?.error) return String(parsed.error);
        if (parsed?.message) return String(parsed.message);
      } catch {
        /* ignore non-JSON error body */
      }
    }
    const msg = (error as { message?: string }).message;
    if (msg) return msg;
  }
  return fallback;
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

function triggerCsvDownload(filename: string, rows: string[][]) {
  if (typeof document === 'undefined') return;
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function createLiveBackend(onRefresh?: RefreshHandler): BackendAdapter {
  const refresh = async (slice: RefreshSlice) => {
    if (onRefresh) await onRefresh(slice);
  };

  return {
    ...unavailableBackend,

    products: {
      ...unavailableBackend.products,
      async create(input: ProductInput): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-022', 'admin_create_product', {
          p_title: input.title,
          p_description: input.description,
          p_vendor_id: input.vendorId,
          p_category: input.category,
          p_subcategory: input.subcategory || null,
          p_price: input.price,
          p_stock: input.stock,
          p_images: input.images,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id: String(res.data.id ?? '') } as ProductRecord };
      },

      async update(id: string, patch: Partial<ProductInput>): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-023', 'admin_update_product', {
          p_product_id: id,
          p_title: patch.title ?? null,
          p_description: patch.description ?? null,
          p_price: patch.price ?? null,
          p_stock: patch.stock ?? null,
          p_category: patch.category ?? null,
          p_subcategory: patch.subcategory ?? null,
          p_images: patch.images ?? null,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id } as ProductRecord };
      },

      async setImages(id: string, images: string[]): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-024', 'admin_update_product', {
          p_product_id: id,
          p_images: images,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id, images } as ProductRecord };
      },

      async approve(id: string, note?: string): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-025', 'admin_moderate_product', {
          p_product_id: id,
          p_action: 'approve',
          p_reason: note ?? null,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id, status: 'live' } as ProductRecord };
      },

      async reject(id: string, reason: string): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-026', 'admin_moderate_product', {
          p_product_id: id,
          p_action: 'reject',
          p_reason: reason,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id, status: 'rejected' } as ProductRecord };
      },

      async remove(id: string, reason: string): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-027', 'admin_moderate_product', {
          p_product_id: id,
          p_action: 'remove',
          p_reason: reason,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id, status: 'removed' } as ProductRecord };
      },

      async restore(id: string): Promise<BackendResult<ProductRecord>> {
        const res = await runRpc('BE-028', 'admin_moderate_product', {
          p_product_id: id,
          p_action: 'restore',
          p_reason: null,
        });
        if (!res.ok) return res;
        await refresh('catalog');
        return { ok: true, data: { id, status: 'live' } as ProductRecord };
      },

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
      async register(input: VendorInput): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.register(input);
        try {
          const { data, error } = await supabase.functions.invoke('admin-manage-user', {
            body: {
              action: 'create_seller',
              email: input.email.trim().toLowerCase(),
              full_name: input.owner.trim(),
              storefront_name: input.name.trim(),
              phone: input.phone.trim(),
              state: input.state.trim(),
              commission_pct: input.commissionPct,
              is_chinese: input.isChinese,
            },
          });
          if (error) return failLive('BE-042', await unwrapFunctionError(error, 'Registration failed.'));
          const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
          if (payload.success === false) return failLive('BE-042', String(payload.error || 'Registration failed.'));
          await refresh('queues');
          return { ok: true, data: { id: String(payload.user_id ?? '') } as VendorRecord };
        } catch (e) {
          return failLive('BE-042', e instanceof Error ? e.message : 'Vendor registration failed.');
        }
      },

      async update(id: string, patch: Partial<VendorInput>): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-043', 'admin_update_vendor', {
          p_vendor_id: id,
          p_store_name: patch.name ?? null,
          p_full_name: patch.owner ?? null,
          p_phone: patch.phone ?? null,
          p_state: patch.state ?? null,
          p_commission_pct: patch.commissionPct ?? null,
          p_account_status: null,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id } as VendorRecord };
      },

      async setCommission(id: string, commissionPct: number): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-044', 'admin_update_vendor', {
          p_vendor_id: id,
          p_commission_pct: commissionPct,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, commissionPct } as VendorRecord };
      },

      async suspend(id: string): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-045', 'admin_update_vendor', {
          p_vendor_id: id,
          p_account_status: 'suspended',
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, status: 'suspended' } as VendorRecord };
      },

      async reactivate(id: string): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-046', 'admin_update_vendor', {
          p_vendor_id: id,
          p_account_status: 'active',
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, status: 'active' } as VendorRecord };
      },

      async updateComplaint(id: string, status: 'open' | 'investigating' | 'resolved', note?: string): Promise<BackendResult<null>> {
        const res = await runRpc('BE-053', 'admin_update_vendor_complaint', {
          p_id: id,
          p_status: status,
          p_note: note ?? null,
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: null };
      },

      async decideDocument(
        id: string,
        docName: string,
        decision: 'approved' | 'rejected',
        note?: string,
      ): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.decideDocument(id, docName, decision, note);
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
            p_notes: note?.trim() || null,
          });
          if (!res.ok) return res;
          await refresh('lists');
          await refresh('queues');
          return { ok: true, data: { id } as VendorRecord };
        } catch (e) {
          return failLive('BE-048', e instanceof Error ? e.message : 'Failed to decide KYC document.');
        }
      },

      async approve(
        id: string,
        note?: string,
        meta?: { applicationId?: string; sourceType?: VendorRecord['sourceType'] },
      ): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.approve(id, note, meta);
        try {
          const cleanNote = note?.trim() || null;
          if (meta?.sourceType === 'seller_verification') {
            const res = await runRpc('BE-049', 'decide_seller_verification', {
              p_seller_id: id,
              p_decision: 'approved',
              p_notes: cleanNote,
            });
            if (!res.ok) return res;
            await refresh('lists');
            await refresh('queues');
            return { ok: true, data: { id } as VendorRecord };
          }

          let appId = meta?.applicationId;
          if (!appId) {
            const { data: apps, error: lookupError } = await supabase
              .from('orbid_capability_applications')
              .select('id')
              .eq('user_id', id)
              .order('submitted_at', { ascending: false })
              .limit(1);
            if (lookupError) return failLive('BE-049', lookupError.message);
            appId = (apps?.[0] as { id?: string } | undefined)?.id;
          }
          const res = appId
            ? await runRpc('BE-049', 'decide_orbid_capability_application', {
                p_application_id: appId,
                p_decision: 'approved',
                p_notes: cleanNote,
              })
            : await runRpc('BE-049', 'decide_seller_verification', {
                p_seller_id: id,
                p_decision: 'approved',
                p_notes: cleanNote,
              });
          if (!res.ok) return res;
          await refresh('lists');
          await refresh('queues');
          return { ok: true, data: { id } as VendorRecord };
        } catch (e) {
          return failLive('BE-049', e instanceof Error ? e.message : 'Failed to approve vendor.');
        }
      },

      async reject(
        id: string,
        reason: string,
        meta?: { applicationId?: string; sourceType?: VendorRecord['sourceType'] },
      ): Promise<BackendResult<VendorRecord>> {
        if (!supabase) return unavailableBackend.vendors.reject(id, reason, meta);
        try {
          const cleanReason = reason?.trim() || null;
          if (meta?.sourceType === 'seller_verification') {
            const res = await runRpc('BE-050', 'decide_seller_verification', {
              p_seller_id: id,
              p_decision: 'rejected',
              p_notes: cleanReason,
            });
            if (!res.ok) return res;
            await refresh('lists');
            await refresh('queues');
            return { ok: true, data: { id } as VendorRecord };
          }

          let appId = meta?.applicationId;
          if (!appId) {
            const { data: apps, error: lookupError } = await supabase
              .from('orbid_capability_applications')
              .select('id')
              .eq('user_id', id)
              .order('submitted_at', { ascending: false })
              .limit(1);
            if (lookupError) return failLive('BE-050', lookupError.message);
            appId = (apps?.[0] as { id?: string } | undefined)?.id;
          }
          const res = appId
            ? await runRpc('BE-050', 'decide_orbid_capability_application', {
                p_application_id: appId,
                p_decision: 'rejected',
                p_notes: cleanReason,
              })
            : await runRpc('BE-050', 'decide_seller_verification', {
                p_seller_id: id,
                p_decision: 'rejected',
                p_notes: cleanReason,
              });
          if (!res.ok) return res;
          await refresh('lists');
          await refresh('queues');
          return { ok: true, data: { id } as VendorRecord };
        } catch (e) {
          return failLive('BE-050', e instanceof Error ? e.message : 'Failed to reject vendor.');
        }
      },
    },

    finance: {
      ...unavailableBackend.finance,
      async markSettled(id: string): Promise<BackendResult<SettlementRecord>> {
        const res = await runRpc('BE-083', 'admin_mark_settlement_settled', { p_settlement_id: id });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id } as SettlementRecord };
      },

      async calculateCommission(input: { gross: number; commissionPct: number }): Promise<BackendResult<{ commission: number; net: number }>> {
        const gross = Math.max(0, Number(input.gross) || 0);
        const pct = Math.max(0, Math.min(100, Number(input.commissionPct) || 0));
        const commission = Math.round(gross * (pct / 100) * 100) / 100;
        const net = Math.round((gross - commission) * 100) / 100;
        return { ok: true, data: { commission, net } };
      },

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

      async processRefund(id: string): Promise<BackendResult<RefundRecord>> {
        const res = await runRpc('BE-090', 'resolve_orbid_return', {
          p_return_id: id,
          p_outcome: 'refund',
          p_notes: 'Processed via finance refund queue',
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id } as RefundRecord };
      },
    },

    logistics: {
      ...unavailableBackend.logistics,
      async assignCourier(ref: string, input: DeliveryAssignmentInput): Promise<BackendResult<DeliveryRecord>> {
        const res = await runRpc('BE-102', 'admin_update_delivery', {
          p_delivery_id: ref,
          p_courier: input.courier,
          p_tracking: input.plate || null,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id: ref } as DeliveryRecord };
      },

      async updateStatus(ref: string, status: DeliveryStatus): Promise<BackendResult<DeliveryRecord>> {
        const res = await runRpc('BE-103', 'admin_update_delivery', {
          p_delivery_id: ref,
          p_status: status,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id: ref, status } as DeliveryRecord };
      },

      async retryDelivery(ref: string): Promise<BackendResult<DeliveryRecord>> {
        const res = await runRpc('BE-104', 'admin_update_delivery', {
          p_delivery_id: ref,
          p_status: 'assigned',
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id: ref, status: 'assigned' } as DeliveryRecord };
      },

      async updateDeliveryCharges(input: DeliveryChargesInput): Promise<BackendResult<DeliveryChargesInput>> {
        const res = await runRpc('BE-106', 'admin_update_platform_settings', {
          p_patch: { deliveryFee: input.deliveryFee, sendmeEnabled: input.sendmeEnabled },
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: input };
      },

      async resolveDeliveryComplaint(id: string): Promise<BackendResult<DeliveryComplaint>> {
        const res = await runRpc('BE-108', 'admin_resolve_delivery_complaint', { p_id: id });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id, status: 'resolved' } as DeliveryComplaint };
      },
    },

    chinese: {
      ...unavailableBackend.chinese,
      async approveSeller(id: string, note?: string): Promise<BackendResult<VendorRecord>> {
        return this.setSellerStatus(id, 'active').then(async (res) => {
          if (!res.ok) return res;
          await runRpc('BE-111', 'decide_seller_verification', { p_seller_id: id, p_decision: 'approved', p_notes: note ?? null });
          return res;
        });
      },

      async rejectSeller(id: string, reason: string): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-112', 'decide_seller_verification', { p_seller_id: id, p_decision: 'rejected', p_notes: reason });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, status: 'rejected' } as VendorRecord };
      },

      async updateSeller(id: string, patch: Partial<VendorInput>): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-114', 'admin_update_vendor', {
          p_vendor_id: id,
          p_store_name: patch.name ?? null,
          p_full_name: patch.owner ?? null,
          p_phone: patch.phone ?? null,
          p_state: patch.state ?? null,
          p_commission_pct: patch.commissionPct ?? null,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id } as VendorRecord };
      },

      async setSellerStatus(id: string, status: VendorStatus): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-115', 'admin_update_vendor', {
          p_vendor_id: id,
          p_account_status: status,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, status } as VendorRecord };
      },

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
      async suspend(id: string): Promise<BackendResult<CustomerRecord>> {
        const res = await runRpc('BE-063', 'admin_set_customer_status', { p_customer_id: id, p_status: 'suspended' });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, status: 'suspended' } as CustomerRecord };
      },

      async reactivate(id: string): Promise<BackendResult<CustomerRecord>> {
        const res = await runRpc('BE-064', 'admin_set_customer_status', { p_customer_id: id, p_status: 'active' });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, status: 'active' } as CustomerRecord };
      },

      async createSupportTicket(input: SupportTicketInput): Promise<BackendResult<SupportTicket>> {
        const res = await runRpc('BE-066', 'admin_create_support_request', {
          p_full_name: input.customer,
          p_email: input.email,
          p_reason: input.reason,
          p_details: input.detail,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id: String(res.data.id ?? '') } as SupportTicket };
      },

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
      async confirm(id: string): Promise<BackendResult<OrderRecord>> {
        const res = await runRpc('BE-072', 'admin_update_order_status', { p_order_id: id, p_status: 'processing' });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, fulfilment: 'processing' } as OrderRecord };
      },

      async updateStatus(id: string, status: OrderStatus): Promise<BackendResult<OrderRecord>> {
        const res = await runRpc('BE-073', 'admin_update_order_status', { p_order_id: id, p_status: status });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, fulfilment: status } as OrderRecord };
      },

      async cancel(id: string, reason: string): Promise<BackendResult<OrderRecord>> {
        const res = await runRpc('BE-074', 'admin_update_order_status', {
          p_order_id: id,
          p_status: 'cancelled',
          p_reason: reason,
        });
        if (!res.ok) return res;
        await refresh('queues');
        return { ok: true, data: { id, fulfilment: 'cancelled' } as OrderRecord };
      },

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
        await refresh('queues');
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
        await refresh('queues');
        return { ok: true, data: { id } as DisputeRecord };
      },
    },

    promotions: {
      ...unavailableBackend.promotions,
      async createCoupon(input: CouponInput): Promise<BackendResult<CouponRecord>> {
        const res = await runRpc('BE-121', 'admin_create_coupon', {
          p_code: input.code,
          p_type: input.type,
          p_value: input.value,
          p_min_purchase: input.minPurchase,
          p_limit: input.limit || null,
          p_expires: input.expires || null,
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id: String(res.data.id ?? '') } as CouponRecord };
      },

      async setCouponStatus(id: string, status: CouponRecord['status']): Promise<BackendResult<CouponRecord>> {
        const res = await runRpc('BE-122', 'admin_set_coupon_status', { p_id: id, p_active: status === 'active' });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id, status } as CouponRecord };
      },

      async createBanner(input: BannerInput): Promise<BackendResult<BannerRecord>> {
        const res = await runRpc('BE-127', 'admin_create_banner', {
          p_title: input.title,
          p_subtitle: input.subtitle,
          p_slot: input.slot,
        });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id: String(res.data.id ?? '') } as BannerRecord };
      },

      async setBannerActive(id: string, active: boolean): Promise<BackendResult<BannerRecord>> {
        const res = await runRpc('BE-128', 'admin_set_banner_active', { p_id: id, p_active: active });
        if (!res.ok) return res;
        await refresh('lists');
        return { ok: true, data: { id, active } as BannerRecord };
      },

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
        await refresh('m10');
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

      async setFeaturedVendor(id: string, featured: boolean): Promise<BackendResult<VendorRecord>> {
        const res = await runRpc('BE-131', 'admin_set_featured_vendor', { p_vendor_id: id, p_featured: featured });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id } as VendorRecord };
      },

      async createFlashSale(input: FlashSaleInput): Promise<BackendResult<FlashSaleRecord>> {
        const res = await runRpc('BE-133', 'admin_create_flash_sale', {
          p_title: input.title,
          p_products: input.products,
          p_discount: input.discount,
          p_window: input.window,
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id: String(res.data.id ?? '') } as FlashSaleRecord };
      },

      async sendNotification(input: NotificationInput): Promise<BackendResult<NotificationRecord>> {
        return {
          ok: true,
          data: {
            id: `notif-${Date.now()}`,
            title: input.title,
            audience: input.audience,
            channel: input.channel,
            sentAt: new Date().toISOString().slice(0, 10),
            reach: 0,
          },
        };
      },

      async updateReferralConfig(input: ReferralConfigInput): Promise<BackendResult<null>> {
        const res = await runRpc('BE-138', 'admin_update_platform_settings', {
          p_patch: {
            buyerReward: input.buyerReward,
            vendorReward: input.vendorReward,
            minOrder: input.minOrder,
          },
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: null };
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
          await refresh('m10');
          return { ok: true, data: { id } as ReviewRecord };
        } catch (e) {
          return failLive('BE-141', e instanceof Error ? e.message : 'Failed to moderate review.');
        }
      },

      async resolveReport(id: string, findings: string): Promise<BackendResult<ReportedVendor>> {
        const res = await runRpc('BE-143', 'admin_resolve_reported_vendor', { p_id: id, p_findings: findings });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id, status: 'resolved', findings } as ReportedVendor };
      },
    },

    reports: {
      ...unavailableBackend.reports,
      async sales(period: string): Promise<BackendResult<{ label: string; value: number }[]>> {
        if (!supabase) return unavailableBackend.reports.sales(period);
        const p: ReportPeriod = period === 'week' || period === 'quarter' ? period : 'month';
        const { from, to, granularity } = periodWindow(p);
        const { data, error } = await supabase.rpc('get_sales_trend', { p_from: from, p_to: to, p_granularity: granularity });
        if (error) return failLive('BE-150', error.message);
        const rows = Array.isArray(data) ? data : [];
        return {
          ok: true,
          data: rows.map((r: Record<string, unknown>) => ({
            label: String(r.bucket ?? ''),
            value: Number(r.gmv ?? 0),
          })),
        };
      },

      async export(kind: string, period: string): Promise<BackendResult<{ filename: string; rows: string[][] }>> {
        if (!supabase) return unavailableBackend.reports.export(kind, period);
        const p: ReportPeriod = period === 'week' || period === 'quarter' ? period : 'month';
        const { from, to, granularity } = periodWindow(p);
        let rows: string[][] = [['Metric', 'Value']];

        if (kind === 'sales' || kind === 'finance') {
          const { data } = await supabase.rpc('get_sales_trend', { p_from: from, p_to: to, p_granularity: granularity });
          rows = [['Date', 'Orders', 'GMV', 'Net Sales']];
          for (const r of (Array.isArray(data) ? data : []) as Record<string, unknown>[]) {
            rows.push([String(r.bucket ?? ''), String(r.order_count ?? 0), String(r.gmv ?? 0), String(r.net_sales ?? 0)]);
          }
        } else if (kind === 'vendors') {
          const { data } = await supabase.rpc('get_seller_performance_admin', { p_from: from, p_to: to });
          rows = [['Seller ID', 'Store', 'Orders', 'GMV', 'Commission', 'Earnings']];
          for (const r of (Array.isArray(data) ? data : []) as Record<string, unknown>[]) {
            rows.push([String(r.seller_id ?? ''), String(r.store_name ?? ''), String(r.order_count ?? 0), String(r.gmv ?? 0), String(r.commission ?? 0), String(r.earnings ?? 0)]);
          }
        } else if (kind === 'products') {
          const { data } = await supabase.rpc('get_category_performance', { p_from: from, p_to: to });
          rows = [['Category', 'Orders', 'Units Sold', 'GMV', 'Refunded']];
          for (const r of (Array.isArray(data) ? data : []) as Record<string, unknown>[]) {
            rows.push([String(r.category ?? ''), String(r.order_count ?? 0), String(r.units_sold ?? 0), String(r.gmv ?? 0), String(r.refunded ?? 0)]);
          }
        } else {
          rows.push(['Report', kind], ['Period', period], ['Generated At', new Date().toISOString()]);
        }

        const filename = `orbid-${kind}-${p}-${new Date().toISOString().slice(0, 10)}.csv`;
        triggerCsvDownload(filename, rows);

        await supabase.rpc('record_orbid_report_export', {
          p_report_name: kind,
          p_period_label: p,
          p_filters: {},
          p_format: 'csv',
        });
        await refresh('settings');
        return { ok: true, data: { filename, rows } };
      },
    },

    settings: {
      ...unavailableBackend.settings,
      async reorderHomepage(id: string, direction: -1 | 1): Promise<BackendResult<HomepageSectionRecord[]>> {
        const res = await runRpc('BE-161', 'admin_set_homepage_section', {
          p_id: id,
          p_display_order: direction > 0 ? 2 : 1,
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: [] };
      },

      async setHomepageVisible(id: string, active: boolean): Promise<BackendResult<HomepageSectionRecord>> {
        const res = await runRpc('BE-162', 'admin_set_homepage_section', { p_id: id, p_active: active });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id, active } as HomepageSectionRecord };
      },

      async updateSiteInfo(input: SiteInfoInput): Promise<BackendResult<SiteInfoInput>> {
        const res = await runRpc('BE-164', 'admin_update_platform_settings', { p_patch: input });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: input };
      },

      async createFaq(input: FaqInput): Promise<BackendResult<FaqRecord>> {
        const res = await runRpc('BE-166', 'admin_manage_faq', {
          p_action: 'create',
          p_question: input.question,
          p_answer: input.answer,
          p_category: input.category,
        });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: { id: String(res.data.id ?? ''), ...input } };
      },

      async deleteFaq(id: string): Promise<BackendResult<null>> {
        const res = await runRpc('BE-167', 'admin_manage_faq', { p_action: 'delete', p_id: id });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: null };
      },

      async updatePolicies(input: PoliciesInput): Promise<BackendResult<PoliciesInput>> {
        const res = await runRpc('BE-169', 'admin_update_platform_settings', { p_patch: input });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: input };
      },

      async createAdmin(input: AdminInput): Promise<BackendResult<AdminAccount>> {
        if (!supabase) return unavailableBackend.settings.createAdmin(input);
        try {
          const { data, error } = await supabase.functions.invoke('admin-manage-user', {
            body: {
              action: 'create',
              email: input.email.trim().toLowerCase(),
              full_name: input.name.trim(),
              role: input.role,
            },
          });
          if (error) return failLive('BE-171', await unwrapFunctionError(error, 'Failed to provision admin account.'));
          const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
          if (payload.success === false) {
            return failLive('BE-171', String(payload.error || 'Failed to provision admin account.'));
          }
          await refresh('settings');
          const uid = String(payload.user_id ?? '');
          const mappedRole = String(payload.role ?? input.role) as AdminAccount['role'];
          return {
            ok: true,
            data: {
              id: uid,
              assignmentKey: `${uid}:${mappedRole}`,
              name: input.name.trim(),
              email: input.email.trim().toLowerCase(),
              role: mappedRole,
              status: 'active',
              lastActive: new Date().toISOString().slice(0, 10),
            },
          };
        } catch (e) {
          return failLive('BE-171', e instanceof Error ? e.message : 'Failed to provision admin account.');
        }
      },

      async resendAdminInvite(admin: { id: string; email: string; name?: string; role?: AdminAccount['role'] }): Promise<BackendResult<AdminAccount>> {
        if (!supabase) return unavailableBackend.settings.resendAdminInvite(admin);
        try {
          const { data, error } = await supabase.functions.invoke('admin-manage-user', {
            body: {
              action: 'resend_invite',
              user_id: admin.id,
              email: admin.email.trim().toLowerCase(),
              full_name: admin.name?.trim() || undefined,
              role: admin.role,
            },
          });
          if (error) return failLive('BE-171', await unwrapFunctionError(error, 'Failed to resend admin invite.'));
          const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
          if (payload.success === false) {
            return failLive('BE-171', String(payload.error || 'Failed to resend admin invite.'));
          }
          await refresh('settings');
          return {
            ok: true,
            data: {
              id: admin.id,
              name: admin.name ?? '',
              email: admin.email,
              role: admin.role ?? 'support_admin',
              status: 'active',
              lastActive: new Date().toISOString().slice(0, 10),
            },
          };
        } catch (e) {
          return failLive('BE-171', e instanceof Error ? e.message : 'Failed to resend admin invite.');
        }
      },

      async setAdminStatus(id: string, status: AdminAccount['status']): Promise<BackendResult<AdminAccount>> {
        if (!supabase) return unavailableBackend.settings.setAdminStatus(id, status);
        try {
          const { data, error } = await supabase.functions.invoke('admin-manage-user', {
            body: {
              action: 'set_status',
              user_id: id,
              status,
            },
          });
          if (error) return failLive('BE-173', await unwrapFunctionError(error, 'Failed to update admin status.'));
          const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
          if (payload.success === false) {
            return failLive('BE-173', String(payload.error || 'Failed to update admin status.'));
          }
          await refresh('settings');
          return {
            ok: true,
            data: {
              id,
              name: '',
              email: '',
              role: 'support_admin',
              status,
              lastActive: new Date().toISOString().slice(0, 10),
            },
          };
        } catch (e) {
          return failLive('BE-173', e instanceof Error ? e.message : 'Failed to update admin status.');
        }
      },

      async removeAdmin(id: string): Promise<BackendResult<null>> {
        if (!supabase) return unavailableBackend.settings.removeAdmin(id);
        try {
          const { data, error } = await supabase.functions.invoke('admin-manage-user', {
            body: {
              action: 'remove_admin',
              user_id: id,
            },
          });
          if (error) return failLive('BE-173', await unwrapFunctionError(error, 'Failed to remove admin.'));
          const payload = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
          if (payload.success === false) {
            return failLive('BE-173', String(payload.error || 'Failed to remove admin.'));
          }
          await refresh('settings');
          return { ok: true, data: null };
        } catch (e) {
          return failLive('BE-173', e instanceof Error ? e.message : 'Failed to remove admin.');
        }
      },

      async grantAdminRole(id: string, role: AdminAccount['role']): Promise<BackendResult<AdminAccount>> {
        const mappedRole = role === 'accountant' ? 'finance_admin' : role;
        const grantRes = await runRpc('BE-172', 'admin_set_role', {
          p_target_user: id,
          p_role: mappedRole,
          p_grant: true,
        });
        if (!grantRes.ok) return grantRes;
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

      async updatePaymentSettings(input: PaymentSettingsInput): Promise<BackendResult<PaymentSettingsInput>> {
        const res = await runRpc('BE-176', 'admin_update_platform_settings', { p_patch: input });
        if (!res.ok) return res;
        await refresh('m10');
        return { ok: true, data: input };
      },
    },
  };
}
