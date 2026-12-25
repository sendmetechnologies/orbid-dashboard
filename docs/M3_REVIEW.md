# Orbid Admin Dashboard — M3 (Round 2) Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-25  
**Scope:** M3 Round 2 — Wire remaining reachable read surfaces (KPIs, Reports & Settings)

---

## 1. Summary of Implemented Changes

1. **Typed read models & snapshot extensions** (`src/lib/types.ts`, `src/lib/snapshot.ts`):
   - Added typed interfaces for `FinancialSummaryRecord`, `CustomerSummaryRecord`, `SalesTrendPoint`, `SellerPerformanceRecord`, `CategoryPerformanceRecord`, `DeliverySummaryRecord`, `ReconciliationFlagRecord`, `ReturnRefundSummaryRecord`, `SearchDiscoverySummaryRecord`, `ReportExportLogRecord`, `FinanceSettingsRecord`, `CommissionNodeRecord`, `CommissionPolicyEntry`, `CommissionCatalogueRecord`.
   - Extended `BackendSnapshot` and `emptySnapshot()` with null/empty initial values (no fabricated data).

2. **Live read adapter & per-RPC error isolation** (`src/lib/backend/read-client.ts`, `src/state/store.tsx`):
   - Added `safeRpc()` wrapper with per-RPC `try/catch` and `error` logging so one denied or empty RPC never blanks other sections.
   - Added `periodWindow(period)` (`week` = 7d, `month` = 30d, `quarter` = 90d) passing required `(p_from, p_to)` ISO timestamps (and `p_granularity` for `get_sales_trend`).
   - Added `readSummaryWindow(period)` and `readSettingsAndAccounts()` covering all 13 deployed read/summary/settings RPCs.
   - Merged `readSummaryWindow('month')` and `readSettingsAndAccounts()` into `AppProvider` in `src/state/store.tsx` on authenticated sessions; reset snapshot to `emptySnapshot()` on `signOut()`.

3. **Wired UI surfaces (preserving M1 layout/navigation & C1 honest-state rules)**:
   - **Overview & Platform Activity** (`src/pages/OverviewPage.tsx` — R01–R06, BE-010/BE-011): wired GMV, net sales, commission earned, escrow held, sales trend `BarChart`, customer counts (`totalRegisteredBuyers`, `verifiedBuyers`, `buyingBuyers`, `repeatRatePct`), vendor/seller counts, order health breakdown + `BarChart`, checkouts tracked, AOV, payouts completed, and 30-day delivery/return/search summaries on `PlatformActivityPage`.
   - **Reports & Analytics** (`src/pages/ReportsPage.tsx` — R66–R71, BE-150–BE-155): wired interactive period selector (`week` / `month` / `quarter`) calling `readSummaryWindow(period)` on live sessions; wired Sales report (`BarChart` + summary), Category/Product performance table (`get_category_performance`), Top-performing vendors (`get_seller_performance_admin`), Customer growth & retention (`get_customer_summary`), Abandoned carts (honest `EmptyState` for BE-154 + live expired/failed checkout counts), and Revenue & commissions (`get_platform_financial_summary` + `get_payment_reconciliation` flags).
   - **Vendor Directory R19** (`src/pages/VendorsPage.tsx`): enriched vendor directory rows with `storeName`, `gmv`, and `orderCount` when matched by `sellerId`, and added the 30-day `Seller sales & performance` table from `get_seller_performance_admin`.
   - **Financial Reports** (`src/pages/FinancePage.tsx` — R44, BE-091): wired `FinanceReportsPage` builder summary to `financialSummary` and `Recent export log` table to `get_orbid_report_export_log(20)`.
   - **Settings & Admin Accounts** (`src/pages/SettingsPage.tsx` — R78, R79, BE-170, BE-175): `AdminAccountsPage` renders live rows from `admin_list_role_assignments()` (already mapped to `data.admins`); `PaymentSettingsPage` renders live finance engine & tax settings from `get_orbid_finance_settings()` and top-level commission rates (`E`, `S`, `A`) from `get_orbid_commission_catalogue()`, while keeping un-backed delivery defaults on `—` and all mutations on `attempt()` -> `unavailable.ts`.
   - **Roadmap status** (`docs/ROADMAP.md`): updated top status header to reflect C0/M1/C1/M2 accepted and M3 in progress (R01–R93 numbering preserved).

---

## 2. Changed Files

- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\types.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\snapshot.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\read-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\state\store.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\OverviewPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\ReportsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\VendorsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\FinancePage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\SettingsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M3_REVIEW.md` (this report)

`C:\Users\DEVI\Desktop\Projects\orbid` was accessed read-only and not modified.

---

## 3. RPC Shapes Verified

Inspected against read-only Orbid source (`src/lib/orbid-service.ts`, `supabase/migrations/202612150003_group19_analytics.sql`, `supabase/migrations/202612170006_finance_core.sql`) and dashboard migration (`supabase/migrations/202612250001_admin_roles.sql`):

| RPC | Arguments | Verified Return Shape |
|---|---|---|
| `get_platform_financial_summary` | `(p_from, p_to)` | JSONB: `success`, `gmv`, `order_count`, `units_sold`, `refunded_value`, `refund_count`, `net_sales`, `commission_earned`, `settlement_count`, `seller_earnings_settled`, `payouts_completed`, `payout_count`, `pending_settlements`, `pending_settlements_value`, `pending_commission_estimate`, `escrow_balance`, `wallet_credits`, `wallet_debits`, `checkout_paid_count`, `checkout_failed_count`, `checkout_expired_count`, `order_status_counts` (all monetary values in Naira) |
| `get_customer_summary` | `(p_from, p_to)` | JSONB: `success`, `total_registered_buyers`, `verified_buyers`, `buying_buyers`, `new_buyers`, `returning_buyers`, `repeat_rate_pct`, `avg_orders_per_buyer`, `avg_order_value`, `active_auction_watchers` |
| `get_sales_trend` | `(p_from, p_to, p_granularity)` | Table: `bucket`, `order_count`, `gmv`, `net_sales` |
| `get_seller_performance_admin` | `(p_from, p_to)` | Table: `seller_id`, `store_name`, `verified`, `order_count`, `gmv`, `commission`, `earnings`, `refunds`, `live_products` |
| `get_category_performance` | `(p_from, p_to)` | Table: `category`, `order_count`, `units_sold`, `gmv`, `refunded` |
| `get_delivery_summary` | `(p_from, p_to)` | JSONB: `success`, `total_deliveries`, `pending_dispatch`, `dispatched`, `in_transit`, `delivered`, `failed`, `returned`, `avg_dispatch_hours`, `avg_delivery_hours`, `on_time_rate_pct` |
| `get_payment_reconciliation` | `(p_from, p_to)` | Table: `flag`, `reference`, `detail`, `severity` |
| `get_return_refund_summary` | `(p_from, p_to)` | JSONB: `success`, `total_returns`, `pending_returns`, `approved_returns`, `rejected_returns`, `completed_returns`, `refunded_value`, `refunds_completed`, `open_disputes`, `resolved_disputes`, `avg_dispute_resolution_hours` |
| `get_search_discovery_summary` | `(p_from, p_to)` | JSONB: `success`, `total_searches`, `unique_terms`, `zero_result_searches`, `zero_result_share_pct`, `top_terms`, `recently_viewed_events` |
| `get_orbid_report_export_log` | `(p_limit)` | Table: `report_name`, `period_label`, `format`, `created_at` |
| `get_orbid_finance_settings` | `()` | JSONB: `engine_version`, `finance_engine_enabled`, `allow_fixture_policies`, `publish_requires_quote`, `legacy_settlement_fallback`, `vat_bps`, `vat_inclusive_pricing`, `goods_tax_enabled`, `goods_tax_bps`, `shipping_taxable`, `affiliate_fee_bps`, `direct_affiliate_base`, `discount_funding_mode` |
| `get_orbid_commission_catalogue` | `()` | JSONB: `success`, `catalogue_version`, `nodes`, `policies`, `quarantined`, `settings` |
| `admin_list_role_assignments` | `()` | Table: `user_id`, `email`, `full_name`, `role`, `granted_by`, `created_at`, `revoked_at`, `is_legacy_admin` |

---

## 4. Exact Command Outputs

### `npm run typecheck` & `npm run build`
```text
> orbid-admin-dashboard@0.1.0 typecheck
> tsc --noEmit


> orbid-admin-dashboard@0.1.0 build
> tsc --noEmit && vite build

vite v8.4.6 building client environment for production...
transforming...
✓ 2311 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.55 kB │ gzip:   0.35 kB
dist/assets/index-CTxxLktU.css   43.31 kB │ gzip:   8.35 kB
dist/assets/index-B6Ws_lIt.js   469.86 kB │ gzip: 125.42 kB

✓ built in 385ms
```
Exit code: `0`.

### Anon-key RPC boundary check against `.env.local`
```text
get_platform_financial_summary: HTTP 401
get_customer_summary: HTTP 401
admin_list_role_assignments: HTTP 401
get_orbid_finance_settings: HTTP 200 len=978
get_orbid_commission_catalogue: HTTP 200 len=272850
Has ORBID_TEST_ADMIN_PASSWORD env: False
```

---

## 5. Skipped / Blocked Checks

- **Live authenticated browser verification:** **Pending owner credentials** (`ORBID_TEST_ADMIN_PASSWORD` is not available in this session; test-admin password was not stored in repo/env per security rules). Unauthenticated/anon boundaries were verified live against `.env.local` (admin-only summary and role-assignment RPCs return HTTP 401).
- **Blocked M3 domains (unchanged):** Customers/profiles (`orbid_profiles`), support requests (`orbid_support_requests`), and admin-wide orders/returns/disputes remain on honest empty/BE-id states awaiting Orbid backend admin read RPCs.
- **Mutations (unchanged):** All write buttons continue routing through `attempt()` -> `unavailable.ts` until M4.
