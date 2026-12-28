import { supabase } from '../supabase';
import type {
  ActivityLogEntry,
  AdminAccount,
  BackendSnapshot,
  BannerRecord,
  CampaignRecord,
  CategoryPerformanceRecord,
  CategoryRecord,
  CommissionCatalogueRecord,
  CouponRecord,
  CustomerRecord,
  CustomerSummaryRecord,
  DeliveryComplaint,
  DeliveryRecord,
  DeliverySummaryRecord,
  DisputeRecord,
  FaqRecord,
  FinanceSettingsRecord,
  FinancialSummaryRecord,
  FlashSaleRecord,
  HomepageSectionRecord,
  NotificationRecord,
  OrderRecord,
  OrderStatus,
  PaymentRecord,
  ProductRecord,
  ProductStatus,
  ReconciliationFlagRecord,
  ReportExportLogRecord,
  ReportedVendor,
  ReturnRecord,
  ReturnRefundSummaryRecord,
  ReviewRecord,
  RoleKey,
  SalesTrendPoint,
  SearchDiscoverySummaryRecord,
  SellerPerformanceRecord,
  SettlementRecord,
  SiteSettings,
  SupportTicket,
  VendorComplaint,
  VendorDocRecord,
  VendorRecord,
  WithdrawalRecord,
} from '../types';

// M3 read adapter — wired verticals:
// - Direct SELECT (RLS 200): orbid_products, orbid_categories, orbid_payments,
//   orbid_withdrawals, orbid_deliveries, orbid_promo_slides, orbid_kyc_documents,
//   orbid_capability_applications.
// - Summary & Settings SECURITY DEFINER RPCs (Round 2):
//   get_platform_financial_summary(p_from, p_to), get_customer_summary(p_from, p_to),
//   get_sales_trend(p_from, p_to, p_granularity), get_seller_performance_admin(p_from, p_to),
//   get_category_performance(p_from, p_to), get_delivery_summary(p_from, p_to),
//   get_payment_reconciliation(p_from, p_to), get_return_refund_summary(p_from, p_to),
//   get_search_discovery_summary(p_from, p_to), get_orbid_report_export_log(p_limit),
//   get_orbid_finance_settings(), get_orbid_commission_catalogue(),
//   admin_list_role_assignments().
//
// Blocked M3 domains (customers/profiles, support requests, admin-wide
// orders/returns/disputes) remain on honest empty/BE-id states.

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x)) : []);

function normalizeProductStatus(raw: string): ProductStatus {
  const s = (raw || '').toLowerCase().trim();
  if (s === 'active' || s === 'live') return 'live';
  if (s.includes('pend')) return 'pending';
  if (s.includes('reject') || s === 'paused') return 'rejected';
  if (s.includes('remov') || s.includes('suspend') || s === 'archived') return 'removed';
  if (s.includes('draft')) return 'draft';
  if (['live', 'pending', 'rejected', 'removed', 'draft'].includes(s)) return s as ProductStatus;
  return 'draft';
}

type OrbidRow = Record<string, unknown>;

export function mapProduct(r: OrbidRow): ProductRecord {
  return {
    id: str(r.id),
    title: str(r.title),
    description: str(r.description),
    // Direct table read does not join vendor name; seller_id is the authoritative link.
    vendor: '—',
    vendorId: str(r.seller_id),
    category: str(r.category),
    subcategory: str(r.sub_category ?? r.subcategory),
    price: num(r.base_price ?? r.price),
    stock: num(r.stock),
    status: normalizeProductStatus(str(r.status)),
    featured: false,
    images: strArr(r.images),
    flagReason: r.flag_reason ? str(r.flag_reason) : undefined,
    updatedAt: str(r.updated_at),
  };
}

export function mapCategory(r: OrbidRow): CategoryRecord {
  return {
    id: str(r.id),
    name: str(r.name),
    parentId: r.parent_id ? str(r.parent_id) : null,
    active: r.is_active !== false,
  };
}

export interface CatalogSnapshot {
  products: ProductRecord[];
  categories: CategoryRecord[];
}

const hasAnyRole = (roles: RoleKey[] | undefined, allowed: RoleKey[]): boolean => {
  if (!roles || roles.length === 0) return false;
  if (roles.includes('super_admin')) return true;
  return allowed.some((r) => roles.includes(r));
};

// Returns null when the client is unconfigured or the read is unavailable;
// callers keep the existing empty snapshot rather than faking data.
export async function readCatalog(roles?: RoleKey[]): Promise<CatalogSnapshot | null> {
  if (!supabase) return null;
  if (roles && !hasAnyRole(roles, ['product_admin', 'vendor_admin'])) return null;
  const [productsRes, categoriesRes] = await Promise.all([
    supabase.from('orbid_products').select('*'),
    supabase.from('orbid_categories').select('*'),
  ]);
  if (productsRes.error || categoriesRes.error) {
    // Restricted/missing sources stay honest; M3 per-domain RPC adapters handle these.
    console.warn('M3 catalog read unavailable', productsRes.error?.message, categoriesRes.error?.message);
    return null;
  }
  return {
    products: (productsRes.data ?? []).map((row) => mapProduct(row as OrbidRow)),
    categories: (categoriesRes.data ?? []).map((row) => mapCategory(row as OrbidRow)),
  };
}

// ---- M3 admin list verticals (cloud probe 2026-12-25: RLS admin SELECT 200) ----
// Direct orbid_profiles joins are 403 for the user role, so vendor/customer names
// fall back to '—'/user id until definer admin/RPC profile joins are wired.

function normPayStatus(raw: string): PaymentRecord['status'] {
  const s = (raw || '').toLowerCase();
  if (s.includes('succ') || s.includes('complet') || s.includes('paid')) return 'successful';
  if (s.includes('fail') || s.includes('cancel') || s.includes('reject')) return 'failed';
  return 'pending';
}

function normWithdrawalStatus(raw: string): WithdrawalRecord['status'] {
  const s = (raw || '').toLowerCase();
  if (s === 'successful' || s.includes('paid')) return 'paid';
  if (s === 'processing' || s.includes('approv')) return 'approved';
  if (s.includes('reject') || s.includes('cancel') || s === 'failed') return 'rejected';
  if (s.includes('forward')) return 'forwarded';
  return 'submitted';
}

function normDeliveryStatus(raw: string): DeliveryRecord['status'] {
  const s = (raw || '').toLowerCase();
  if (s.includes('deliver') && !s.includes('fail')) return 'delivered';
  if (s.includes('fail') || s.includes('return')) return 'failed';
  if (s.includes('transit') || s.includes('dispatch') || s.includes('ship') || s.includes('out_for')) return 'in_transit';
  return 'assigned';
}

