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
  PaymentRecord,
  ProductRecord,
  ProductStatus,
  ReferralRecord,
  RefundRecord,
  ReportedVendor,
  ReturnRecord,
  ReviewRecord,
  RoleKey,
  SectionKey,
  SettlementRecord,
  SupportTicket,
  VendorComplaint,
  VendorRecord,
  VendorStatus,
  WithdrawalRecord,
} from '../types';

export type ExpectationId =
  | 'BE-001' | 'BE-002' | 'BE-003' | 'BE-004'
  | 'BE-010' | 'BE-011'
  | 'BE-020' | 'BE-021' | 'BE-022' | 'BE-023' | 'BE-024' | 'BE-025' | 'BE-026' | 'BE-027' | 'BE-028' | 'BE-029' | 'BE-030'
  | 'BE-031' | 'BE-032' | 'BE-033'
  | 'BE-040' | 'BE-041' | 'BE-042' | 'BE-043' | 'BE-044' | 'BE-045' | 'BE-046' | 'BE-047' | 'BE-048' | 'BE-049' | 'BE-050' | 'BE-051' | 'BE-052' | 'BE-053'
  | 'BE-060' | 'BE-061' | 'BE-062' | 'BE-063' | 'BE-064' | 'BE-065' | 'BE-066' | 'BE-067' | 'BE-068'
  | 'BE-070' | 'BE-071' | 'BE-072' | 'BE-073' | 'BE-074' | 'BE-075' | 'BE-076' | 'BE-077' | 'BE-078' | 'BE-079'
  | 'BE-080' | 'BE-081' | 'BE-082' | 'BE-083' | 'BE-084' | 'BE-085' | 'BE-086' | 'BE-087' | 'BE-088' | 'BE-089' | 'BE-090' | 'BE-091'
  | 'BE-100' | 'BE-101' | 'BE-102' | 'BE-103' | 'BE-104' | 'BE-105' | 'BE-106' | 'BE-107' | 'BE-108'
  | 'BE-110' | 'BE-111' | 'BE-112' | 'BE-113' | 'BE-114' | 'BE-115' | 'BE-116' | 'BE-117'
  | 'BE-120' | 'BE-121' | 'BE-122' | 'BE-123' | 'BE-124' | 'BE-125' | 'BE-126' | 'BE-127' | 'BE-128' | 'BE-129' | 'BE-130' | 'BE-131' | 'BE-132' | 'BE-133' | 'BE-134' | 'BE-135' | 'BE-136' | 'BE-137' | 'BE-138'
  | 'BE-140' | 'BE-141' | 'BE-142' | 'BE-143' | 'BE-144'
  | 'BE-150' | 'BE-151' | 'BE-152' | 'BE-153' | 'BE-154' | 'BE-155' | 'BE-156'
  | 'BE-160' | 'BE-161' | 'BE-162' | 'BE-163' | 'BE-164' | 'BE-165' | 'BE-166' | 'BE-167' | 'BE-168' | 'BE-169' | 'BE-170' | 'BE-171' | 'BE-172' | 'BE-173' | 'BE-174' | 'BE-175' | 'BE-176'
  | 'BE-180';

export type BackendErrorCode =
  | 'backend_not_connected'
  | 'unauthorized'
  | 'validation_error'
  | 'request_failed';

export type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; expectation: ExpectationId; code: BackendErrorCode; message: string };

export interface ExpectationSpec {
  id: ExpectationId;
  kind: 'auth' | 'read' | 'mutation';
  operation: string;
  checklist: string;
  summary: string;
}

