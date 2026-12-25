# Orbid Admin Dashboard — Pure Backend Expectations (C1)

Updated: 2026-12-24
Status: C1 deliverable — the frontend contains **no dummy records and no simulated mutations**. Every list renders an honest empty/unavailable state and every action is routed through a named backend expectation below. The typed source of truth is `src/lib/backend/contracts.ts` (`BackendAdapter`, `EXPECTATIONS`); the current implementation `src/lib/backend/unavailable.ts` returns `{ ok: false, code: 'backend_not_connected', expectation }` for every method until M2+ wires the real backend.

## Contract shape

```ts
type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; expectation: ExpectationId; code: 'backend_not_connected'; message: string };
```

Rules every backend implementation must satisfy:
- **Server-side authorization** for every read and mutation (RLS/RPC in the shared Supabase project per D1/D2). UI role scoping is never a security control.
- **Honest errors**: failures return `BackendResult` with the expectation id; the UI toasts that id and never fabricates success.
- **Idempotency** for money-affecting mutations (BE-086/087/088/090/117): a repeated call must not double-pay, double-refund or double-approve.
- **Audit** every mutation with actor, expectation id, target and timestamp.
- **Login-only auth** (BE-001): invited admin accounts only; no registration endpoint may exist.
- **Role enforcement** (BE-003/BE-004): the eight roles' section scopes in `src/lib/types.ts` `ROLE_META` are the design contract; the server must enforce the same matrix and return denial (not empty data) for out-of-scope access.

## Authentication and roles

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-001 | auth.signIn | R90 | auth | Password sign-in for invited admin accounts. Inputs: email, password. No registration path. |
| BE-002 | auth.signOut | R90 | auth | End session server-side. |
| BE-003 | auth.getSession | R80–R89 | auth | Current admin identity + effective role scope; drives route guards. |
| BE-004 | roles.list | R77, R80–R89 | read | Admin role catalogue with per-section permissions (Super/Product/Vendor/Order/Finance/Support/Logistics/Chinese Team Manager; Accountant = Finance alias). |

## Dashboard and activity

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-010 | dashboard.snapshot | R01–R05 | read | Total sales, platform revenue, customer count, vendor count, order counts by status, daily/weekly/monthly transaction aggregates. Nullable fields render `—` when unavailable. |
| BE-011 | platform.activity | R06 | read | Operator/system activity feed (who did what, when). |
| BE-180 | backend.snapshot | R01–R79 | read | Consistent startup snapshot feeding every dashboard page (all module lists below in one call, or the individual reads). |

## Products and categories

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-020 | products.list | R07–R14 | read | Admin catalogue: title, description, vendor, category/subcategory, price, stock, status, featured flag, images. |
| BE-021 | products.get | R07–R14 | read | Single product for edit/detail views. |
| BE-022 | products.create | R07 | mutation | Admin-created product; validates price/stock and vendor existence. |
| BE-023 | products.update | R08 | mutation | Edit name, description, price, stock; status-transition validation. |
| BE-024 | products.setImages | R09 | mutation | Upload/remove product images (storage-backed URLs). |
| BE-025 | products.approve | R11 | mutation | Approve vendor submission → live. |
| BE-026 | products.reject | R11 | mutation | Reject with vendor-facing reason; product stays hidden. |
| BE-027 | products.remove | R12 | mutation | Remove prohibited/misleading product from sale; auditable, reversible. |
| BE-028 | products.restore | R12 | mutation | Restore a removed product. |
| BE-029 | products.setFeatured | R14 | mutation | Feature/unfeature on homepage (idempotent). |
| BE-030 | products.stock | R13 | read | Stock/availability states incl. low-stock and out-of-stock lists. |
| BE-031 | categories.list | R10 | read | Category/subcategory tree with visibility. |
| BE-032 | categories.create | R10 | mutation | Create category or subcategory (optional parent). |
| BE-033 | categories.setVisibility | R10 | mutation | Show/hide category. |