export function mapPayment(r: OrbidRow): PaymentRecord {
  return {
    id: str(r.id),
    reference: str(r.reference),
    customer: '—',
    purpose: str(r.purpose),
    amount: num(r.amount),
    status: normPayStatus(str(r.status)),
    provider: str(r.provider) || 'Novac',
    date: str(r.created_at ?? r.completed_at),
  };
}

export function mapWithdrawal(r: OrbidRow): WithdrawalRecord {
  const bankId = str(r.bank_account_id);
  const country = str(r.country).toLowerCase().trim();
  return {
    id: str(r.id),
    reference: str(r.reference),
    vendor: str(r.vendor_name) || '—',
    vendorId: str(r.user_id),
    isChinese: country === 'china' || country === 'cn',
    amount: num(r.amount),
    bank: bankId ? `Bank • ${bankId.slice(0, 8)}` : '—',
    status: normWithdrawalStatus(str(r.status)),
    requestedAt: str(r.created_at),
    forwardedAt: r.forwarded_at ? str(r.forwarded_at) : undefined,
    decidedBy: r.decided_by ? str(r.decided_by) : undefined,
    note: r.notes ? str(r.notes) : undefined,
  };
}

export function mapDelivery(r: OrbidRow): DeliveryRecord {
  const tracking = str(r.tracking_reference);
  const provider = str(r.provider) || str(r.delivery_method);
  return {
    id: str(r.id),
    reference: tracking || str(r.id).slice(0, 8),
    orderRef: str(r.order_id),
    customer: '—',
    vendor: '—',
    courier: provider || '—',
    courierPhone: '—',
    plate: '—',
    status: normDeliveryStatus(str(r.status)),
    fee: num(r.delivery_fee ?? r.fee),
    eta: str(r.estimated_at ?? r.eta) || '—',
    issue: r.issue_reason ? str(r.issue_reason) : undefined,
  };
}

export function mapBanner(r: OrbidRow): BannerRecord {
  const destination = str(r.destination_path);
  return {
    id: str(r.id),
    title: str(r.title),
    subtitle: r.subtitle ? str(r.subtitle) : destination,
    slot: destination || 'Homepage',
    active: r.is_active !== false,
    dates: str(r.starts_at ?? r.created_at),
  };
}

type AdminListKey = 'payments' | 'withdrawals' | 'deliveries' | 'banners';

// ---- Vendor/KYC verification queue (BE-040/047/049/052) ----
// orbid_profiles identity joins are 403 for the user role, so queue rows are
// keyed by user_id with name/email as '—'; definer profile/RPC enrichment is M3-later.

type DocStatus = VendorRecord['docs'][number]['status'];

function normDocStatus(raw: string): DocStatus {
  const s = (raw || '').toLowerCase();
  if (s.includes('approv') || s.includes('verif')) return 'approved';
  if (s.includes('reject') || s.includes('declin')) return 'rejected';
  if (s.includes('missing')) return 'missing';
  return 'pending';
}

function normVendorQueueStatus(appStatus: string, docStatuses: DocStatus[]): VendorRecord['status'] {
  const a = (appStatus || '').toLowerCase();
  if (a.includes('approv') || a.includes('active')) return 'active';
  if (a.includes('reject') || a.includes('declin')) return 'rejected';
  if (a.includes('suspend')) return 'suspended';
  if (docStatuses.includes('rejected')) return 'rejected';
  return 'pending';
}

function normKycStatus(appStatus: string, docs: DocStatus[]): VendorRecord['kycStatus'] {
  const a = (appStatus || '').toLowerCase();
  if (a.includes('approv') || a.includes('active')) return 'verified';
  if (a.includes('reject') || a.includes('declin') || docs.includes('rejected')) return 'rejected';
  return 'pending';
}

interface QueueRow extends OrbidRow {}

export async function createKycSignedUrl(storagePath: string): Promise<{ url: string } | { error: string }> {
  if (!supabase) return { error: 'Backend is not connected.' };
  const cleanPath = storagePath.trim();
  if (!cleanPath) return { error: 'Document path is missing.' };
  const { data, error } = await supabase.storage.from('kyc-documents').createSignedUrl(cleanPath, 120);
  if (error || !data?.signedUrl) {
    return { error: error?.message ?? 'Unable to generate signed document URL.' };
  }
  return { url: data.signedUrl };
}

function mapDocRecord(d: OrbidRow): VendorDocRecord {
  return {
    id: d.id ? str(d.id) : undefined,
    name: str(d.doc_type),
    status: normDocStatus(str(d.status)),
    storagePath: d.storage_path ? str(d.storage_path) : undefined,
    originalFilename: d.original_filename ? str(d.original_filename) : undefined,
    reviewNotes: d.review_notes ? str(d.review_notes) : undefined,
  };
}

function buildVendorQueue(kyc: QueueRow[], apps: QueueRow[]): VendorRecord[] {
  const byUser = new Map<string, { docs: QueueRow[]; apps: QueueRow[] }>();
  const ensure = (uid: string) => {
    let g = byUser.get(uid);
    if (!g) { g = { docs: [], apps: [] }; byUser.set(uid, g); }
    return g;
  };
  for (const d of kyc) ensure(str(d.user_id)).docs.push(d);
  for (const a of apps) ensure(str(a.user_id)).apps.push(a);

  const out: VendorRecord[] = [];
  for (const [uid, g] of byUser) {
    const latestApp = [...g.apps].sort((x, y) => str(y.submitted_at ?? y.created_at).localeCompare(str(x.submitted_at ?? x.created_at)))[0];
    const appStatus = latestApp ? str(latestApp.status) : 'pending';
    const docStatuses = g.docs.map((d) => normDocStatus(str(d.status)));
    const created = str(latestApp?.submitted_at ?? latestApp?.created_at ?? g.docs[0]?.created_at);
    out.push({
      id: uid,
      queueKey: latestApp ? `app:${str(latestApp.id)}` : `kyc:${uid}`,
      sourceType: latestApp ? 'capability' : 'kyc',
      applicationId: latestApp ? str(latestApp.id) : undefined,
      capability: latestApp ? str(latestApp.capability) : 'KYC Documents',
      name: '—',
      owner: '—',
      email: '—',
      phone: '—',
      category: latestApp ? str(latestApp.capability) : '—',
      state: '—',
      status: normVendorQueueStatus(appStatus, docStatuses),
      kycStatus: normKycStatus(appStatus, docStatuses),
      docs: g.docs.map(mapDocRecord),
      commissionPct: 0,
      sales: 0,
      orders: 0,
      rating: 0,
      isChinese: false,
      registeredAt: created,
    });
  }
  return out;
}

