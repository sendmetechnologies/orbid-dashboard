export type RoleKey =
  | 'super_admin'
  | 'product_admin'
  | 'vendor_admin'
  | 'order_admin'
  | 'finance_admin'
  | 'support_admin'
  | 'logistics_admin'
  | 'chinese_manager';

export type SectionKey =
  | 'overview'
  | 'platform-activity'
  | 'product-catalogue'
  | 'product-approvals'
  | 'categories'
  | 'vendor-directory'
  | 'vendor-verification'
  | 'vendor-complaints'
  | 'vendor-products'
  | 'customer-directory'
  | 'customer-profiles'
  | 'customer-support'
  | 'customer-activity'
  | 'orders'
  | 'order-queue'
  | 'order-detail'
  | 'returns'
  | 'disputes'
  | 'payments'
  | 'transactions'
  | 'settlements'
  | 'withdrawals'
  | 'refunds'
  | 'finance-reports'
  | 'deliveries'
  | 'shipment-tracking'
  | 'failed-deliveries'
  | 'delivery-charges'
  | 'delivery-complaints'
  | 'chinese-approvals'
  | 'chinese-sellers'
  | 'chinese-withdrawals'
  | 'coupons'
  | 'campaigns'
  | 'banners'
  | 'features'
  | 'flash-sales'
  | 'notifications'
  | 'referrals'
  | 'reviews'
  | 'reported-vendors'
  | 'satisfaction'
  | 'sales-report'
  | 'product-performance'
  | 'vendor-performance'
  | 'customer-growth'
  | 'abandoned-carts'
  | 'revenue-commissions'
  | 'homepage-content'
  | 'site-info'
  | 'faqs'
  | 'policies'
  | 'admin-accounts'
  | 'permissions'
  | 'payment-settings';

export type NavGroup =
  | 'Overview'
  | 'Products'
  | 'Vendors'
  | 'Customers'
  | 'Orders'
  | 'Finance'
  | 'Logistics'
  | 'China sellers'
  | 'Promotions'
  | 'Trust & safety'
  | 'Reports'
  | 'Settings';

export interface NavItem {
  key: SectionKey;
  label: string;
  short: string;
  group: NavGroup;
}

