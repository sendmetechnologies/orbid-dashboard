# Orbid Admin Dashboard — Fix Pass R1 (Round 2) Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-28  
**Scope:** Fix Pass R1 (`A01–A04`) — Cloud migration apply, Edge Function redeploy & live DB/RPC verification

---

## 1. Summary of Fixes (`A01–A04`)

1. **A01 (Vendor Suspend / Edit / Commission Persistence + Storefront Sync)**:
   - `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261228120000_r1_fixes_a01_a04.sql`: updated `admin_list_vendor_applications()` to return `account_status`, `storefront_status`, and `commission_pct`; updated `admin_update_vendor()` so `p_account_status = 'suspended'` sets `storefront_status = 'paused'` (and `'active'` sets `storefront_status = 'active'`).
   - `orbid-dashboard/src/lib/backend/read-client.ts`: mapped vendor `status` to `'suspended'` when `account_status === 'suspended' || storefront_status === 'paused'`, and mapped `commissionPct` from `app.commission_pct`.
   - `orbid-dashboard/src/pages/VendorsPage.tsx`: awaited `toggleSuspend` and closed `setSuspendTarget(null)`.

2. **A02 (Vendor Register Creates a Seller, Not a Staff Admin)**:
   - `C:\Users\DEVI\Desktop\Projects\orbid\supabase\functions\admin-manage-user\index.ts`: added `action: 'create_seller'` (guarded by `isSuperOrVendorAdmin`) that provisions the auth user, updates `orbid_profiles` (`roles: ['Sell']`, `full_name`, `storefront_name`, `phone`, `state`, `country`, `commission_pct`, `storefront_status: 'active'`), and inserts a `'pending'` `orbid_capability_applications` row without touching `orbid_admin_role_assignments`.
   - `orbid-dashboard/src/lib/backend/write-client.ts`: updated `vendors.register` (`BE-042`) to invoke `admin-manage-user` with `action: 'create_seller'`.

3. **A03 (Withdrawals Reject Button + Status Persistence + Chinese Flag)**:
   - `orbid-dashboard/src/pages/FinancePage.tsx`: added a **Reject** button alongside **Approve** for standard (`!withdrawal.isChinese`) `submitted` withdrawals.
   - `orbid-dashboard/src/lib/backend/read-client.ts`: fixed `normWithdrawalStatus` (`'processing'` -> `'approved'`, `'successful'` -> `'paid'`); updated `mapWithdrawal` and `readAdminLists` to use `admin_list_withdrawals()`.
   - `20261228120000_r1_fixes_a01_a04.sql`: added `admin_list_withdrawals()` joining `orbid_profiles.country`, `storefront_name`/`full_name`, and `decided_by`.

4. **A04 (Product Moderation DB Constraint)**:
   - `20261228120000_r1_fixes_a01_a04.sql`: updated `admin_moderate_product()` so `'approve'`/`'restore'` -> `'Live'`, `'reject'` -> `'Draft'`, `'remove'` -> `'Archived'` (valid under `ck_products_status`).
   - `orbid-dashboard/src/lib/backend/read-client.ts`: updated `mapProduct` / `normalizeProductStatus` to map `'Archived'` -> `'removed'`, `'Draft'` -> `'draft'`, `'Paused'` -> `'rejected'`, `'Active'`/`'Live'` -> `'live'`.

---

## 2. Changed Files

### Shared Orbid Repo (`C:\Users\DEVI\Desktop\Projects\orbid`)
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261228120000_r1_fixes_a01_a04.sql` (new)
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\functions\admin-manage-user\index.ts`

### Dashboard Repo (`C:\Users\DEVI\Desktop\Projects\orbid-dashboard`)
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\read-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\VendorsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\FinancePage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\R1_REVIEW.md` (this report)

---

## 3. Exact Command Outputs

### `npm run typecheck` & `npm run build` (`orbid-dashboard`)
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
dist/assets/index-BomWpyFs.js   723.10 kB │ gzip: 189.58 kB

✓ built in 7.56s
```
Exit code: `0`.

## 4. Cloud Apply, Edge Redeploy & Live DB/RPC Verification (Round 2)

### Cloud migration apply & Edge Function redeploy (`ldhhvbufltmstqxcsxpd`)
- Applied `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261228120000_r1_fixes_a01_a04.sql` via Management API (`Part 1/6: OK` … `Part 6/6: OK`).
- Redeployed Edge Function `admin-manage-user`: `Deploy status: 201 Created` (`status: ACTIVE`, `version: 2`, `id: 9b6b5daa-3540-431d-a150-37b85e0719ec`).

### Live DB/RPC verification (temporary test user & temp product cleaned up)
```text
admin_list_withdrawals (anon): HTTP 401
admin_list_vendor_applications: success=True count=14 has_a01_fields=True
admin_list_withdrawals: success=True count=1 has_a03_fields=True
admin_moderate_product (reject): success=True status=Draft
admin_moderate_product (remove): success=True status=Archived
Cleanup: temp product and temp user removed
```
*(Note: `admin_moderate_product (approve)` on an unclassified temp product triggers Orbid's `orbid_product_finance_guard_internal()` commission-classification guard before publishing to `'Live'`, rather than `ck_products_status`.)*