async function loadVendorQueue(client: NonNullable<typeof supabase>, out: Partial<BackendSnapshot>) {
  try {
    const [kycRes, appRes] = await Promise.all([
      client.from('orbid_kyc_documents').select('*'),
      client.from('orbid_capability_applications').select('*'),
    ]);
    if (kycRes.error) { console.warn('M3 vendor queue unavailable: kyc', kycRes.error.message); return; }
    if (appRes.error) { console.warn('M3 vendor queue unavailable: applications', appRes.error.message); return; }
    const vendors = buildVendorQueue((kycRes.data ?? []) as QueueRow[], (appRes.data ?? []) as QueueRow[]);
    (out as Record<string, unknown>).vendors = vendors;
  } catch (e) {
    console.warn('M3 vendor queue error', e);
  }
}

export async function readAdminLists(roles?: RoleKey[]): Promise<Partial<BackendSnapshot> | null> {
  if (!supabase) return null;
  const client = supabase;
  const out: Partial<BackendSnapshot> = {};

  const load = async <T>(table: string, key: AdminListKey, map: (r: OrbidRow) => T) => {
    try {
      const { data, error } = await client.from(table).select('*');
      if (error) {
        console.warn('M3 list unavailable', table, error.message);
        return;
      }
      const rows = (data ?? []) as OrbidRow[];
      (out as Record<string, unknown>)[key] = rows.map(map);
    } catch (e) {
      console.warn('M3 list error', table, e);
    }
  };

  const tasks: Promise<void>[] = [];
  if (!roles || hasAnyRole(roles, ['finance_admin'])) {
    tasks.push(load('orbid_payments', 'payments', mapPayment));
  }
  if (!roles || hasAnyRole(roles, ['finance_admin', 'chinese_manager'])) {
    tasks.push((async () => {
      const rpcRes = await safeRpc<OrbidRow>('admin_list_withdrawals', { p_limit: 100, p_offset: 0 });
      if (rpcRes && rpcRes.success !== false && Array.isArray(rpcRes.rows)) {
        out.withdrawals = (rpcRes.rows as OrbidRow[]).map(mapWithdrawal);
      } else {
        await load('orbid_withdrawals', 'withdrawals', mapWithdrawal);
      }
    })());
  }
  if (!roles || hasAnyRole(roles, ['logistics_admin'])) {
    tasks.push(load('orbid_deliveries', 'deliveries', mapDelivery));
  }
  if (!roles || hasAnyRole(roles, ['super_admin'])) {
    tasks.push(load('orbid_promo_slides', 'banners', mapBanner));
  }
  if (!roles || hasAnyRole(roles, ['vendor_admin', 'chinese_manager'])) {
    tasks.push(loadVendorQueue(client, out));
  }

  await Promise.all(tasks);

  return out;
}

// ---- M3 Round 2: Summary, Reports, Finance Settings & Admin Accounts ----

export type ReportPeriod = 'week' | 'month' | 'quarter';

export function periodWindow(period: ReportPeriod): { from: string; to: string; granularity: 'day' | 'week' } {
  const to = new Date();
  const days = period === 'week' ? 7 : period === 'quarter' ? 90 : 30;
  const from = new Date(to.getTime() - days * 86_400_000);
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    granularity: period === 'quarter' ? 'week' : 'day',
  };
}

async function safeRpc<T>(name: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!supabase) return null;
  try {
    const { data, error } = args ? await supabase.rpc(name, args) : await supabase.rpc(name);
    if (error) {
      console.warn(`M3 RPC ${name} unavailable:`, error.message);
      return null;
    }
    return (data as T) ?? null;
  } catch (e) {
    console.warn(`M3 RPC ${name} error:`, e);
    return null;
  }
}

export function mapFinancialSummary(raw: OrbidRow | null): FinancialSummaryRecord | null {
  if (!raw || raw.success === false) return null;
  const countsRaw = (raw.order_status_counts && typeof raw.order_status_counts === 'object')
    ? (raw.order_status_counts as Record<string, unknown>)
    : {};
  const orderStatusCounts: Record<string, number> = {};
  for (const [k, v] of Object.entries(countsRaw)) {
    orderStatusCounts[k] = num(v);
  }
  return {
    gmv: num(raw.gmv),
    orderCount: num(raw.order_count),
    unitsSold: num(raw.units_sold),
    refundedValue: num(raw.refunded_value),
    refundCount: num(raw.refund_count),
    netSales: num(raw.net_sales),
    commissionEarned: num(raw.commission_earned),
    settlementCount: num(raw.settlement_count),
    sellerEarningsSettled: num(raw.seller_earnings_settled),
    payoutsCompleted: num(raw.payouts_completed),
    payoutCount: num(raw.payout_count),
    pendingSettlements: num(raw.pending_settlements),
    pendingSettlementsValue: num(raw.pending_settlements_value),
    pendingCommissionEstimate: num(raw.pending_commission_estimate),
    escrowBalance: num(raw.escrow_balance),
    walletCredits: num(raw.wallet_credits),
    walletDebits: num(raw.wallet_debits),
    checkoutPaidCount: num(raw.checkout_paid_count),
    checkoutFailedCount: num(raw.checkout_failed_count),
    checkoutExpiredCount: num(raw.checkout_expired_count),
    orderStatusCounts,
  };
}

export function mapCustomerSummary(raw: OrbidRow | null): CustomerSummaryRecord | null {
  if (!raw || raw.success === false) return null;
  return {
    totalRegisteredBuyers: num(raw.total_registered_buyers),
    verifiedBuyers: num(raw.verified_buyers),
    buyingBuyers: num(raw.buying_buyers),
    newBuyers: num(raw.new_buyers),
    returningBuyers: num(raw.returning_buyers),
    repeatRatePct: num(raw.repeat_rate_pct),
    avgOrdersPerBuyer: num(raw.avg_orders_per_buyer),
    avgOrderValue: num(raw.avg_order_value),
    activeAuctionWatchers: num(raw.active_auction_watchers),
  };
}

export function mapSalesTrend(rows: OrbidRow[] | null): SalesTrendPoint[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    bucket: str(r.bucket),
    orderCount: num(r.order_count),
    gmv: num(r.gmv),
    netSales: num(r.net_sales),
  }));
}

export function mapSellerPerformance(rows: OrbidRow[] | null): SellerPerformanceRecord[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    sellerId: str(r.seller_id),
    storeName: str(r.store_name) || '—',
    verified: r.verified === true,
    orderCount: num(r.order_count),
    gmv: num(r.gmv),
    commission: num(r.commission),
    earnings: num(r.earnings),
    refunds: num(r.refunds),
    liveProducts: num(r.live_products),
  }));
}