export const SECTION_META: Record<SectionKey, NavItem> = {
  overview: { key: 'overview', label: 'Dashboard overview', short: 'Overview', group: 'Overview' },
  'platform-activity': { key: 'platform-activity', label: 'Platform activity', short: 'Platform activity', group: 'Overview' },
  'product-catalogue': { key: 'product-catalogue', label: 'Product catalogue', short: 'Product catalogue', group: 'Products' },
  'product-approvals': { key: 'product-approvals', label: 'Product approvals', short: 'Product approvals', group: 'Products' },
  categories: { key: 'categories', label: 'Categories & subcategories', short: 'Categories', group: 'Products' },
  'vendor-directory': { key: 'vendor-directory', label: 'Vendor directory', short: 'Vendor directory', group: 'Vendors' },
  'vendor-verification': { key: 'vendor-verification', label: 'Vendor verification', short: 'Vendor verification', group: 'Vendors' },
  'vendor-complaints': { key: 'vendor-complaints', label: 'Vendor complaints', short: 'Vendor complaints', group: 'Vendors' },
  'vendor-products': { key: 'vendor-products', label: 'Vendor products', short: 'Vendor products', group: 'Vendors' },
  'customer-directory': { key: 'customer-directory', label: 'Customer directory', short: 'Customer directory', group: 'Customers' },
  'customer-profiles': { key: 'customer-profiles', label: 'Customer profiles', short: 'Customer profiles', group: 'Customers' },
  'customer-support': { key: 'customer-support', label: 'Customer support', short: 'Customer support', group: 'Customers' },
  'customer-activity': { key: 'customer-activity', label: 'Customer activity', short: 'Customer activity', group: 'Customers' },
  orders: { key: 'orders', label: 'All orders', short: 'All orders', group: 'Orders' },
  'order-queue': { key: 'order-queue', label: 'Order queue', short: 'Order queue', group: 'Orders' },
  'order-detail': { key: 'order-detail', label: 'Order detail', short: 'Order detail', group: 'Orders' },
  returns: { key: 'returns', label: 'Returns & refunds', short: 'Returns', group: 'Orders' },
  disputes: { key: 'disputes', label: 'Order disputes', short: 'Disputes', group: 'Orders' },
  payments: { key: 'payments', label: 'Payments', short: 'Payments', group: 'Finance' },
  transactions: { key: 'transactions', label: 'Transactions', short: 'Transactions', group: 'Finance' },
  settlements: { key: 'settlements', label: 'Settlements & commissions', short: 'Settlements', group: 'Finance' },
  withdrawals: { key: 'withdrawals', label: 'Withdrawal requests', short: 'Withdrawals', group: 'Finance' },
  refunds: { key: 'refunds', label: 'Refunds', short: 'Refunds', group: 'Finance' },
  'finance-reports': { key: 'finance-reports', label: 'Financial reports', short: 'Financial reports', group: 'Finance' },
  deliveries: { key: 'deliveries', label: 'Deliveries', short: 'Deliveries', group: 'Logistics' },
  'shipment-tracking': { key: 'shipment-tracking', label: 'Shipment tracking', short: 'Shipment tracking', group: 'Logistics' },
  'failed-deliveries': { key: 'failed-deliveries', label: 'Failed deliveries', short: 'Failed deliveries', group: 'Logistics' },
  'delivery-charges': { key: 'delivery-charges', label: 'Delivery charges', short: 'Delivery charges', group: 'Logistics' },
  'delivery-complaints': { key: 'delivery-complaints', label: 'Delivery complaints', short: 'Delivery complaints', group: 'Logistics' },
  'chinese-approvals': { key: 'chinese-approvals', label: 'Chinese seller approvals', short: 'Seller approvals', group: 'China sellers' },
  'chinese-sellers': { key: 'chinese-sellers', label: 'Chinese sellers', short: 'Chinese sellers', group: 'China sellers' },
  'chinese-withdrawals': { key: 'chinese-withdrawals', label: 'Chinese withdrawal approvals', short: 'Withdrawal approvals', group: 'China sellers' },
  coupons: { key: 'coupons', label: 'Coupons', short: 'Coupons', group: 'Promotions' },
  campaigns: { key: 'campaigns', label: 'Campaigns', short: 'Campaigns', group: 'Promotions' },
  banners: { key: 'banners', label: 'Homepage banners', short: 'Homepage banners', group: 'Promotions' },
  features: { key: 'features', label: 'Featured products & vendors', short: 'Featured items', group: 'Promotions' },
  'flash-sales': { key: 'flash-sales', label: 'Flash sales', short: 'Flash sales', group: 'Promotions' },
  notifications: { key: 'notifications', label: 'Promotional notifications', short: 'Notifications', group: 'Promotions' },
  referrals: { key: 'referrals', label: 'Referral programme', short: 'Referrals', group: 'Promotions' },
  reviews: { key: 'reviews', label: 'Customer reviews', short: 'Reviews', group: 'Trust & safety' },
  'reported-vendors': { key: 'reported-vendors', label: 'Reported vendors', short: 'Reported vendors', group: 'Trust & safety' },
  satisfaction: { key: 'satisfaction', label: 'Customer satisfaction', short: 'Satisfaction', group: 'Trust & safety' },
  'sales-report': { key: 'sales-report', label: 'Sales report', short: 'Sales report', group: 'Reports' },
  'product-performance': { key: 'product-performance', label: 'Best-selling products', short: 'Best-selling products', group: 'Reports' },
  'vendor-performance': { key: 'vendor-performance', label: 'Top-performing vendors', short: 'Top vendors', group: 'Reports' },
  'customer-growth': { key: 'customer-growth', label: 'Customer growth', short: 'Customer growth', group: 'Reports' },
  'abandoned-carts': { key: 'abandoned-carts', label: 'Abandoned carts', short: 'Abandoned carts', group: 'Reports' },
  'revenue-commissions': { key: 'revenue-commissions', label: 'Revenue & commissions', short: 'Revenue & commissions', group: 'Reports' },
  'homepage-content': { key: 'homepage-content', label: 'Homepage content', short: 'Homepage content', group: 'Settings' },
  'site-info': { key: 'site-info', label: 'Site information', short: 'Site information', group: 'Settings' },
  faqs: { key: 'faqs', label: 'FAQs & support details', short: 'FAQs & support', group: 'Settings' },
  policies: { key: 'policies', label: 'Policies & terms', short: 'Policies & terms', group: 'Settings' },
  'admin-accounts': { key: 'admin-accounts', label: 'Admin accounts', short: 'Admin accounts', group: 'Settings' },
  permissions: { key: 'permissions', label: 'Role permissions', short: 'Role permissions', group: 'Settings' },
  'payment-settings': { key: 'payment-settings', label: 'Payment & delivery settings', short: 'Payment & delivery', group: 'Settings' },
};

