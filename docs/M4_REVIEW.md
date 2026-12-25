# Orbid Admin Dashboard — M4 (Round 1) Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-25  
**Scope:** M4 Round 1 — Wire deployed admin write workflows & authorization (plus M3-F01 and M3-F02 fixes)

---

## 1. Summary of Implemented Changes

1. **Structured error codes on `BackendResult`** (`src/lib/backend/contracts.ts`):
   - Added `BackendErrorCode = 'backend_not_connected' | 'unauthorized' | 'validation_error' | 'request_failed'` so live write failures report server authorization/validation errors distinctly from unwired `backend_not_connected` expectations.

2. **Live write adapter (`src/lib/backend/write-client.ts`, `src/lib/backend/index.ts`)**:
   - Implemented `createLiveBackend(onRefresh)` spreading `unavailableBackend` so all unwired BE-ids continue returning `{ ok: false, code: 'backend_not_connected', expectation }`.
   - Wired only methods backed by verified deployed RPCs/RLS:
     - `settings.updateAdminRole` (`BE-172`) -> `admin_set_role({ p_target_user, p_role, p_grant: true })` (maps `accountant` alias to `finance_admin`).
     - `categories.create` (`BE-032`) -> `orbid_categories` insert (`{ name, slug, parent_id, is_active: true }`, RLS `Admins can manage categories`).
     - `categories.setVisibility` (`BE-033`) -> `orbid_categories` update (`{ is_active }`) by `id`.
     - `products.setFeatured` (`BE-029`) & `promotions.setFeaturedProduct` (`BE-130`) -> `set_orbid_featured_product({ p_product_id, p_display_order: 0 })` / `remove_orbid_featured_product({ p_product_id })`.
     - `vendors.decideDocument` (`BE-048`) -> looks up latest `orbid_kyc_documents` row for `(user_id, doc_type)` and calls `decide_orbid_kyc_document({ p_document_id, p_decision: 'verified' | 'rejected', p_notes: null })`.
     - `vendors.approve` (`BE-049`) & `vendors.reject` (`BE-050`) -> looks up latest `orbid_capability_applications` row for `user_id` and calls `decide_orbid_capability_application`, falling back to `decide_seller_verification` if no capability application exists.
     - `finance.decideWithdrawal` (`BE-087`) -> calls `decide_orbid_withdrawal({ p_withdrawal_id, p_decision: 'processing' | 'rejected', p_provider_reference: null, p_notes })`.
   - Left `BE-086` (`finance.forwardWithdrawal`) and `BE-117` (`chinese.decideWithdrawal`) on `unavailableBackend` (`backend_not_connected`) because no separate forward or Chinese-manager withdrawal RPC is deployed in Orbid.
   - Checked both Supabase `error` and JSONB `{ success: false, error }` responses, classifying denials/validation failures via `classifyError()`.

3. **Store session-mode switching & slice refresh** (`src/state/store.tsx`):
   - `AppProvider` uses `createLiveBackend(refreshSlice)` when `liveAuth` is true and `unavailableBackend` in preview/unconfigured sessions.
   - On `{ ok: true }`, `refreshSlice` reloads the affected live read slice (`catalog`, `lists`, or `settings`) from Supabase without fabricating local state.
   - Updated `attempt()` to toast `danger` with `(expectation): message` on live server errors, and `warning` on `backend_not_connected`.

4. **M3 Review Observations Resolved**:
   - **M3-F01** (`src/pages/OverviewPage.tsx`): Vendor total/status counts now use a single consistent source dataset (`data.vendors` KYC queue when present; otherwise `sellerPerformance` 30d verified/unverified counts with `—` for suspended) instead of mixing both sources.
   - **M3-F02** (`src/lib/types.ts`, `src/lib/backend/read-client.ts`, `src/pages/SettingsPage.tsx`): Added `assignmentKey: "${user_id}:${role}"` in `mapAdminAccounts` and used it as the React `key` in `AdminAccountsPage`, preventing key collisions for multi-role admins while keeping `admin.id` as `user_id`.

5. **Roadmap status** (`docs/ROADMAP.md`):
   - Updated top status header to reflect M3 (reachable reads) accepted and M4 in progress (R01–R93 numbering unchanged).

---

## 2. Changed Files

- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\contracts.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts` (new)
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\index.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\read-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\types.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\state\store.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\OverviewPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\SettingsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M4_REVIEW.md` (this report)

`C:\Users\DEVI\Desktop\Projects\orbid` was accessed read-only and not modified.

---

## 3. Verified RPC Signatures

Inspected from `supabase/migrations/202612250001_admin_roles.sql` and read-only Orbid sources (`src/lib/orbid-service.ts`, `202612040001_group04_products_inventory.sql`, `202612050001_group06_wallet_ledger.sql`, `202612150002_group18_search_discovery.sql`, `202612150006_group22_monetization.sql`, `202612170001_commercial_access.sql`):

| RPC / Table | Exact Parameters / Columns | Server Guard |
|---|---|---|
| `admin_set_role` | `(p_target_user uuid, p_role text, p_grant boolean)` | `has_admin_role(auth.uid(), 'super_admin')` |
| `orbid_categories` (table) | `name`, `slug`, `parent_id`, `is_active` | RLS `is_orbid_admin()` |
| `set_orbid_featured_product` | `(p_product_id uuid, p_display_order int DEFAULT 0)` | `is_orbid_admin()`, product `status = 'Live'` |
| `remove_orbid_featured_product` | `(p_product_id uuid)` | `is_orbid_admin()` |
| `decide_orbid_kyc_document` | `(p_document_id uuid, p_decision text, p_notes text DEFAULT NULL)` | `is_orbid_admin()`, `'verified' \| 'rejected'`, non-self |
| `decide_orbid_capability_application` | `(p_application_id uuid, p_decision text, p_notes text DEFAULT NULL)` | `is_orbid_admin()`, `'approved' \| 'rejected' \| 'suspended'`, non-self |
| `decide_seller_verification` | `(p_seller_id uuid, p_decision text, p_notes text DEFAULT NULL)` | `is_orbid_admin()` |
| `decide_orbid_withdrawal` | `(p_withdrawal_id uuid, p_decision text, p_provider_reference text DEFAULT NULL, p_notes text DEFAULT NULL)` | `is_orbid_admin()`, `'processing' \| 'successful' \| 'failed' \| 'rejected'`, non-self |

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
✓ 2312 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.55 kB │ gzip:   0.35 kB
dist/assets/index-CTxxLktU.css   43.31 kB │ gzip:   8.35 kB
dist/assets/index-DGkP9iPQ.js   472.22 kB │ gzip: 126.10 kB

✓ built in 1.23s
```
Exit code: `0`.

### Non-destructive anon/unauthenticated write-RPC boundary check against `.env.local`
```text
rpc/admin_set_role: HTTP 401
rpc/set_orbid_featured_product: HTTP 401
rpc/remove_orbid_featured_product: HTTP 401
rpc/decide_orbid_kyc_document: HTTP 401
rpc/decide_orbid_capability_application: HTTP 401
rpc/decide_seller_verification: HTTP 401
rpc/decide_orbid_withdrawal: HTTP 401
orbid_categories: HTTP 401
```

---

## 5. Skipped / Blocked Checks

- **Live authenticated write testing:** Not executed in this session because test-admin credentials (`ORBID_TEST_ADMIN_PASSWORD`) are not available in session environment and live financial/KYC/category records in cloud project `ldhhvbufltmstqxcsxpd` were not mutated per exclusion rules. Pending owner/reviewer testing with a disposable fixture or test-admin session.