export function mapCategoryPerformance(rows: OrbidRow[] | null): CategoryPerformanceRecord[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    category: str(r.category) || 'Uncategorized',
    orderCount: num(r.order_count),
    unitsSold: num(r.units_sold),
    gmv: num(r.gmv),
    refunded: num(r.refunded),
  }));
}

export function mapDeliverySummary(raw: OrbidRow | null): DeliverySummaryRecord | null {
  if (!raw || raw.success === false) return null;
  return {
    totalDeliveries: num(raw.total_deliveries),
    pendingDispatch: num(raw.pending_dispatch),
    dispatched: num(raw.dispatched),
    inTransit: num(raw.in_transit),
    delivered: num(raw.delivered),
    failed: num(raw.failed),
    returned: num(raw.returned),
    avgDispatchHours: num(raw.avg_dispatch_hours),
    avgDeliveryHours: num(raw.avg_delivery_hours),
    onTimeRatePct: num(raw.on_time_rate_pct),
  };
}

export function mapReconciliationFlags(rows: OrbidRow[] | null): ReconciliationFlagRecord[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    flag: str(r.flag),
    reference: str(r.reference),
    detail: str(r.detail),
    severity: str(r.severity) || 'investigate',
  }));
}

export function mapReturnRefundSummary(raw: OrbidRow | null): ReturnRefundSummaryRecord | null {
  if (!raw || raw.success === false) return null;
  return {
    totalReturns: num(raw.total_returns),
    pendingReturns: num(raw.pending_returns),
    approvedReturns: num(raw.approved_returns),
    rejectedReturns: num(raw.rejected_returns),
    completedReturns: num(raw.completed_returns),
    refundedValue: num(raw.refunded_value),
    refundsCompleted: num(raw.refunds_completed),
    openDisputes: num(raw.open_disputes),
    resolvedDisputes: num(raw.resolved_disputes),
    avgDisputeResolutionHours: num(raw.avg_dispute_resolution_hours),
  };
}

export function mapSearchDiscoverySummary(raw: OrbidRow | null): SearchDiscoverySummaryRecord | null {
  if (!raw || raw.success === false) return null;
  const topTerms = Array.isArray(raw.top_terms)
    ? raw.top_terms.map((t) => {
        const item = (t && typeof t === 'object' ? t : {}) as OrbidRow;
        return { query: str(item.query), count: num(item.count) };
      }).filter((t) => t.query)
    : [];
  return {
    totalSearches: num(raw.total_searches),
    uniqueTerms: num(raw.unique_terms),
    zeroResultSearches: num(raw.zero_result_searches),
    zeroResultSharePct: num(raw.zero_result_share_pct),
    topTerms,
    recentlyViewedEvents: num(raw.recently_viewed_events),
  };
}

export function mapExportLog(rows: OrbidRow[] | null): ReportExportLogRecord[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    reportName: str(r.report_name),
    periodLabel: str(r.period_label),
    format: str(r.format),
    createdAt: str(r.created_at),
  }));
}

export function mapFinanceSettings(raw: OrbidRow | null): FinanceSettingsRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!('engine_version' in raw) && !('vat_bps' in raw)) return null;
  return {
    engineVersion: str(raw.engine_version) || '—',
    financeEngineEnabled: raw.finance_engine_enabled === true,
    allowFixturePolicies: raw.allow_fixture_policies === true,
    publishRequiresQuote: raw.publish_requires_quote === true,
    legacySettlementFallback: raw.legacy_settlement_fallback === true,
    vatBps: num(raw.vat_bps),
    vatInclusivePricing: raw.vat_inclusive_pricing === true,
    goodsTaxEnabled: raw.goods_tax_enabled === true,
    goodsTaxBps: raw.goods_tax_bps != null ? num(raw.goods_tax_bps) : null,
    shippingTaxable: raw.shipping_taxable === true,
    affiliateFeeBps: raw.affiliate_fee_bps != null ? num(raw.affiliate_fee_bps) : null,
    directAffiliateBase: raw.direct_affiliate_base ? str(raw.direct_affiliate_base) : null,
    discountFundingMode: raw.discount_funding_mode ? str(raw.discount_funding_mode) : null,
  };
}

export function mapCommissionCatalogue(raw: OrbidRow | null): CommissionCatalogueRecord | null {
  if (!raw || raw.success === false) return null;
  const nodesRaw = Array.isArray(raw.nodes) ? (raw.nodes as OrbidRow[]) : [];
  const policiesRaw = (raw.policies && typeof raw.policies === 'object') ? (raw.policies as Record<string, OrbidRow>) : {};
  const policies: CommissionCatalogueRecord['policies'] = {};
  for (const [nodeId, modelMap] of Object.entries(policiesRaw)) {
    if (!modelMap || typeof modelMap !== 'object') continue;
    policies[nodeId] = {};
    for (const [model, entryRaw] of Object.entries(modelMap)) {
      const e = (entryRaw && typeof entryRaw === 'object' ? entryRaw : {}) as OrbidRow;
      policies[nodeId][model] = {
        rateBps: num(e.rate_bps),
        floorKobo: num(e.floor_kobo),
        capKobo: num(e.cap_kobo),
        version: num(e.version),
        sourceNodeId: str(e.source_node_id),
      };
    }
  }
  return {
    catalogueVersion: str(raw.catalogue_version) || '—',
    nodes: nodesRaw.map((n) => ({
      id: str(n.id),
      parentId: n.parent_id ? str(n.parent_id) : null,
      level: num(n.level),
      label: str(n.label),
      sourceTag: str(n.source_tag),
      active: n.active !== false,
    })),
    policies,
    quarantinedCount: Array.isArray(raw.quarantined) ? raw.quarantined.length : 0,
  };
}

const VALID_ROLES = new Set<RoleKey>([
  'super_admin',
  'product_admin',
  'vendor_admin',
  'order_admin',
  'finance_admin',
  'support_admin',
  'logistics_admin',
  'chinese_manager',
]);