export const NAV_GROUPS: NavGroup[] = [
  'Overview',
  'Products',
  'Vendors',
  'Customers',
  'Orders',
  'Finance',
  'Logistics',
  'China sellers',
  'Promotions',
  'Trust & safety',
  'Reports',
  'Settings',
];

export const ROLE_META: Record<RoleKey, { label: string; short: string; responsibility: string; sections: SectionKey[] }> = {
  super_admin: {
    label: 'Super Admin',
    short: 'SA',
    responsibility: 'Full platform control',
    sections: Object.keys(SECTION_META) as SectionKey[],
  },
  product_admin: {
    label: 'Product Admin',
    short: 'PA',
    responsibility: 'Products and categories',
    sections: ['product-catalogue', 'product-approvals', 'categories'],
  },
  vendor_admin: {
    label: 'Vendor Admin',
    short: 'VA',
    responsibility: 'Seller registration and verification',
    sections: ['vendor-directory', 'vendor-verification', 'vendor-complaints', 'vendor-products'],
  },
  order_admin: {
    label: 'Order Admin',
    short: 'OA',
    responsibility: 'Orders and fulfilment',
    sections: ['orders', 'order-queue', 'order-detail', 'returns', 'disputes'],
  },
  finance_admin: {
    label: 'Finance Admin',
    short: 'FA',
    responsibility: 'Payments, refunds and settlements',
    sections: ['payments', 'transactions', 'settlements', 'withdrawals', 'refunds', 'finance-reports', 'sales-report', 'product-performance', 'vendor-performance', 'customer-growth', 'abandoned-carts', 'revenue-commissions'],
  },
  support_admin: {
    label: 'Customer Support Admin',
    short: 'CS',
    responsibility: 'Complaints and customer issues',
    sections: ['customer-directory', 'customer-profiles', 'customer-support', 'customer-activity', 'reviews', 'reported-vendors', 'satisfaction', 'disputes'],
  },
  logistics_admin: {
    label: 'Logistics Admin',
    short: 'LA',
    responsibility: 'Deliveries and tracking',
    sections: ['deliveries', 'shipment-tracking', 'failed-deliveries', 'delivery-charges', 'delivery-complaints'],
  },
  chinese_manager: {
    label: 'Chinese Team Manager',
    short: 'CM',
    responsibility: 'Chinese sellers, seller approvals and withdrawal approvals',
    sections: ['chinese-approvals', 'chinese-sellers', 'chinese-withdrawals'],
  },
};

export const ROLE_ORDER: RoleKey[] = [
  'super_admin',
  'product_admin',
  'vendor_admin',
  'order_admin',
  'finance_admin',
  'support_admin',
  'logistics_admin',
  'chinese_manager',
];

export type ProductStatus = 'live' | 'pending' | 'rejected' | 'removed' | 'draft';
export interface ProductRecord {
  id: string;
  title: string;
  description: string;
  vendor: string;
  vendorId: string;
  category: string;
  subcategory: string;
  price: number;
  stock: number;
  status: ProductStatus;
  featured: boolean;
  images: string[];
  flagReason?: string;
  updatedAt: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  parentId: string | null;
  active: boolean;
}