## Vendors and sellers

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-040 | vendors.list | R15–R21 | read | Directory: owner/contact, category, region, status, KYC state, commission, sales. |
| BE-041 | vendors.get | R18 | read | Single vendor record. |
| BE-042 | vendors.register | R15 | mutation | Admin-assisted registration → pending verification queue. |
| BE-043 | vendors.update | R18 | mutation | Edit vendor information (protected fields server-guarded). |
| BE-044 | vendors.setCommission | R21 | mutation | Set vendor commission/platform charge; audited, effective for new settlements. |
| BE-045 | vendors.suspend | R17 | mutation | Suspend selling access. |
| BE-046 | vendors.reactivate | R17 | mutation | Restore selling access. |
| BE-047 | vendors.verificationQueue | R16 | read | Seller applications with document states (approved/pending/missing/rejected). |
| BE-048 | vendors.decideDocument | R16 | mutation | Verify/reject one document (CAC, ID, TIN, bank, etc.). |
| BE-049 | vendors.approve | R15, R16 | mutation | Approve seller, activate access, require all required documents approved. |
| BE-050 | vendors.reject | R15 | mutation | Reject application with reason. |
| BE-051 | vendors.products | R20 | read | Products uploaded by a vendor. |
| BE-052 | vendors.complaints | R22 | read | Complaints raised against vendors. |
| BE-053 | vendors.complaints.update | R22 | mutation | Investigate/resolve complaint with note. |