export function mapAdminAccounts(rows: OrbidRow[] | null): AdminAccount[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => !(r.revoked_at !== null && r.revoked_at !== undefined && str(r.revoked_at) !== ''))
    .map((r) => {
      const email = str(r.email);
      const fullName = str(r.full_name);
      const rawRole = str(r.role) as RoleKey;
      const role: AdminAccount['role'] = VALID_ROLES.has(rawRole) ? rawRole : 'support_admin';
      const bannedUntil = r.banned_until ? Date.parse(str(r.banned_until)) : NaN;
      const isBanned = Number.isFinite(bannedUntil) && bannedUntil > Date.now();
      const lastSignIn = str(r.last_sign_in_at);
      const createdAt = str(r.created_at);
      const invitedAt = str(r.invited_at);
      const wasInvited = Boolean(r.was_invited) || Boolean(invitedAt);
      const inviteAccepted =
        r.invite_accepted !== undefined
          ? Boolean(r.invite_accepted)
          : Boolean(r.email_confirmed_at || r.last_sign_in_at);
      return {
        id: str(r.user_id),
        assignmentKey: `${str(r.user_id)}:${role}`,
        name: fullName || (email ? email.split('@')[0] : str(r.user_id).slice(0, 8)),
        email: email || '—',
        role,
        status: isBanned ? 'disabled' : 'active',
        lastActive: lastSignIn ? lastSignIn.slice(0, 10) : (createdAt ? createdAt.slice(0, 10) : '—'),
        wasInvited,
        inviteAccepted,
        invitedAt: invitedAt ? invitedAt.slice(0, 10) : undefined,
      };
    });
}