export const EXPECTATIONS: Record<ExpectationId, ExpectationSpec> = {
  'BE-001': { id: 'BE-001', kind: 'auth', operation: 'auth.signIn', checklist: 'R90', summary: 'Password sign-in for invited admin accounts; no registration path.' },
  'BE-002': { id: 'BE-002', kind: 'auth', operation: 'auth.signOut', checklist: 'R90', summary: 'End the admin session.' },
  'BE-003': { id: 'BE-003', kind: 'auth', operation: 'auth.getSession', checklist: 'R80–R89', summary: 'Current admin identity and effective role scope.' },
  'BE-004': { id: 'BE-004', kind: 'auth', operation: 'roles.list', checklist: 'R77, R80–R89', summary: 'Admin role catalogue and per-section permissions.' },
  'BE-010': { id: 'BE-010', kind: 'read', operation: 'dashboard.snapshot', checklist: 'R01–R05', summary: 'Sales, revenue, customer/vendor counts and order-health totals.' },
  'BE-011': { id: 'BE-011', kind: 'read', operation: 'platform.activity', checklist: 'R06', summary: 'Operator and system activity feed.' },
  'BE-020': { id: 'BE-020', kind: 'read', operation: 'products.list', checklist: 'R07–R14', summary: 'Admin product catalogue with status, stock and feature flags.' },
  'BE-021': { id: 'BE-021', kind: 'read', operation: 'products.get', checklist: 'R07–R14', summary: 'Single product record for edit/detail views.' },
  'BE-022': { id: 'BE-022', kind: 'mutation', operation: 'products.create', checklist: 'R07', summary: 'Admin-created product.' },
  'BE-023': { id: 'BE-023', kind: 'mutation', operation: 'products.update', checklist: 'R08', summary: 'Edit name, description, price and stock.' },
  'BE-024': { id: 'BE-024', kind: 'mutation', operation: 'products.setImages', checklist: 'R09', summary: 'Upload/remove product images.' },
  'BE-025': { id: 'BE-025', kind: 'mutation', operation: 'products.approve', checklist: 'R11', summary: 'Approve a vendor product submission.' },
  'BE-026': { id: 'BE-026', kind: 'mutation', operation: 'products.reject', checklist: 'R11', summary: 'Reject a submission with a vendor-facing reason.' },
  'BE-027': { id: 'BE-027', kind: 'mutation', operation: 'products.remove', checklist: 'R12', summary: 'Remove prohibited or misleading product from sale.' },
  'BE-028': { id: 'BE-028', kind: 'mutation', operation: 'products.restore', checklist: 'R12', summary: 'Restore a removed product.' },
  'BE-029': { id: 'BE-029', kind: 'mutation', operation: 'products.setFeatured', checklist: 'R14', summary: 'Feature/unfeature product on homepage.' },
  'BE-030': { id: 'BE-030', kind: 'read', operation: 'products.stock', checklist: 'R13', summary: 'Stock and availability states (low/out of stock).' },
  'BE-031': { id: 'BE-031', kind: 'read', operation: 'categories.list', checklist: 'R10', summary: 'Category and subcategory tree.' },
  'BE-032': { id: 'BE-032', kind: 'mutation', operation: 'categories.create', checklist: 'R10', summary: 'Create category or subcategory.' },
  'BE-033': { id: 'BE-033', kind: 'mutation', operation: 'categories.setVisibility', checklist: 'R10', summary: 'Show/hide a category.' },
  'BE-040': { id: 'BE-040', kind: 'read', operation: 'vendors.list', checklist: 'R15–R21', summary: 'Vendor directory with status, KYC and commission.' },
  'BE-041': { id: 'BE-041', kind: 'read', operation: 'vendors.get', checklist: 'R18', summary: 'Single vendor record.' },
  'BE-042': { id: 'BE-042', kind: 'mutation', operation: 'vendors.register', checklist: 'R15', summary: 'Admin-assisted vendor registration.' },
  'BE-043': { id: 'BE-043', kind: 'mutation', operation: 'vendors.update', checklist: 'R18', summary: 'Edit vendor information.' },
  'BE-044': { id: 'BE-044', kind: 'mutation', operation: 'vendors.setCommission', checklist: 'R21', summary: 'Set vendor commission/platform charge.' },
  'BE-045': { id: 'BE-045', kind: 'mutation', operation: 'vendors.suspend', checklist: 'R17', summary: 'Suspend vendor account.' },
  'BE-046': { id: 'BE-046', kind: 'mutation', operation: 'vendors.reactivate', checklist: 'R17', summary: 'Reactivate vendor account.' },
  'BE-047': { id: 'BE-047', kind: 'read', operation: 'vendors.verificationQueue', checklist: 'R16', summary: 'Seller verification queue with documents.' },
  'BE-048': { id: 'BE-048', kind: 'mutation', operation: 'vendors.decideDocument', checklist: 'R16', summary: 'Verify or reject a seller document.' },
  'BE-049': { id: 'BE-049', kind: 'mutation', operation: 'vendors.approve', checklist: 'R15, R16', summary: 'Approve seller and activate access.' },
  'BE-050': { id: 'BE-050', kind: 'mutation', operation: 'vendors.reject', checklist: 'R15', summary: 'Reject seller application.' },
  'BE-051': { id: 'BE-051', kind: 'read', operation: 'vendors.products', checklist: 'R20', summary: 'Products uploaded by a vendor.' },
  'BE-052': { id: 'BE-052', kind: 'read', operation: 'vendors.complaints', checklist: 'R22', summary: 'Complaints raised against vendors.' },
  'BE-053': { id: 'BE-053', kind: 'mutation', operation: 'vendors.complaints.update', checklist: 'R22', summary: 'Investigate or resolve a vendor complaint.' },
  'BE-060': { id: 'BE-060', kind: 'read', operation: 'customers.list', checklist: 'R23', summary: 'Registered customer directory.' },
  'BE-061': { id: 'BE-061', kind: 'read', operation: 'customers.get', checklist: 'R24, R27', summary: 'Customer profile with activity and purchase history.' },
  'BE-062': { id: 'BE-062', kind: 'read', operation: 'customers.activity', checklist: 'R27', summary: 'Customer activity feed across accounts.' },
  'BE-063': { id: 'BE-063', kind: 'mutation', operation: 'customers.suspend', checklist: 'R25', summary: 'Suspend customer account.' },
  'BE-064': { id: 'BE-064', kind: 'mutation', operation: 'customers.reactivate', checklist: 'R25', summary: 'Reactivate customer account.' },
  'BE-065': { id: 'BE-065', kind: 'read', operation: 'support.list', checklist: 'R26, R28', summary: 'Customer support ticket queue.' },
  'BE-066': { id: 'BE-066', kind: 'mutation', operation: 'support.create', checklist: 'R26', summary: 'Open support ticket on customer behalf.' },
  'BE-067': { id: 'BE-067', kind: 'mutation', operation: 'support.respond', checklist: 'R28', summary: 'Respond to customer complaint.' },
  'BE-068': { id: 'BE-068', kind: 'mutation', operation: 'support.setStatus', checklist: 'R28', summary: 'Move support ticket through statuses.' },
  'BE-070': { id: 'BE-070', kind: 'read', operation: 'orders.list', checklist: 'R30, R31, R34', summary: 'All orders with fulfilment and payment state.' },
  'BE-071': { id: 'BE-071', kind: 'read', operation: 'orders.get', checklist: 'R30', summary: 'Single order detail with fulfilment path.' },
  'BE-072': { id: 'BE-072', kind: 'mutation', operation: 'orders.confirm', checklist: 'R32', summary: 'Confirm and process a pending order.' },
  'BE-073': { id: 'BE-073', kind: 'mutation', operation: 'orders.updateStatus', checklist: 'R33', summary: 'Validated fulfilment status transitions.' },
  'BE-074': { id: 'BE-074', kind: 'mutation', operation: 'orders.cancel', checklist: 'R35', summary: 'Cancel order with reason.' },
  'BE-075': { id: 'BE-075', kind: 'read', operation: 'returns.list', checklist: 'R36', summary: 'Return requests and their states.' },
  'BE-076': { id: 'BE-076', kind: 'mutation', operation: 'returns.approve', checklist: 'R36', summary: 'Approve return and queue refund.' },
  'BE-077': { id: 'BE-077', kind: 'mutation', operation: 'returns.reject', checklist: 'R36', summary: 'Reject return with reason.' },
  'BE-078': { id: 'BE-078', kind: 'read', operation: 'disputes.list', checklist: 'R37, R64', summary: 'Buyer↔seller disputes.' },
  'BE-079': { id: 'BE-079', kind: 'mutation', operation: 'disputes.resolve', checklist: 'R37, R64', summary: 'Resolve dispute with written outcome.' },
  'BE-080': { id: 'BE-080', kind: 'read', operation: 'finance.payments', checklist: 'R38', summary: 'Incoming payments.' },
  'BE-081': { id: 'BE-081', kind: 'read', operation: 'finance.transactions', checklist: 'R39, R45', summary: 'Successful/failed/pending transaction history.' },
  'BE-082': { id: 'BE-082', kind: 'read', operation: 'finance.settlements', checklist: 'R40', summary: 'Vendor settlements with commission breakdown.' },
  'BE-083': { id: 'BE-083', kind: 'mutation', operation: 'finance.markSettled', checklist: 'R40', summary: 'Mark vendor settlement settled.' },
  'BE-084': { id: 'BE-084', kind: 'mutation', operation: 'finance.calculateCommission', checklist: 'R41', summary: 'Calculate platform commission and vendor net.' },
  'BE-085': { id: 'BE-085', kind: 'read', operation: 'finance.withdrawals', checklist: 'R42', summary: 'Vendor withdrawal requests.' },
  'BE-086': { id: 'BE-086', kind: 'mutation', operation: 'finance.forwardWithdrawal', checklist: 'R42, R88', summary: 'Operations forwards Chinese withdrawal to Chinese Team Manager.' },
  'BE-087': { id: 'BE-087', kind: 'mutation', operation: 'finance.decideWithdrawal', checklist: 'R42', summary: 'Finance decision on non-Chinese withdrawal.' },
  'BE-088': { id: 'BE-088', kind: 'mutation', operation: 'finance.markWithdrawalPaid', checklist: 'R42', summary: 'Record withdrawal payout.' },
  'BE-089': { id: 'BE-089', kind: 'read', operation: 'finance.refunds', checklist: 'R43', summary: 'Approved refunds queue.' },
  'BE-090': { id: 'BE-090', kind: 'mutation', operation: 'finance.processRefund', checklist: 'R43', summary: 'Execute approved refund exactly once.' },
  'BE-091': { id: 'BE-091', kind: 'read', operation: 'finance.reports', checklist: 'R44', summary: 'Financial period reports and export log.' },
  'BE-100': { id: 'BE-100', kind: 'read', operation: 'logistics.deliveries', checklist: 'R46, R47, R52', summary: 'Delivery list with courier and status.' },
  'BE-101': { id: 'BE-101', kind: 'read', operation: 'logistics.getDelivery', checklist: 'R48', summary: 'Single shipment tracking record.' },
  'BE-102': { id: 'BE-102', kind: 'mutation', operation: 'logistics.assignCourier', checklist: 'R46', summary: 'Assign courier/logistics company to shipment.' },
  'BE-103': { id: 'BE-103', kind: 'mutation', operation: 'logistics.updateStatus', checklist: 'R48, R52', summary: 'Delivery status transitions incl. confirm delivered.' },
  'BE-104': { id: 'BE-104', kind: 'mutation', operation: 'logistics.retryDelivery', checklist: 'R50', summary: 'Retry failed delivery.' },
  'BE-105': { id: 'BE-105', kind: 'read', operation: 'logistics.deliveryCharges', checklist: 'R49', summary: 'Delivery charge configuration.' },
  'BE-106': { id: 'BE-106', kind: 'mutation', operation: 'logistics.updateDeliveryCharges', checklist: 'R49', summary: 'Update delivery charges and SendMe settings.' },
  'BE-107': { id: 'BE-107', kind: 'read', operation: 'logistics.deliveryComplaints', checklist: 'R51', summary: 'Delivery complaint queue.' },
  'BE-108': { id: 'BE-108', kind: 'mutation', operation: 'logistics.resolveDeliveryComplaint', checklist: 'R51', summary: 'Resolve delivery complaint.' },
  'BE-110': { id: 'BE-110', kind: 'read', operation: 'chinese.approvalQueue', checklist: 'R15, R88', summary: 'Chinese seller approval queue with documents.' },
  'BE-111': { id: 'BE-111', kind: 'mutation', operation: 'chinese.approveSeller', checklist: 'R15, R88', summary: 'Chinese Team Manager approves seller.' },
  'BE-112': { id: 'BE-112', kind: 'mutation', operation: 'chinese.rejectSeller', checklist: 'R15, R88', summary: 'Chinese Team Manager rejects seller.' },
  'BE-113': { id: 'BE-113', kind: 'read', operation: 'chinese.sellers', checklist: 'R18, R20', summary: 'Chinese seller directory.' },
  'BE-114': { id: 'BE-114', kind: 'mutation', operation: 'chinese.updateSeller', checklist: 'R18', summary: 'Edit Chinese seller record.' },
  'BE-115': { id: 'BE-115', kind: 'mutation', operation: 'chinese.setSellerStatus', checklist: 'R17, R88', summary: 'Suspend/reactivate Chinese seller.' },
  'BE-116': { id: 'BE-116', kind: 'read', operation: 'chinese.withdrawals', checklist: 'R42, R88', summary: 'Forwarded Chinese withdrawal queue.' },
  'BE-117': { id: 'BE-117', kind: 'mutation', operation: 'chinese.decideWithdrawal', checklist: 'R42, R88', summary: 'Chinese Team Manager approves/rejects forwarded withdrawal.' },
  'BE-120': { id: 'BE-120', kind: 'read', operation: 'promotions.coupons', checklist: 'R53', summary: 'Coupon catalogue.' },
  'BE-121': { id: 'BE-121', kind: 'mutation', operation: 'promotions.createCoupon', checklist: 'R53', summary: 'Create discount code/coupon.' },
  'BE-122': { id: 'BE-122', kind: 'mutation', operation: 'promotions.setCouponStatus', checklist: 'R53', summary: 'Activate/pause coupon.' },
  'BE-123': { id: 'BE-123', kind: 'read', operation: 'promotions.campaigns', checklist: 'R54', summary: 'Promotional campaigns.' },
  'BE-124': { id: 'BE-124', kind: 'mutation', operation: 'promotions.createCampaign', checklist: 'R54', summary: 'Set up promotional campaign.' },
  'BE-125': { id: 'BE-125', kind: 'mutation', operation: 'promotions.decideCampaign', checklist: 'R54', summary: 'Approve/reject campaign.' },
  'BE-126': { id: 'BE-126', kind: 'read', operation: 'promotions.banners', checklist: 'R57', summary: 'Homepage banners.' },
  'BE-127': { id: 'BE-127', kind: 'mutation', operation: 'promotions.createBanner', checklist: 'R57', summary: 'Add homepage banner.' },
  'BE-128': { id: 'BE-128', kind: 'mutation', operation: 'promotions.setBannerActive', checklist: 'R57', summary: 'Activate/pause banner.' },
  'BE-129': { id: 'BE-129', kind: 'read', operation: 'promotions.features', checklist: 'R14, R55', summary: 'Featured products and vendors.' },
  'BE-130': { id: 'BE-130', kind: 'mutation', operation: 'promotions.setFeaturedProduct', checklist: 'R14, R55', summary: 'Feature/unfeature product.' },
  'BE-131': { id: 'BE-131', kind: 'mutation', operation: 'promotions.setFeaturedVendor', checklist: 'R55', summary: 'Feature/unfeature vendor.' },
  'BE-132': { id: 'BE-132', kind: 'read', operation: 'promotions.flashSales', checklist: 'R56', summary: 'Flash sale schedule.' },
  'BE-133': { id: 'BE-133', kind: 'mutation', operation: 'promotions.createFlashSale', checklist: 'R56', summary: 'Create flash sale window.' },
  'BE-134': { id: 'BE-134', kind: 'read', operation: 'promotions.notifications', checklist: 'R58', summary: 'Promotional notification history.' },
  'BE-135': { id: 'BE-135', kind: 'mutation', operation: 'promotions.sendNotification', checklist: 'R58', summary: 'Send promotional notification to audience.' },
  'BE-136': { id: 'BE-136', kind: 'read', operation: 'promotions.referrals', checklist: 'R59', summary: 'Referral activity and rewards.' },
  'BE-137': { id: 'BE-137', kind: 'mutation', operation: 'promotions.markReferralRewarded', checklist: 'R59', summary: 'Mark referral reward paid.' },
  'BE-138': { id: 'BE-138', kind: 'mutation', operation: 'promotions.updateReferralConfig', checklist: 'R59', summary: 'Update referral reward configuration.' },
  'BE-140': { id: 'BE-140', kind: 'read', operation: 'trust.reviews', checklist: 'R29, R60', summary: 'Customer reviews and moderation state.' },
  'BE-141': { id: 'BE-141', kind: 'mutation', operation: 'trust.setReviewVisibility', checklist: 'R29, R61', summary: 'Hide/restore abusive or fake review.' },
  'BE-142': { id: 'BE-142', kind: 'read', operation: 'trust.reportedVendors', checklist: 'R63', summary: 'Reported vendor investigations.' },
  'BE-143': { id: 'BE-143', kind: 'mutation', operation: 'trust.resolveReport', checklist: 'R63', summary: 'Record findings and resolve report.' },
  'BE-144': { id: 'BE-144', kind: 'read', operation: 'trust.satisfaction', checklist: 'R65', summary: 'Satisfaction metrics and rating distribution.' },
  'BE-150': { id: 'BE-150', kind: 'read', operation: 'reports.sales', checklist: 'R66', summary: 'Sales report for selected period.' },
  'BE-151': { id: 'BE-151', kind: 'read', operation: 'reports.bestSellers', checklist: 'R67', summary: 'Best-selling products report.' },
  'BE-152': { id: 'BE-152', kind: 'read', operation: 'reports.topVendors', checklist: 'R68', summary: 'Top-performing vendors report.' },
  'BE-153': { id: 'BE-153', kind: 'read', operation: 'reports.customerGrowth', checklist: 'R69', summary: 'Customer growth report.' },
  'BE-154': { id: 'BE-154', kind: 'read', operation: 'reports.abandonedCarts', checklist: 'R70', summary: 'Abandoned cart report.' },
  'BE-155': { id: 'BE-155', kind: 'read', operation: 'reports.revenueCommissions', checklist: 'R71', summary: 'Revenue and commission analysis.' },
  'BE-156': { id: 'BE-156', kind: 'mutation', operation: 'reports.export', checklist: 'R72', summary: 'Export report rows as CSV/Excel.' },
  'BE-160': { id: 'BE-160', kind: 'read', operation: 'settings.homepageSections', checklist: 'R73', summary: 'Homepage section order/visibility.' },
  'BE-161': { id: 'BE-161', kind: 'mutation', operation: 'settings.reorderHomepage', checklist: 'R73', summary: 'Reorder homepage section.' },
  'BE-162': { id: 'BE-162', kind: 'mutation', operation: 'settings.setHomepageVisible', checklist: 'R73', summary: 'Show/hide homepage section.' },
  'BE-163': { id: 'BE-163', kind: 'read', operation: 'settings.siteInfo', checklist: 'R74', summary: 'Website information.' },
  'BE-164': { id: 'BE-164', kind: 'mutation', operation: 'settings.updateSiteInfo', checklist: 'R74', summary: 'Update site information.' },
  'BE-165': { id: 'BE-165', kind: 'read', operation: 'settings.faqs', checklist: 'R75', summary: 'FAQ and support details.' },
  'BE-166': { id: 'BE-166', kind: 'mutation', operation: 'settings.createFaq', checklist: 'R75', summary: 'Add FAQ entry.' },
  'BE-167': { id: 'BE-167', kind: 'mutation', operation: 'settings.deleteFaq', checklist: 'R75', summary: 'Delete FAQ entry.' },
  'BE-168': { id: 'BE-168', kind: 'read', operation: 'settings.policies', checklist: 'R76', summary: 'Policies and terms content.' },
  'BE-169': { id: 'BE-169', kind: 'mutation', operation: 'settings.updatePolicies', checklist: 'R76', summary: 'Update policies and terms.' },
  'BE-170': { id: 'BE-170', kind: 'read', operation: 'settings.adminAccounts', checklist: 'R79', summary: 'Admin accounts and role assignments.' },
  'BE-171': { id: 'BE-171', kind: 'mutation', operation: 'settings.createAdmin', checklist: 'R79', summary: 'Create admin account.' },
  'BE-172': { id: 'BE-172', kind: 'mutation', operation: 'settings.updateAdminRole', checklist: 'R77, R79', summary: 'Change admin role/scope.' },
  'BE-173': { id: 'BE-173', kind: 'mutation', operation: 'settings.setAdminStatus', checklist: 'R79', summary: 'Enable/disable admin account.' },
  'BE-174': { id: 'BE-174', kind: 'read', operation: 'settings.permissionMatrix', checklist: 'R77, R80–R89', summary: 'Effective role→section permission matrix.' },
  'BE-175': { id: 'BE-175', kind: 'read', operation: 'settings.paymentSettings', checklist: 'R78', summary: 'Payment and delivery configuration.' },
  'BE-176': { id: 'BE-176', kind: 'mutation', operation: 'settings.updatePaymentSettings', checklist: 'R78', summary: 'Update payment and delivery settings.' },
  'BE-180': { id: 'BE-180', kind: 'read', operation: 'backend.snapshot', checklist: 'R01–R79', summary: 'Consistent startup snapshot feeding every dashboard page.' },
};