export type VendorStatus = 'active' | 'pending' | 'suspended' | 'rejected';
export interface VendorDocRecord {
  id?: string;
  name: string;
  status: 'approved' | 'pending' | 'missing' | 'rejected';
  storagePath?: string;
  originalFilename?: string;
  reviewNotes?: string;
}
export interface VendorRecord {
  id: string;
  queueKey?: string;
  sourceType?: 'capability' | 'seller_verification' | 'kyc';
  applicationId?: string;
  capability?: string;
  name: string;
  owner: string;
  email: string;
  phone: string;
  category: string;
  state: string;
  status: VendorStatus;
  kycStatus: 'verified' | 'pending' | 'rejected';
  docs: VendorDocRecord[];
  supportingInfo?: Record<string, unknown>;
  reviewNotes?: string;
  commissionPct: number;
  sales: number;
  orders: number;
  rating: number;
  isChinese: boolean;
  registeredAt: string;
}

export interface VendorComplaint {
  id: string;
  vendorId: string;
  vendorName: string;
  reporter: string;
  subject: string;
  detail: string;
  status: 'open' | 'investigating' | 'resolved';
  date: string;
}

export type CustomerStatus = 'active' | 'suspended';
export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  state: string;
  joined: string;
  orders: number;
  spend: number;
  status: CustomerStatus;
  walletBalance: number;
  lastActive: string;
  activities: { date: string; action: string }[];
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export interface OrderRecord {
  id: string;
  reference: string;
  customer: string;
  vendor: string;
  items: number;
  total: number;
  channel: 'E-commerce' | 'Auction' | 'Split Share';
  fulfilment: OrderStatus;
  payment: 'paid' | 'pending' | 'refunded' | 'escrowed';
  date: string;
  courier?: string;
  tracking?: string;
}
export interface ReturnRecord {
  id: string;
  reference: string;
  orderRef: string;
  customer: string;
  vendor: string;
  reason: string;
  amount: number;
  status: 'requested' | 'approved' | 'refunded' | 'rejected';
  date: string;
}
export interface DisputeRecord {
  id: string;
  reference: string;
  orderRef: string;
  buyer: string;
  vendor: string;
  reason: string;
  detail: string;
  status: 'open' | 'resolved';
  resolution?: string;
  date: string;
}

export interface PaymentRecord {
  id: string;
  reference: string;
  customer: string;
  purpose: string;
  amount: number;
  status: 'successful' | 'failed' | 'pending';
  provider: string;
  date: string;
}
export interface SettlementRecord {
  id: string;
  vendor: string;
  orderRef: string;
  gross: number;
  commissionPct: number;
  commission: number;
  net: number;
  status: 'pending' | 'settled';
  date: string;
}
export interface WithdrawalRecord {
  id: string;
  reference: string;
  vendor: string;
  vendorId: string;
  isChinese: boolean;
  amount: number;
  bank: string;
  status: 'submitted' | 'forwarded' | 'approved' | 'rejected' | 'paid';
  requestedAt: string;
  forwardedAt?: string;
  decidedBy?: string;
  note?: string;
}
export interface RefundRecord {
  id: string;
  reference: string;
  orderRef: string;
  customer: string;
  amount: number;
  reason: string;
  status: 'approved' | 'processed';
  date: string;
}