export async function readSummaryWindow(period: ReportPeriod = 'month', roles?: RoleKey[]): Promise<Partial<BackendSnapshot> | null> {
  if (!supabase) return null;
  const allowFinance = !roles || hasAnyRole(roles, ['finance_admin']);
  const allowSellerPerf = allowFinance || hasAnyRole(roles, ['vendor_admin']);
  const allowDelivery = allowFinance || hasAnyRole(roles, ['logistics_admin']);
  const allowReturn = allowFinance || hasAnyRole(roles, ['order_admin']);
  if (!allowFinance && !allowSellerPerf && !allowDelivery && !allowReturn) return null;

  const { from, to, granularity } = periodWindow(period);
  const [
    finRaw,
    custRaw,
    trendRaw,
    sellerRaw,
    catRaw,
    delivRaw,
    reconRaw,
    retRaw,
    searchRaw,
  ] = await Promise.all([
    allowFinance ? safeRpc<OrbidRow>('get_platform_financial_summary', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow>('get_customer_summary', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow[]>('get_sales_trend', { p_from: from, p_to: to, p_granularity: granularity }) : Promise.resolve(null),
    allowSellerPerf ? safeRpc<OrbidRow[]>('get_seller_performance_admin', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow[]>('get_category_performance', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowDelivery ? safeRpc<OrbidRow>('get_delivery_summary', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow[]>('get_payment_reconciliation', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowReturn ? safeRpc<OrbidRow>('get_return_refund_summary', { p_from: from, p_to: to }) : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow>('get_search_discovery_summary', { p_from: from, p_to: to }) : Promise.resolve(null),
  ]);

  const out: Partial<BackendSnapshot> = {};
  const financialSummary = mapFinancialSummary(finRaw);
  if (financialSummary) out.financialSummary = financialSummary;
  const customerSummary = mapCustomerSummary(custRaw);
  if (customerSummary) out.customerSummary = customerSummary;
  if (trendRaw !== null) out.salesTrend = mapSalesTrend(trendRaw);
  if (sellerRaw !== null) out.sellerPerformance = mapSellerPerformance(sellerRaw);
  if (catRaw !== null) out.categoryPerformance = mapCategoryPerformance(catRaw);
  const deliverySummary = mapDeliverySummary(delivRaw);
  if (deliverySummary) out.deliverySummary = deliverySummary;
  if (reconRaw !== null) out.paymentReconciliation = mapReconciliationFlags(reconRaw);
  const returnRefundSummary = mapReturnRefundSummary(retRaw);
  if (returnRefundSummary) out.returnRefundSummary = returnRefundSummary;
  const searchDiscoverySummary = mapSearchDiscoverySummary(searchRaw);
  if (searchDiscoverySummary) out.searchDiscoverySummary = searchDiscoverySummary;
  return out;
}

export async function readSettingsAndAccounts(roles?: RoleKey[]): Promise<Partial<BackendSnapshot> | null> {
  if (!supabase) return null;
  const allowFinance = !roles || hasAnyRole(roles, ['finance_admin']);
  const allowSuper = !roles || hasAnyRole(roles, ['super_admin']);
  if (!allowFinance && !allowSuper) return null;

  const [exportRaw, financeRaw, catalogueRaw, adminsRaw] = await Promise.all([
    allowFinance ? safeRpc<OrbidRow[]>('get_orbid_report_export_log', { p_limit: 20 }) : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow>('get_orbid_finance_settings') : Promise.resolve(null),
    allowFinance ? safeRpc<OrbidRow>('get_orbid_commission_catalogue') : Promise.resolve(null),
    allowSuper ? safeRpc<OrbidRow[]>('admin_list_role_assignments') : Promise.resolve(null),
  ]);

  const out: Partial<BackendSnapshot> = {};
  if (exportRaw !== null) out.reportExportLog = mapExportLog(exportRaw);
  const financeSettings = mapFinanceSettings(financeRaw);
  if (financeSettings) out.financeSettings = financeSettings;
  const commissionCatalogue = mapCommissionCatalogue(catalogueRaw);
  if (commissionCatalogue) out.commissionCatalogue = commissionCatalogue;
  if (adminsRaw !== null) out.admins = mapAdminAccounts(adminsRaw);
  return out;
}

// ---- M6: Shared Orbid Admin Read Queues (BE-047, BE-060, BE-065, BE-070, BE-075, BE-078, BE-082) ----

function normOrderStatus(raw: string): OrderStatus {
  const s = (raw || '').toLowerCase();
  if (s === 'completed' || s === 'delivered') return 'delivered';
  if (s === 'shipped' || s === 'dispatched' || s === 'in_transit') return 'shipped';
  if (s === 'processing' || s === 'confirmed') return 'processing';
  if (s === 'cancelled' || s === 'refunded') return 'cancelled';
  return 'pending';
}

function normOrderPayment(raw: string): OrderRecord['payment'] {
  const s = (raw || '').toLowerCase();
  if (s === 'released_to_seller') return 'paid';
  if (s === 'held_in_escrow') return 'escrowed';
  if (s === 'refunded') return 'refunded';
  return 'pending';
}

function normReturnStatus(raw: string): ReturnRecord['status'] {
  const s = (raw || '').toLowerCase();
  if (s === 'refunded' || s === 'replaced' || s === 'completed') return 'refunded';
  if (s === 'approved' || s === 'in_return' || s === 'seller_received' || s === 'inspected') return 'approved';
  if (s === 'rejected' || s === 'cancelled') return 'rejected';
  return 'requested';
}

function normSupportStatus(raw: string): SupportTicket['status'] {
  const s = (raw || '').toLowerCase();
  if (s === 'resolved' || s === 'closed') return 'resolved';
  if (s === 'in_progress') return 'in_progress';
  return 'open';
}

export async function readAdminQueues(roles?: RoleKey[]): Promise<Partial<BackendSnapshot> | null> {
  if (!supabase) return null;
  const allowSupport = !roles || hasAnyRole(roles, ['support_admin']);
  const allowVendor = !roles || hasAnyRole(roles, ['vendor_admin', 'chinese_manager']);
  const allowOrder = !roles || hasAnyRole(roles, ['order_admin']);
  const allowDisputes = allowSupport || allowOrder;
  const allowSettlements = !roles || hasAnyRole(roles, ['finance_admin']);

  const [custRes, vendorRes, supportRes, orderRes, returnRes, disputeRes, settlementRes] = await Promise.all([
    allowSupport ? safeRpc<OrbidRow>('admin_list_customers', { p_query: null, p_status: null, p_limit: 100, p_offset: 0 }) : Promise.resolve(null),
    allowVendor ? safeRpc<OrbidRow>('admin_list_vendor_applications') : Promise.resolve(null),
    allowSupport ? safeRpc<OrbidRow>('admin_list_support_requests', { p_status: null, p_query: null, p_limit: 100, p_offset: 0 }) : Promise.resolve(null),
    allowOrder ? safeRpc<OrbidRow>('admin_list_orders', { p_status: null, p_query: null, p_limit: 100, p_offset: 0 }) : Promise.resolve(null),
    allowOrder ? safeRpc<OrbidRow>('admin_list_returns', { p_limit: 100, p_offset: 0 }) : Promise.resolve(null),
    allowDisputes ? safeRpc<OrbidRow>('admin_list_disputes', { p_limit: 100, p_offset: 0 }) : Promise.resolve(null),
    allowSettlements ? safeRpc<OrbidRow>('admin_list_settlements', { p_limit: 100, p_offset: 0 }) : Promise.resolve(null),
  ]);

  const out: Partial<BackendSnapshot> = {};

  if (custRes && custRes.success !== false && Array.isArray(custRes.rows)) {
    out.customers = (custRes.rows as OrbidRow[]).map((r): CustomerRecord => ({
      id: str(r.id),
      name: str(r.full_name) || '—',
      email: str(r.email) || '—',
      phone: str(r.phone) || '—',
      state: str(r.state) || '—',
      joined: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
      orders: num(r.orders_count),
      spend: num(r.total_spend),
      status: 'active',
      walletBalance: num(r.wallet_balance),
      lastActive: str(r.last_active) ? str(r.last_active).slice(0, 10) : '—',
      activities: [],
    }));
  }

  if (vendorRes && vendorRes.success !== false && Array.isArray(vendorRes.applications)) {
    const docsByUser = new Map<string, OrbidRow[]>();
    const docsList = Array.isArray(vendorRes.documents) ? (vendorRes.documents as OrbidRow[]) : [];
    for (const d of docsList) {
      const uid = str(d.user_id);
      const arr = docsByUser.get(uid) ?? [];
      arr.push(d);
      docsByUser.set(uid, arr);
    }

    const coveredUsers = new Set<string>();
    const vendors: VendorRecord[] = [];

    // 1. Every capability application (Sell, Drop, Aff, etc.) — not collapsed to 1 per user
    for (const app of vendorRes.applications as OrbidRow[]) {
      const uid = str(app.user_id);
      coveredUsers.add(uid);
      const userDocs = docsByUser.get(uid) ?? [];
      const docStatuses = userDocs.map((d) => normDocStatus(str(d.status)));
      const appStatus = str(app.status);
      const acctStatus = str(app.account_status).toLowerCase();
      const sfStatus = str(app.storefront_status).toLowerCase();
      const isSuspended = acctStatus === 'suspended' || sfStatus === 'paused';
      const country = str(app.country).toLowerCase();
      const info = app.supporting_info && typeof app.supporting_info === 'object'
        ? (app.supporting_info as Record<string, unknown>)
        : undefined;
      vendors.push({
        id: uid,
        queueKey: `app:${str(app.id)}`,
        sourceType: 'capability',
        applicationId: str(app.id),
        capability: str(app.capability) || 'Sell',
        name: str(app.store_name) || '—',
        owner: str(app.full_name) || '—',
        email: str(app.email) || '—',
        phone: str(app.phone) || '—',
        category: str(app.capability) || '—',
        state: str(app.state) || '—',
        status: isSuspended ? 'suspended' : normVendorQueueStatus(appStatus, docStatuses),
        kycStatus: normKycStatus(appStatus, docStatuses),
        docs: userDocs.map(mapDocRecord),
        supportingInfo: info,
        reviewNotes: app.review_notes ? str(app.review_notes) : undefined,
        commissionPct: num(app.commission_pct),
        sales: 0,
        orders: 0,
        rating: 0,
        isChinese: country === 'cn' || country === 'china',
        registeredAt: str(app.submitted_at) ? str(app.submitted_at).slice(0, 10) : '—',
      });
    }

    // 2. Seller verification submissions (orbid_seller_verifications)
    const verifsList = Array.isArray(vendorRes.seller_verifications) ? (vendorRes.seller_verifications as OrbidRow[]) : [];
    for (const sv of verifsList) {
      const uid = str(sv.seller_id);
      coveredUsers.add(uid);
      const userDocs = docsByUser.get(uid) ?? [];
      const docPaths = strArr(sv.document_paths);
      const pathDocs: VendorDocRecord[] = docPaths.map((path, idx) => ({
        name: `Verification doc ${idx + 1}`,
        status: sv.status === 'approved' ? 'approved' : sv.status === 'rejected' ? 'rejected' : 'pending',
        storagePath: path,
        originalFilename: path.split('/').pop() || path,
      }));
      const mergedDocs = [...userDocs.map(mapDocRecord), ...pathDocs];
      const docStatuses = mergedDocs.map((d) => d.status);
      const svStatus = str(sv.status).toLowerCase();
      const acctStatus = str(sv.account_status).toLowerCase();
      const sfStatus = str(sv.storefront_status).toLowerCase();
      const isSuspended = acctStatus === 'suspended' || sfStatus === 'paused';
      const mappedStatus: VendorRecord['status'] = isSuspended
        ? 'suspended'
        : svStatus === 'approved'
          ? 'active'
          : svStatus === 'rejected' || svStatus === 'revoked'
            ? 'rejected'
            : 'pending';
      const country = str(sv.country).toLowerCase();
      vendors.push({
        id: uid,
        queueKey: `sv:${str(sv.id)}`,
        sourceType: 'seller_verification',
        applicationId: str(sv.id),
        capability: 'Seller Verification',
        name: str(sv.business_name) || str(sv.store_name) || '—',
        owner: str(sv.full_name) || '—',
        email: str(sv.email) || '—',
        phone: str(sv.phone) || '—',
        category: 'Seller Verification',
        state: str(sv.state) || '—',
        status: mappedStatus,
        kycStatus: svStatus === 'approved' ? 'verified' : svStatus === 'rejected' ? 'rejected' : normKycStatus(svStatus, docStatuses),
        docs: mergedDocs,
        supportingInfo: {
          business_name: sv.business_name ?? undefined,
          business_registration: sv.business_registration ?? undefined,
          address: sv.address ?? undefined,
          phone: sv.phone ?? undefined,
          email: sv.email ?? undefined,
        },
        reviewNotes: sv.review_notes ? str(sv.review_notes) : undefined,
        commissionPct: num(sv.commission_pct),
        sales: 0,
        orders: 0,
        rating: 0,
        isChinese: country === 'cn' || country === 'china',
        registeredAt: str(sv.submitted_at) ? str(sv.submitted_at).slice(0, 10) : '—',
      });
    }

    // 3. Standalone KYC document submissions (users without capability app or seller verification)
    for (const [uid, userDocs] of docsByUser) {
      if (coveredUsers.has(uid) || userDocs.length === 0) continue;
      const docStatuses = userDocs.map((d) => normDocStatus(str(d.status)));
      vendors.push({
        id: uid,
        queueKey: `kyc:${uid}`,
        sourceType: 'kyc',
        capability: 'KYC Documents',
        name: `User ${uid.slice(0, 8)}`,
        owner: '—',
        email: '—',
        phone: '—',
        category: 'KYC Documents',
        state: '—',
        status: docStatuses.includes('rejected') ? 'rejected' : docStatuses.every((s) => s === 'approved') ? 'active' : 'pending',
        kycStatus: docStatuses.includes('rejected') ? 'rejected' : docStatuses.every((s) => s === 'approved') ? 'verified' : 'pending',
        docs: userDocs.map(mapDocRecord),
        commissionPct: 0,
        sales: 0,
        orders: 0,
        rating: 0,
        isChinese: false,
        registeredAt: str(userDocs[0]?.created_at) ? str(userDocs[0].created_at).slice(0, 10) : '—',
      });
    }

    out.vendors = vendors;
  }

  if (supportRes && supportRes.success !== false && Array.isArray(supportRes.rows)) {
    out.supportTickets = (supportRes.rows as OrbidRow[]).map((r): SupportTicket => ({
      id: str(r.id),
      reference: str(r.reference),
      customer: str(r.full_name) || '—',
      email: str(r.email) || '—',
      reason: str(r.reason),
      detail: str(r.details),
      status: normSupportStatus(str(r.status)),
      response: r.admin_response ? str(r.admin_response) : undefined,
      date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
    }));
  }

  if (orderRes && orderRes.success !== false && Array.isArray(orderRes.rows)) {
    out.orders = (orderRes.rows as OrbidRow[]).map((r): OrderRecord => {
      const ch = str(r.channel).toLowerCase();
      const channel: OrderRecord['channel'] = ch.includes('auction')
        ? 'Auction'
        : ch.includes('split')
          ? 'Split Share'
          : 'E-commerce';
      return {
        id: str(r.id),
        reference: str(r.order_reference) || str(r.id).slice(0, 8),
        customer: str(r.customer_name) || '—',
        vendor: str(r.vendor_name) || '—',
        items: num(r.items_count),
        total: num(r.total_amount),
        channel,
        fulfilment: normOrderStatus(str(r.order_status)),
        payment: normOrderPayment(str(r.payment_status)),
        date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
        courier: r.courier ? str(r.courier) : undefined,
        tracking: r.tracking_reference ? str(r.tracking_reference) : undefined,
      };
    });
  }

  if (returnRes && returnRes.success !== false && Array.isArray(returnRes.rows)) {
    out.returns = (returnRes.rows as OrbidRow[]).map((r): ReturnRecord => ({
      id: str(r.id),
      reference: str(r.reference),
      orderRef: str(r.order_reference),
      customer: str(r.customer_name) || '—',
      vendor: str(r.vendor_name) || '—',
      reason: str(r.reason),
      amount: num(r.amount),
      status: normReturnStatus(str(r.status)),
      date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
    }));
  }

  if (disputeRes && disputeRes.success !== false && Array.isArray(disputeRes.rows)) {
    out.disputes = (disputeRes.rows as OrbidRow[]).map((r): DisputeRecord => ({
      id: str(r.id),
      reference: str(r.id).slice(0, 8),
      orderRef: str(r.order_reference),
      buyer: str(r.buyer_name) || '—',
      vendor: str(r.vendor_name) || '—',
      reason: str(r.reason),
      detail: str(r.description),
      status: str(r.status) === 'resolved' || str(r.status) === 'closed' ? 'resolved' : 'open',
      resolution: r.resolution_notes ? str(r.resolution_notes) : undefined,
      date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
    }));
  }

  if (settlementRes && settlementRes.success !== false && Array.isArray(settlementRes.rows)) {
    out.settlements = (settlementRes.rows as OrbidRow[]).map((r): SettlementRecord => ({
      id: str(r.id),
      vendor: str(r.vendor_name) || '—',
      orderRef: str(r.order_reference),
      gross: num(r.gross_amount),
      commissionPct: num(r.commission_pct),
      commission: num(r.commission_amount),
      net: num(r.net_amount),
      status: str(r.status) === 'completed' ? 'settled' : 'pending',
      date: str(r.completed_at) ? str(r.completed_at).slice(0, 10) : '—',
    }));
  }

  return out;
}

// ---- M10: Remaining Read Bundles (Activity, Complaints, Promotions, Trust, Settings/CMS) ----

export async function readM10Bundles(roles?: RoleKey[]): Promise<Partial<BackendSnapshot> | null> {
  if (!supabase) return null;
  const allowAny = !roles || roles.length > 0;
  const allowVendor = !roles || hasAnyRole(roles, ['vendor_admin']);
  const allowLogistics = !roles || hasAnyRole(roles, ['logistics_admin']);
  const allowSupport = !roles || hasAnyRole(roles, ['support_admin']);
  const allowSuper = !roles || hasAnyRole(roles, ['super_admin']);

  const [actRes, vcRes, dcRes, promoRes, trustRes, cfgRes] = await Promise.all([
    allowAny ? safeRpc<OrbidRow>('admin_list_activity', { p_limit: 50 }) : Promise.resolve(null),
    allowVendor ? safeRpc<OrbidRow>('admin_list_vendor_complaints') : Promise.resolve(null),
    allowLogistics ? safeRpc<OrbidRow>('admin_list_delivery_complaints') : Promise.resolve(null),
    allowSuper ? safeRpc<OrbidRow>('admin_list_promotions_bundle') : Promise.resolve(null),
    allowSupport ? safeRpc<OrbidRow>('admin_list_trust_bundle') : Promise.resolve(null),
    allowAny ? safeRpc<OrbidRow>('admin_get_site_settings_bundle') : Promise.resolve(null),
  ]);

  const out: Partial<BackendSnapshot> = {};

  if (actRes && actRes.success !== false && Array.isArray(actRes.rows)) {
    out.auditLog = (actRes.rows as OrbidRow[]).map((r): ActivityLogEntry => ({
      id: str(r.id),
      text: str(r.text),
      at: str(r.at) ? str(r.at).slice(0, 16).replace('T', ' ') : '—',
    }));
  }

  if (vcRes && vcRes.success !== false && Array.isArray(vcRes.rows)) {
    out.vendorComplaints = (vcRes.rows as OrbidRow[]).map((r): VendorComplaint => ({
      id: str(r.id),
      vendorId: str(r.vendor_id),
      vendorName: str(r.vendor_name) || '—',
      reporter: str(r.reporter) || '—',
      subject: str(r.subject),
      detail: str(r.detail),
      status: (str(r.status) as VendorComplaint['status']) || 'open',
      date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
    }));
  }

  if (dcRes && dcRes.success !== false && Array.isArray(dcRes.rows)) {
    out.deliveryComplaints = (dcRes.rows as OrbidRow[]).map((r): DeliveryComplaint => ({
      id: str(r.id),
      reference: str(r.reference),
      customer: str(r.customer) || '—',
      orderRef: str(r.order_ref) || '—',
      detail: str(r.detail),
      status: str(r.status) === 'resolved' ? 'resolved' : 'open',
      date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
    }));
  }

  if (promoRes && promoRes.success !== false) {
    if (Array.isArray(promoRes.coupons)) {
      out.coupons = (promoRes.coupons as OrbidRow[]).map((r): CouponRecord => ({
        id: str(r.id),
        code: str(r.code),
        type: str(r.discount_type) === 'percentage' ? 'Percent' : 'Fixed',
        value: num(r.discount_value),
        minPurchase: num(r.min_purchase),
        uses: 0,
        limit: num(r.max_redemptions),
        expires: str(r.expires_at) ? str(r.expires_at).slice(0, 10) : '—',
        status: r.is_active === false ? 'paused' : 'active',
      }));
    }
    if (Array.isArray(promoRes.campaigns)) {
      out.campaigns = (promoRes.campaigns as OrbidRow[]).map((r): CampaignRecord => {
        const st = str(r.status);
        const status: CampaignRecord['status'] = st === 'approved' || st === 'active' ? 'live' : st === 'rejected' ? 'rejected' : 'pending';
        return {
          id: str(r.id),
          name: str(r.name),
          seller: str(r.seller_id).slice(0, 8),
          format: str(r.format),
          budget: num(r.budget),
          status,
          dates: str(r.starts_at) ? str(r.starts_at).slice(0, 10) : '—',
        };
      });
    }
    if (Array.isArray(promoRes.flash_sales)) {
      out.flashSales = (promoRes.flash_sales as OrbidRow[]).map((r): FlashSaleRecord => ({
        id: str(r.id),
        title: str(r.title),
        products: num(r.product_count),
        discount: num(r.discount_pct),
        window: str(r.window_label) || '—',
        status: (str(r.status) as FlashSaleRecord['status']) || 'scheduled',
      }));
    }
    if (Array.isArray(promoRes.notifications)) {
      out.notifications = (promoRes.notifications as OrbidRow[]).map((r): NotificationRecord => ({
        id: str(r.id),
        title: str(r.title),
        audience: 'All users',
        channel: 'In-app',
        sentAt: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
        reach: 1,
      }));
    }
    if (Array.isArray(promoRes.featured_vendors)) {
      out.featuredVendors = (promoRes.featured_vendors as unknown[]).map((x) => String(x));
    }
  }

  if (trustRes && trustRes.success !== false) {
    if (Array.isArray(trustRes.reviews)) {
      out.reviews = (trustRes.reviews as OrbidRow[]).map((r): ReviewRecord => ({
        id: str(r.id),
        product: str(r.product) || 'Product',
        customer: str(r.customer) || '—',
        vendor: str(r.vendor) || '—',
        rating: num(r.rating),
        body: str(r.body),
        status: str(r.status) === 'hidden' ? 'hidden' : 'published',
        date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
      }));
    }
    if (Array.isArray(trustRes.reported_vendors)) {
      out.reportedVendors = (trustRes.reported_vendors as OrbidRow[]).map((r): ReportedVendor => ({
        id: str(r.id),
        vendor: str(r.vendor_name) || '—',
        reporter: str(r.reporter) || '—',
        reason: str(r.reason),
        detail: str(r.detail),
        status: (str(r.status) as ReportedVendor['status']) || 'open',
        findings: r.findings ? str(r.findings) : undefined,
        date: str(r.created_at) ? str(r.created_at).slice(0, 10) : '—',
      }));
    }
  }

  if (cfgRes && cfgRes.success !== false) {
    const cfg = (cfgRes.config && typeof cfgRes.config === 'object' ? cfgRes.config : {}) as OrbidRow;
    const settings: SiteSettings = {
      siteName: str(cfg.site_name) || 'Orbid',
      supportEmail: str(cfg.support_email) || '—',
      supportPhone: str(cfg.support_phone) || '—',
      terms: str(cfg.terms_text),
      privacy: str(cfg.privacy_text),
      deliveryFee: cfg.delivery_fee != null ? num(cfg.delivery_fee) : null,
      minWithdrawal: cfg.min_withdrawal_amount != null ? num(cfg.min_withdrawal_amount) : null,
      sendmeEnabled: cfg.sendme_enabled != null ? cfg.sendme_enabled === true : null,
      escrowWindowHours: cfg.escrow_window_hours != null ? num(cfg.escrow_window_hours) : null,
    };
    out.settings = settings;
    if (Array.isArray(cfgRes.sections)) {
      out.homepageSections = (cfgRes.sections as OrbidRow[]).map((s): HomepageSectionRecord => ({
        id: str(s.id),
        title: str(s.title),
        type: str(s.section_type),
        active: s.is_active !== false,
        order: num(s.display_order),
      }));
    }
    if (Array.isArray(cfgRes.faqs)) {
      out.faqs = (cfgRes.faqs as OrbidRow[]).map((f): FaqRecord => ({
        id: str(f.id),
        question: str(f.question),
        answer: str(f.answer),
        category: str(f.category) || 'Buying',
      }));
    }
  }

  return out;
}