## Customers and support

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-060 | customers.list | R23 | read | Customer directory (name, contact, region, orders, spend, status). |
| BE-061 | customers.get | R24, R27 | read | Profile with account info, activity and purchase history (PII access must be scoped + audited). |
| BE-062 | customers.activity | R27 | read | Activity feed across accounts. |
| BE-063 | customers.suspend | R25 | mutation | Suspend customer account; protected actions must deny afterwards. |
| BE-064 | customers.reactivate | R25 | mutation | Reactivate customer account. |
| BE-065 | support.list | R26, R28 | read | Support ticket queue (this replaces Orbid's service-role-only `orbid_support_requests` visibility gap). |
| BE-066 | support.create | R26 | mutation | Open support ticket on a customer's behalf. |
| BE-067 | support.respond | R28 | mutation | Post response to customer complaint. |
| BE-068 | support.setStatus | R28 | mutation | Move ticket open → in progress → resolved. |

## Orders, returns, disputes

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-070 | orders.list | R30, R31, R34 | read | All orders with payment + fulfilment state, filters/search. |
| BE-071 | orders.get | R30 | read | Single order detail with fulfilment path and courier data. |
| BE-072 | orders.confirm | R32 | mutation | Confirm/process a pending order (validates transition). |
| BE-073 | orders.updateStatus | R33 | mutation | Validated fulfilment transitions only (pending→processing→shipped→delivered). |
| BE-074 | orders.cancel | R35 | mutation | Cancel with reason; escrow/stock side effects per platform rules. |
| BE-075 | returns.list | R36 | read | Return requests and states. |
| BE-076 | returns.approve | R36 | mutation | Approve return and queue an approved refund (BE-089) exactly once. |
| BE-077 | returns.reject | R36 | mutation | Reject return with reason. |
| BE-078 | disputes.list | R37, R64 | read | Buyer↔seller disputes. |
| BE-079 | disputes.resolve | R37, R64 | mutation | Resolve with written outcome; parties see state. |

## Finance

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-080 | finance.payments | R38 | read | Incoming payments (order + wallet purposes). |
| BE-081 | finance.transactions | R39, R45 | read | Successful/failed/pending transaction history. |
| BE-082 | finance.settlements | R40 | read | Vendor settlements with gross/commission/net. |
| BE-083 | finance.markSettled | R40 | mutation | Mark settlement settled (idempotent). |
| BE-084 | finance.calculateCommission | R41 | mutation | Authoritative commission + vendor-net calculation from the commission catalogue. |
| BE-085 | finance.withdrawals | R42 | read | Withdrawal requests with approval path state. |
| BE-086 | finance.forwardWithdrawal | R42, R88 | mutation | Operations forwards a Chinese vendor withdrawal to the Chinese Team Manager (submitted → forwarded). |
| BE-087 | finance.decideWithdrawal | R42 | mutation | Finance decision for non-Chinese withdrawals (approve/reject + note). |
| BE-088 | finance.markWithdrawalPaid | R42 | mutation | Record payout (exactly once per withdrawal). |
| BE-089 | finance.refunds | R43 | read | Approved refunds queue. |
| BE-090 | finance.processRefund | R43 | mutation | Execute approved refund exactly once; ledger balanced. |
| BE-091 | finance.reports | R44 | read | Period financial report figures. |

## Delivery and logistics

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-100 | logistics.deliveries | R46, R47, R52 | read | Deliveries with courier/phone/plate, fee, ETA, status. |
| BE-101 | logistics.getDelivery | R48 | read | Single shipment tracking record with status path. |
| BE-102 | logistics.assignCourier | R46 | mutation | Assign courier/logistics company to shipment. |
| BE-103 | logistics.updateStatus | R48, R52 | mutation | Validated delivery transitions incl. confirm delivered (idempotent). |
| BE-104 | logistics.retryDelivery | R50 | mutation | Retry failed delivery. |
| BE-105 | logistics.deliveryCharges | R49 | read | Delivery charge configuration (fee + SendMe flag). |
| BE-106 | logistics.updateDeliveryCharges | R49 | mutation | Update delivery charges/SendMe setting. |
| BE-107 | logistics.deliveryComplaints | R51 | read | Delivery complaint queue. |
| BE-108 | logistics.resolveDeliveryComplaint | R51 | mutation | Resolve delivery complaint. |

## Chinese Team Manager

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-110 | chinese.approvalQueue | R15, R88 | read | Chinese seller applications with document states. |
| BE-111 | chinese.approveSeller | R15, R88 | mutation | Chinese Team Manager approves seller; activates access. |
| BE-112 | chinese.rejectSeller | R15, R88 | mutation | Reject application with reason. |
| BE-113 | chinese.sellers | R18, R20 | read | Chinese seller directory. |
| BE-114 | chinese.updateSeller | R18 | mutation | Edit Chinese seller record. |
| BE-115 | chinese.setSellerStatus | R17, R88 | mutation | Suspend/reactivate Chinese seller. |
| BE-116 | chinese.withdrawals | R42, R88 | read | Withdrawals forwarded by operations. |
| BE-117 | chinese.decideWithdrawal | R42, R88 | mutation | Chinese Team Manager approves/rejects forwarded withdrawal (exactly once). |

## Promotions and marketing

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-120 | promotions.coupons | R53 | read | Coupon catalogue with usage/limits. |
| BE-121 | promotions.createCoupon | R53 | mutation | Create discount code (validates code, value, limit, expiry). |
| BE-122 | promotions.setCouponStatus | R53 | mutation | Activate/pause coupon. |
| BE-123 | promotions.campaigns | R54 | read | Promotional campaigns. |
| BE-124 | promotions.createCampaign | R54 | mutation | Set up campaign for review. |
| BE-125 | promotions.decideCampaign | R54 | mutation | Approve/reject campaign. |
| BE-126 | promotions.banners | R57 | read | Homepage banners. |
| BE-127 | promotions.createBanner | R57 | mutation | Add banner to homepage rotation. |
| BE-128 | promotions.setBannerActive | R57 | mutation | Activate/pause banner. |
| BE-129 | promotions.features | R14, R55 | read | Featured products and featured vendors. |
| BE-130 | promotions.setFeaturedProduct | R14, R55 | mutation | Feature/unfeature product. |
| BE-131 | promotions.setFeaturedVendor | R55 | mutation | Feature/unfeature vendor. |
| BE-132 | promotions.flashSales | R56 | read | Flash sale schedule. |
| BE-133 | promotions.createFlashSale | R56 | mutation | Create time-limited flash sale window. |
| BE-134 | promotions.notifications | R58 | read | Promotional notification history with reach. |
| BE-135 | promotions.sendNotification | R58 | mutation | Send promo notification to audience (respecting opt-outs; idempotent per campaign). |
| BE-136 | promotions.referrals | R59 | read | Referral activity + current reward configuration. |
| BE-137 | promotions.markReferralRewarded | R59 | mutation | Mark referral reward paid (exactly once). |
| BE-138 | promotions.updateReferralConfig | R59 | mutation | Update referral reward configuration. |

## Trust, reviews, complaints

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-140 | trust.reviews | R29, R60 | read | Reviews with moderation state (published/flagged/hidden). |
| BE-141 | trust.setReviewVisibility | R29, R61 | mutation | Hide/restore abusive or fake review; ratings recalculate. |
| BE-142 | trust.reportedVendors | R63 | read | Reported vendor investigations. |
| BE-143 | trust.resolveReport | R63 | mutation | Record findings and resolve report. |
| BE-144 | trust.satisfaction | R65 | read | Average rating, rating distribution, resolved-ticket counts. |

## Reports and analytics

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-150 | reports.sales | R66 | read | Sales series/summary for the selected period. |
| BE-151 | reports.bestSellers | R67 | read | Products ranked by units sold. |
| BE-152 | reports.topVendors | R68 | read | Vendors ranked by sales. |
| BE-153 | reports.customerGrowth | R69 | read | Customer growth series. |
| BE-154 | reports.abandonedCarts | R70 | read | Abandoned carts per agreed definition. |
| BE-155 | reports.revenueCommissions | R71 | read | Revenue mix and commission analysis. |
| BE-156 | reports.export | R72 | mutation | Export report rows (CSV/Excel) generated server-side; export logged. |

## Website and platform settings

| ID | Operation | Checklist | Kind | Expectation |
|---|---|---|---|---|
| BE-160 | settings.homepageSections | R73 | read | Homepage section order/visibility. |
| BE-161 | settings.reorderHomepage | R73 | mutation | Reorder homepage section. |
| BE-162 | settings.setHomepageVisible | R73 | mutation | Show/hide homepage section. |
| BE-163 | settings.siteInfo | R74 | read | Website information. |
| BE-164 | settings.updateSiteInfo | R74 | mutation | Update site information. |
| BE-165 | settings.faqs | R75 | read | FAQ and support details. |
| BE-166 | settings.createFaq | R75 | mutation | Add FAQ entry. |
| BE-167 | settings.deleteFaq | R75 | mutation | Delete FAQ entry. |
| BE-168 | settings.policies | R76 | read | Policies and terms content. |
| BE-169 | settings.updatePolicies | R76 | mutation | Update policies and terms. |
| BE-170 | settings.adminAccounts | R79 | read | Admin accounts with role and status. |
| BE-171 | settings.createAdmin | R79 | mutation | Create admin account (invitation-only). |
| BE-172 | settings.updateAdminRole | R77, R79 | mutation | Change admin role/scope. |
| BE-173 | settings.setAdminStatus | R79 | mutation | Enable/disable admin account. |
| BE-174 | settings.permissionMatrix | R77, R80–R89 | read | Effective role→section permission matrix. |
| BE-175 | settings.paymentSettings | R78 | read | Payment and delivery configuration. |
| BE-176 | settings.updatePaymentSettings | R78 | mutation | Update payment/delivery settings (validated ranges). |

## Frontend behaviour while the backend is unwired

- Every list shows an `EmptyState` naming its BE id instead of fake rows.
- Every action button routes through `attempt(label, BE-id, adapter call)`; the toast reports `not connected — BE-id (see docs/BACKEND_EXPECTATIONS.md)` and nothing pretends to succeed.
- Metrics render `—` (unknown), never fabricated numbers.
- The preview session and role selector are navigation/permission preview aids for the unwired state; real identity/authorization arrive with BE-001/BE-003/BE-004 in M2 and the selector must be removed then.

## M2 implementation status addendum (2026-12-25)

- **BE-001/BE-002/BE-003:** Supabase auth client + `signInWithPassword`/`signOut`/`get_my_admin_roles` session restore implemented in `src/lib/auth.ts` and `src/lib/supabase.ts`; live verification BLOCKED until dashboard env (`VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`) and an authorized target exist.
- **BE-004 / BE-174:** role catalogue and permission matrix are the typed `ROLE_META` contract; server per-section RLS enforcement and matrix seeding remain M3/live-migration work.
- **BE-170 / BE-172:** `admin_list_role_assignments` and `admin_set_role` (grant/revoke) implemented in `supabase/migrations/202612250001_admin_roles.sql`, super-admin guarded and audited.
- **BE-171 (admin user invite/create) and BE-173 (disable/enable auth account):** intentionally NOT exposed to authenticated SQL; deferred to the service-role / Edge Function admin-provisioning pass (auth.admin invite / ban). Role revocation via BE-172 is the M2 client-facing access removal. This deferral is deliberate and documented, not implemented.
- **BE-180 / C1-F03:** aggregate startup snapshot mapping into the store remains M3 data wiring; the preview session/role selector is removed from live mode and fully removed once BE-003 is live-verified.
- **Orbid reference baseline:** the read-only Orbid checkout advanced to `052d736` with an uncommitted parallel Orbid product/C0 workstream (ProductCard/slug/Split-Share storefront, Orbid AGENTS/PROGRESS/C0 docs). Dashboard M2 did not modify Orbid auth, migrations, `.env`, or `is_orbid_admin()`; the parallel worktree is left untouched.

## M3 blocked read domains — required Orbid backend admin endpoints (2026-12-25 cloud probe)

Live test-admin probes against Orbid cloud `ldhhvbufltmstqxcsxpd` established that the dashboard cannot read these queues with the current Orbid backend. These are **Orbid shared-backend additions** (definer RPCs / admin views + grants), not dashboard frontend work; the dashboard keeps honest empty/BE states until they exist. Writes/decisions already have deployed RPCs (`decide_orbid_*`, `resolve_*`, `admin_set_role`, etc.) but their corresponding admin list reads do not.

| Dashboard domain | BE ids | Live result | Required Orbid backend read contract |
|---|---|---|---|
| Customers / profiles / KYC identity | BE-060, BE-061, BE-024, BE-041 | `orbid_profiles` direct SELECT → `403 permission denied for table`; `get_own_orbid_profile_private` is self-only; KYC/capability doc rows are reachable but lack owner name/email/phone | `SECURITY DEFINER` admin read RPCs guarded by `is_orbid_admin()`/`is_orbid_finance_admin()`: `admin_list_customers(p_query, p_status, p_limit, p_offset)`, `admin_get_customer(p_id)` returning profile + wallet/order/KYC aggregates, and profile identity join for KYC/capability queues; or an admin-only view + GRANT. |
| Support tickets / complaints | BE-065, BE-067, BE-068, BE-026, BE-028, BE-062 | `orbid_support_requests` → `403`; table is `service_role` only; only `submit_orbid_support_request` (write) is public | Admin queue/response RPCs: `admin_list_support_requests(p_status, p_query, p_limit, p_offset)`, `admin_respond_support_request(p_id, p_response, p_status)` (or an admin RLS policy/view for the support role), with audit. |
| All orders / returns / disputes admin queues | BE-030, BE-031, BE-034, BE-070, BE-071, BE-075, BE-078, BE-036, BE-037, BE-064 | `orbid_orders` SELECT as `is_admin=true` user → `200 []` (participant-only RLS; admin boolean not in order policy); returns/disputes/wallet/settlements tables also `200 []`; decision RPCs exist but list reads do not | `SECURITY DEFINER` admin queue/detail RPCs: `admin_list_orders(p_filters jsonb, p_limit, p_offset)`, `admin_get_order(p_order_id)`, `admin_list_returns(...)`, `admin_list_disputes(...)`, `admin_list_wallet_transactions(...)`, `admin_list_settlements(...)`, guarded by `is_orbid_admin()` + order/finance scope; or extend Orbid RLS policies to include `is_orbid_admin()` for SELECT on these tables. |

**Reachable but currently empty (`200 []`) — no backend blocker, no live rows in this cloud:** `orbid_reviews`, `orbid_disputes`, `orbid_returns`, `orbid_coupons`, `orbid_ad_campaigns`, `orbid_notifications`, `orbid_settlements`, `orbid_wallet_transactions`, `orbid_seller_verifications`, `orbid_admin_role_assignments`. Read adapters/mappers can be added when data or confirmed RPC shapes exist; pages already render honest empty states. `orbid_withdrawals`, `orbid_payments`, `orbid_deliveries`, `orbid_promo_slides`, `orbid_kyc_documents`, `orbid_capability_applications`, `orbid_products`, `orbid_categories` are reachable with rows and are wired in the M3 read adapter.

**Deployed summary/read RPCs confirmed in cloud** (use for Reports/Analytics and dashboard KPIs; pass required `(p_from,p_to)` args — empty `{}` causes PGRST202/404): `get_platform_financial_summary`, `get_customer_summary`, `get_auction_summary`, `get_category_performance`, `get_delivery_summary`, `get_messaging_notification_summary`, `get_payment_reconciliation`, `get_return_refund_summary`, `get_sales_trend`, `get_search_discovery_summary`, `get_split_summary`, `get_seller_performance_admin(p_from,p_to)`, `get_seller_own_financial/fulfilment/product/sales`, `get_seller_entitlements`, `get_seller_reputation`, `get_orbid_report_export_log`, `get_orbid_finance_settings`, `get_orbid_commission_catalogue`, `get_own_orbid_profile_private`, `get_my_orbid_access`, `get_my_admin_roles`, `has_admin_role`, `is_orbid_admin`, `is_orbid_finance_admin(p_scope)`, `orbid_legacy_is_admin`, `orbid_verification_gaps`.