export type DeliveryStatus = 'assigned' | 'in_transit' | 'delivered' | 'failed';
export interface DeliveryRecord {
  id: string;
  reference: string;
  orderRef: string;
  customer: string;
  vendor: string;
  courier: string;
  courierPhone: string;
  plate: string;
  status: DeliveryStatus;
  fee: number;
  eta: string;
  issue?: string;
}
export interface DeliveryComplaint {
  id: string;
  reference: string;
  customer: string;
  orderRef: string;
  detail: string;
  status: 'open' | 'resolved';
  date: string;
}
export type CouponStatus = 'active' | 'paused' | 'expired';
export interface CouponRecord {
  id: string;
  code: string;
  type: 'Percent' | 'Fixed';
  value: number;
  minPurchase: number;
  uses: number;
  limit: number;
  expires: string;
  status: CouponStatus;
}
export interface CampaignRecord {
  id: string;
  name: string;
  seller: string;
  format: string;
  budget: number;
  status: 'pending' | 'live' | 'rejected';
  dates: string;
}
export interface BannerRecord {
  id: string;
  title: string;
  subtitle: string;
  slot: string;
  active: boolean;
  dates: string;
}
export interface FlashSaleRecord {
  id: string;
  title: string;
  products: number;
  discount: number;
  window: string;
  status: 'scheduled' | 'live' | 'ended';
}
export interface NotificationRecord {
  id: string;
  title: string;
  audience: string;
  channel: string;
  sentAt: string;
  reach: number;
}
export interface ReferralRecord {
  id: string;
  name: string;
  code: string;
  referrer: string;
  refereeRole: string;
  status: 'pending' | 'qualified' | 'rewarded';
  reward: number;
  date: string;
}
export interface ReviewRecord {
  id: string;
  product: string;
  customer: string;
  vendor: string;
  rating: number;
  body: string;
  status: 'published' | 'flagged' | 'hidden';
  date: string;
}
export interface SupportTicket {
  id: string;
  reference: string;
  customer: string;
  email: string;
  reason: string;
  detail: string;
  status: 'open' | 'in_progress' | 'resolved';
  response?: string;
  date: string;
}
export interface ReportedVendor {
  id: string;
  vendor: string;
  reporter: string;
  reason: string;
  detail: string;
  status: 'open' | 'investigating' | 'resolved';
  findings?: string;
  date: string;
}
export interface AdminAccount {
  id: string;
  assignmentKey?: string;
  name: string;
  email: string;
  role: RoleKey | 'accountant';
  status: 'active' | 'disabled';
  lastActive: string;
  wasInvited?: boolean;
  inviteAccepted?: boolean;
  invitedAt?: string;
}
export interface FaqRecord {
  id: string;
  question: string;
  answer: string;
  category: string;
}
export interface HomepageSectionRecord {
  id: string;
  title: string;
  type: string;
  active: boolean;
  order: number;
}

export interface ActivityLogEntry {
  id: string;
  text: string;
  at: string;
}

export interface SiteSettings {
  siteName: string;
  supportEmail: string;
  supportPhone: string;
  terms: string;
  privacy: string;
  deliveryFee: number | null;
  minWithdrawal: number | null;
  sendmeEnabled: boolean | null;
  escrowWindowHours: number | null;
}

export interface FinancialSummaryRecord {
  gmv: number;
  orderCount: number;
  unitsSold: number;
  refundedValue: number;
  refundCount: number;
  netSales: number;
  commissionEarned: number;
  settlementCount: number;
  sellerEarningsSettled: number;
  payoutsCompleted: number;
  payoutCount: number;
  pendingSettlements: number;
  pendingSettlementsValue: number;
  pendingCommissionEstimate: number;
  escrowBalance: number;
  walletCredits: number;
  walletDebits: number;
  checkoutPaidCount: number;
  checkoutFailedCount: number;
  checkoutExpiredCount: number;
  orderStatusCounts: Record<string, number>;
}

export interface CustomerSummaryRecord {
  totalRegisteredBuyers: number;
  verifiedBuyers: number;
  buyingBuyers: number;
  newBuyers: number;
  returningBuyers: number;
  repeatRatePct: number;
  avgOrdersPerBuyer: number;
  avgOrderValue: number;
  activeAuctionWatchers: number;
}

export interface SalesTrendPoint {
  bucket: string;
  orderCount: number;
  gmv: number;
  netSales: number;
}

export interface SellerPerformanceRecord {
  sellerId: string;
  storeName: string;
  verified: boolean;
  orderCount: number;
  gmv: number;
  commission: number;
  earnings: number;
  refunds: number;
  liveProducts: number;
}

export interface CategoryPerformanceRecord {
  category: string;
  orderCount: number;
  unitsSold: number;
  gmv: number;
  refunded: number;
}