export interface ProductInput {
  title: string;
  description: string;
  vendorId: string;
  category: string;
  subcategory: string;
  price: number;
  stock: number;
  images: string[];
}
export interface VendorInput {
  name: string;
  owner: string;
  email: string;
  phone: string;
  category: string;
  state: string;
  commissionPct: number;
  isChinese: boolean;
}
export interface SupportTicketInput {
  customer: string;
  email: string;
  reason: string;
  detail: string;
}
export interface CouponInput {
  code: string;
  type: 'Percent' | 'Fixed';
  value: number;
  minPurchase: number;
  limit: number;
  expires: string;
}
export interface CampaignInput {
  name: string;
  seller: string;
  format: string;
  budget: number;
  dates: string;
}
export interface BannerInput {
  title: string;
  subtitle: string;
  slot: string;
  dates: string;
}
export interface FlashSaleInput {
  title: string;
  products: number;
  discount: number;
  window: string;
}
export interface NotificationInput {
  title: string;
  audience: string;
  channel: string;
  message: string;
}
export interface ReferralConfigInput {
  buyerReward: number;
  vendorReward: number;
  minOrder: number;
}
export interface DeliveryAssignmentInput {
  courier: string;
  courierPhone: string;
  plate: string;
  fee: number;
  eta: string;
}
export interface DeliveryChargesInput {
  deliveryFee: number;
  sendmeEnabled: boolean;
}
export interface SiteInfoInput {
  siteName: string;
  supportEmail: string;
  supportPhone: string;
}
export interface FaqInput {
  question: string;
  answer: string;
  category: string;
}
export interface PoliciesInput {
  terms: string;
  privacy: string;
}
export interface AdminInput {
  name: string;
  email: string;
  role: AdminAccount['role'];
}
export interface PaymentSettingsInput {
  deliveryFee: number;
  minWithdrawal: number;
  escrowWindowHours: number;
  sendmeEnabled: boolean;
}
export interface DashboardSnapshot {
  totalSales: number | null;
  platformRevenue: number | null;
  customerCount: number | null;
  vendorCount: number | null;
  ordersByStatus: Record<OrderStatus, number> | null;
  transactions: { period: string; orders: number; volume: number; success: number; failed: number }[] | null;
}
export interface ActivityEntry {
  id: string;
  text: string;
  at: string;
}