export interface DeliverySummaryRecord {
  totalDeliveries: number;
  pendingDispatch: number;
  dispatched: number;
  inTransit: number;
  delivered: number;
  failed: number;
  returned: number;
  avgDispatchHours: number;
  avgDeliveryHours: number;
  onTimeRatePct: number;
}

export interface ReconciliationFlagRecord {
  flag: string;
  reference: string;
  detail: string;
  severity: string;
}

export interface ReturnRefundSummaryRecord {
  totalReturns: number;
  pendingReturns: number;
  approvedReturns: number;
  rejectedReturns: number;
  completedReturns: number;
  refundedValue: number;
  refundsCompleted: number;
  openDisputes: number;
  resolvedDisputes: number;
  avgDisputeResolutionHours: number;
}

export interface SearchDiscoverySummaryRecord {
  totalSearches: number;
  uniqueTerms: number;
  zeroResultSearches: number;
  zeroResultSharePct: number;
  topTerms: { query: string; count: number }[];
  recentlyViewedEvents: number;
}

export interface ReportExportLogRecord {
  reportName: string;
  periodLabel: string;
  format: string;
  createdAt: string;
}

export interface FinanceSettingsRecord {
  engineVersion: string;
  financeEngineEnabled: boolean;
  allowFixturePolicies: boolean;
  publishRequiresQuote: boolean;
  legacySettlementFallback: boolean;
  vatBps: number;
  vatInclusivePricing: boolean;
  goodsTaxEnabled: boolean;
  goodsTaxBps: number | null;
  shippingTaxable: boolean;
  affiliateFeeBps: number | null;
  directAffiliateBase: string | null;
  discountFundingMode: string | null;
}

export interface CommissionNodeRecord {
  id: string;
  parentId: string | null;
  level: number;
  label: string;
  sourceTag: string;
  active: boolean;
}

export interface CommissionPolicyEntry {
  rateBps: number;
  floorKobo: number;
  capKobo: number;
  version: number;
  sourceNodeId: string;
}

export interface CommissionCatalogueRecord {
  catalogueVersion: string;
  nodes: CommissionNodeRecord[];
  policies: Record<string, Record<string, CommissionPolicyEntry>>;
  quarantinedCount: number;
}

export interface BackendSnapshot {
  products: ProductRecord[];
  categories: CategoryRecord[];
  vendors: VendorRecord[];
  vendorComplaints: VendorComplaint[];
  customers: CustomerRecord[];
  orders: OrderRecord[];
  returns: ReturnRecord[];
  disputes: DisputeRecord[];
  payments: PaymentRecord[];
  settlements: SettlementRecord[];
  withdrawals: WithdrawalRecord[];
  refunds: RefundRecord[];
  deliveries: DeliveryRecord[];
  deliveryComplaints: DeliveryComplaint[];
  coupons: CouponRecord[];
  campaigns: CampaignRecord[];
  banners: BannerRecord[];
  flashSales: FlashSaleRecord[];
  notifications: NotificationRecord[];
  referrals: ReferralRecord[];
  featuredVendors: string[];
  reviews: ReviewRecord[];
  supportTickets: SupportTicket[];
  reportedVendors: ReportedVendor[];
  admins: AdminAccount[];
  faqs: FaqRecord[];
  homepageSections: HomepageSectionRecord[];
  settings: SiteSettings | null;
  auditLog: ActivityLogEntry[];
  financialSummary: FinancialSummaryRecord | null;
  customerSummary: CustomerSummaryRecord | null;
  salesTrend: SalesTrendPoint[];
  sellerPerformance: SellerPerformanceRecord[];
  categoryPerformance: CategoryPerformanceRecord[];
  deliverySummary: DeliverySummaryRecord | null;
  paymentReconciliation: ReconciliationFlagRecord[];
  returnRefundSummary: ReturnRefundSummaryRecord | null;
  searchDiscoverySummary: SearchDiscoverySummaryRecord | null;
  reportExportLog: ReportExportLogRecord[];
  financeSettings: FinanceSettingsRecord | null;
  commissionCatalogue: CommissionCatalogueRecord | null;
}