export interface BackendAdapter {
  auth: {
    signIn(input: { email: string; password: string }): Promise<BackendResult<{ userId: string; email: string }>>;
    signOut(): Promise<BackendResult<null>>;
    getSession(): Promise<BackendResult<{ userId: string; email: string; role: RoleKey } | null>>;
  };
  roles: {
    list(): Promise<BackendResult<{ role: RoleKey; sections: SectionKey[] }[]>>;
  };
  dashboard: {
    snapshot(): Promise<BackendResult<DashboardSnapshot>>;
    activity(): Promise<BackendResult<ActivityEntry[]>>;
  };
  products: {
    list(): Promise<BackendResult<ProductRecord[]>>;
    get(id: string): Promise<BackendResult<ProductRecord>>;
    create(input: ProductInput): Promise<BackendResult<ProductRecord>>;
    update(id: string, patch: Partial<ProductInput>): Promise<BackendResult<ProductRecord>>;
    setImages(id: string, images: string[]): Promise<BackendResult<ProductRecord>>;
    approve(id: string, note?: string): Promise<BackendResult<ProductRecord>>;
    reject(id: string, reason: string): Promise<BackendResult<ProductRecord>>;
    remove(id: string, reason: string): Promise<BackendResult<ProductRecord>>;
    restore(id: string): Promise<BackendResult<ProductRecord>>;
    setFeatured(id: string, featured: boolean): Promise<BackendResult<ProductRecord>>;
    stock(): Promise<BackendResult<{ id: string; title: string; stock: number; status: ProductStatus }[]>>;
  };
  categories: {
    list(): Promise<BackendResult<CategoryRecord[]>>;
    create(input: { name: string; parentId: string | null }): Promise<BackendResult<CategoryRecord>>;
    setVisibility(id: string, active: boolean): Promise<BackendResult<CategoryRecord>>;
  };
  vendors: {
    list(): Promise<BackendResult<VendorRecord[]>>;
    get(id: string): Promise<BackendResult<VendorRecord>>;
    register(input: VendorInput): Promise<BackendResult<VendorRecord>>;
    update(id: string, patch: Partial<VendorInput>): Promise<BackendResult<VendorRecord>>;
    setCommission(id: string, commissionPct: number): Promise<BackendResult<VendorRecord>>;
    suspend(id: string): Promise<BackendResult<VendorRecord>>;
    reactivate(id: string): Promise<BackendResult<VendorRecord>>;
    verificationQueue(): Promise<BackendResult<VendorRecord[]>>;
    decideDocument(id: string, docName: string, decision: 'approved' | 'rejected', note?: string): Promise<BackendResult<VendorRecord>>;
    approve(id: string, note?: string, meta?: { applicationId?: string; sourceType?: VendorRecord['sourceType'] }): Promise<BackendResult<VendorRecord>>;
    reject(id: string, reason: string, meta?: { applicationId?: string; sourceType?: VendorRecord['sourceType'] }): Promise<BackendResult<VendorRecord>>;
    products(id: string): Promise<BackendResult<ProductRecord[]>>;
    complaints(): Promise<BackendResult<VendorComplaint[]>>;
    updateComplaint(id: string, status: 'open' | 'investigating' | 'resolved', note?: string): Promise<BackendResult<null>>;
  };
  customers: {
    list(): Promise<BackendResult<CustomerRecord[]>>;
    get(id: string): Promise<BackendResult<CustomerRecord>>;
    activity(): Promise<BackendResult<{ customer: string; action: string; date: string }[]>>;
    suspend(id: string): Promise<BackendResult<CustomerRecord>>;
    reactivate(id: string): Promise<BackendResult<CustomerRecord>>;
    supportList(): Promise<BackendResult<SupportTicket[]>>;
    createSupportTicket(input: SupportTicketInput): Promise<BackendResult<SupportTicket>>;
    respondSupport(id: string, response: string): Promise<BackendResult<SupportTicket>>;
    setSupportStatus(id: string, status: SupportTicket['status']): Promise<BackendResult<SupportTicket>>;
  };
  orders: {
    list(): Promise<BackendResult<OrderRecord[]>>;
    get(id: string): Promise<BackendResult<OrderRecord>>;
    confirm(id: string): Promise<BackendResult<OrderRecord>>;
    updateStatus(id: string, status: OrderStatus): Promise<BackendResult<OrderRecord>>;
    cancel(id: string, reason: string): Promise<BackendResult<OrderRecord>>;
    returns(): Promise<BackendResult<ReturnRecord[]>>;
    decideReturn(id: string, decision: 'approved' | 'rejected'): Promise<BackendResult<ReturnRecord>>;
    disputes(): Promise<BackendResult<DisputeRecord[]>>;
    resolveDispute(id: string, resolution: string): Promise<BackendResult<DisputeRecord>>;
  };
  finance: {
    payments(): Promise<BackendResult<PaymentRecord[]>>;
    transactions(filter: 'all' | PaymentRecord['status']): Promise<BackendResult<PaymentRecord[]>>;
    settlements(): Promise<BackendResult<SettlementRecord[]>>;
    markSettled(id: string): Promise<BackendResult<SettlementRecord>>;
    calculateCommission(input: { gross: number; commissionPct: number }): Promise<BackendResult<{ commission: number; net: number }>>;
    withdrawals(): Promise<BackendResult<WithdrawalRecord[]>>;
    forwardWithdrawal(id: string, note?: string): Promise<BackendResult<WithdrawalRecord>>;
    decideWithdrawal(id: string, decision: 'approved' | 'rejected', note?: string): Promise<BackendResult<WithdrawalRecord>>;
    markWithdrawalPaid(id: string): Promise<BackendResult<WithdrawalRecord>>;
    refunds(): Promise<BackendResult<RefundRecord[]>>;
    processRefund(id: string): Promise<BackendResult<RefundRecord>>;
    reports(period: string): Promise<BackendResult<DashboardSnapshot>>;
  };
  logistics: {
    deliveries(): Promise<BackendResult<DeliveryRecord[]>>;
    getDelivery(ref: string): Promise<BackendResult<DeliveryRecord>>;
    assignCourier(ref: string, input: DeliveryAssignmentInput): Promise<BackendResult<DeliveryRecord>>;
    updateStatus(ref: string, status: DeliveryStatus): Promise<BackendResult<DeliveryRecord>>;
    retryDelivery(ref: string): Promise<BackendResult<DeliveryRecord>>;
    deliveryCharges(): Promise<BackendResult<DeliveryChargesInput>>;
    updateDeliveryCharges(input: DeliveryChargesInput): Promise<BackendResult<DeliveryChargesInput>>;
    deliveryComplaints(): Promise<BackendResult<DeliveryComplaint[]>>;
    resolveDeliveryComplaint(id: string): Promise<BackendResult<DeliveryComplaint>>;
  };
  chinese: {
    approvalQueue(): Promise<BackendResult<VendorRecord[]>>;
    approveSeller(id: string, note?: string): Promise<BackendResult<VendorRecord>>;
    rejectSeller(id: string, reason: string): Promise<BackendResult<VendorRecord>>;
    sellers(): Promise<BackendResult<VendorRecord[]>>;
    updateSeller(id: string, patch: Partial<VendorInput>): Promise<BackendResult<VendorRecord>>;
    setSellerStatus(id: string, status: VendorStatus): Promise<BackendResult<VendorRecord>>;
    withdrawals(): Promise<BackendResult<WithdrawalRecord[]>>;
    decideWithdrawal(id: string, decision: 'approved' | 'rejected', note?: string): Promise<BackendResult<WithdrawalRecord>>;
  };
  promotions: {
    coupons(): Promise<BackendResult<CouponRecord[]>>;
    createCoupon(input: CouponInput): Promise<BackendResult<CouponRecord>>;
    setCouponStatus(id: string, status: CouponRecord['status']): Promise<BackendResult<CouponRecord>>;
    campaigns(): Promise<BackendResult<CampaignRecord[]>>;
    createCampaign(input: CampaignInput): Promise<BackendResult<CampaignRecord>>;
    decideCampaign(id: string, decision: 'live' | 'rejected', reason?: string): Promise<BackendResult<CampaignRecord>>;
    banners(): Promise<BackendResult<BannerRecord[]>>;
    createBanner(input: BannerInput): Promise<BackendResult<BannerRecord>>;
    setBannerActive(id: string, active: boolean): Promise<BackendResult<BannerRecord>>;
    features(): Promise<BackendResult<{ products: ProductRecord[]; vendors: VendorRecord[] }>>;
    setFeaturedProduct(id: string, featured: boolean): Promise<BackendResult<ProductRecord>>;
    setFeaturedVendor(id: string, featured: boolean): Promise<BackendResult<VendorRecord>>;
    flashSales(): Promise<BackendResult<FlashSaleRecord[]>>;
    createFlashSale(input: FlashSaleInput): Promise<BackendResult<FlashSaleRecord>>;
    notifications(): Promise<BackendResult<NotificationRecord[]>>;
    sendNotification(input: NotificationInput): Promise<BackendResult<NotificationRecord>>;
    referrals(): Promise<BackendResult<ReferralRecord[]>>;
    markReferralRewarded(id: string): Promise<BackendResult<ReferralRecord>>;
    updateReferralConfig(input: ReferralConfigInput): Promise<BackendResult<null>>;
  };
  trust: {
    reviews(): Promise<BackendResult<ReviewRecord[]>>;
    setReviewVisibility(id: string, visible: boolean): Promise<BackendResult<ReviewRecord>>;
    reportedVendors(): Promise<BackendResult<ReportedVendor[]>>;
    resolveReport(id: string, findings: string): Promise<BackendResult<ReportedVendor>>;
    satisfaction(): Promise<BackendResult<{ averageRating: number | null; buckets: { stars: number; count: number }[]; resolvedTickets: number | null }>>;
  };
  reports: {
    sales(period: string): Promise<BackendResult<{ label: string; value: number }[]>>;
    bestSellers(period: string): Promise<BackendResult<{ productId: string; title: string; units: number; revenue: number }[]>>;
    topVendors(period: string): Promise<BackendResult<VendorRecord[]>>;
    customerGrowth(period: string): Promise<BackendResult<{ label: string; value: number }[]>>;
    abandonedCarts(period: string): Promise<BackendResult<{ id: string; customer: string; items: number; value: number; stage: string; lastActive: string }[]>>;
    revenueCommissions(period: string): Promise<BackendResult<{ label: string; value: number }[]>>;
    export(kind: string, period: string): Promise<BackendResult<{ filename: string; rows: string[][] }>>;
  };
  settings: {
    homepageSections(): Promise<BackendResult<HomepageSectionRecord[]>>;
    reorderHomepage(id: string, direction: -1 | 1): Promise<BackendResult<HomepageSectionRecord[]>>;
    setHomepageVisible(id: string, active: boolean): Promise<BackendResult<HomepageSectionRecord>>;
    siteInfo(): Promise<BackendResult<SiteInfoInput>>;
    updateSiteInfo(input: SiteInfoInput): Promise<BackendResult<SiteInfoInput>>;
    faqs(): Promise<BackendResult<FaqRecord[]>>;
    createFaq(input: FaqInput): Promise<BackendResult<FaqRecord>>;
    deleteFaq(id: string): Promise<BackendResult<null>>;
    policies(): Promise<BackendResult<PoliciesInput>>;
    updatePolicies(input: PoliciesInput): Promise<BackendResult<PoliciesInput>>;
    adminAccounts(): Promise<BackendResult<AdminAccount[]>>;
    createAdmin(input: AdminInput): Promise<BackendResult<AdminAccount>>;
    resendAdminInvite(admin: { id: string; email: string; name?: string; role?: AdminAccount['role'] }): Promise<BackendResult<AdminAccount>>;
    grantAdminRole(id: string, role: AdminAccount['role']): Promise<BackendResult<AdminAccount>>;
    updateAdminRole(id: string, role: AdminAccount['role'], previousRole?: AdminAccount['role']): Promise<BackendResult<AdminAccount>>;
    setAdminStatus(id: string, status: AdminAccount['status']): Promise<BackendResult<AdminAccount>>;
    removeAdmin(id: string): Promise<BackendResult<null>>;
    permissionMatrix(): Promise<BackendResult<{ role: RoleKey; sections: SectionKey[] }[]>>;
    paymentSettings(): Promise<BackendResult<PaymentSettingsInput>>;
    updatePaymentSettings(input: PaymentSettingsInput): Promise<BackendResult<PaymentSettingsInput>>;
  };
}
