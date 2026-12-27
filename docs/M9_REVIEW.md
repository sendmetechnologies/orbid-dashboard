# Orbid Admin Dashboard — M9 (Phase 1) Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-27  
**Scope:** Phase 1 (M9) — Real role-scoped auth, server guards, multi-role UI & admin provisioning (`BE-171`, `BE-173`)

---

## 1. Summary of Implemented Changes

1. **Role-Scoped Server Guards & Legacy Decoupling** (`C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261227120000_m9_role_scoped_admin_guards.sql`, applied to `ldhhvbufltmstqxcsxpd`):
   - Added `is_orbid_any_admin()` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`).
   - Updated `admin_list_role_assignments()` to include `banned_until timestamptz` from `auth.users`.
   - Added scoped `SELECT` RLS policies for `finance_admin`, `chinese_manager`, `logistics_admin`, `vendor_admin`, and `product_admin` on `orbid_payments`, `orbid_withdrawals`, `orbid_bank_accounts`, `orbid_settlements`, `orbid_deliveries`, `orbid_kyc_documents`, `orbid_capability_applications`, and `orbid_categories`.
   - Updated domain summary/write RPCs (`get_platform_financial_summary`, `get_sales_trend`, `get_customer_summary`, `get_delivery_summary`, `get_return_refund_summary`, `get_search_discovery_summary`, `decide_orbid_withdrawal`, `set_orbid_featured_product`, `remove_orbid_featured_product`, `decide_orbid_capability_application`, `decide_orbid_kyc_document`, `decide_seller_verification`, `resolve_orbid_return`, `respond_orbid_return`, `resolve_orbid_dispute`, `resolve_review_report`, `decide_ad_campaign`) to accept `is_orbid_admin() OR has_admin_role(auth.uid(), '<domain_role>')` without requiring `orbid_profiles.is_admin = true`.
   - `admin_set_role` remains strictly `super_admin`-only.

2. **Admin Account Provisioning Edge Function** (`C:\Users\DEVI\Desktop\Projects\orbid\supabase\functions\admin-manage-user\index.ts`, deployed v1 ACTIVE):
   - Verifies caller JWT (`auth.getUser(token)`) -> HTTP 401 if missing/invalid; verifies `super_admin` (`orbid_profiles.is_admin` or active `super_admin` role row) -> HTTP 403 otherwise.
   - `action: 'create'` (`BE-171`): provisions auth user (`createUser` when password >= 8 chars provided, else `inviteUserByEmail`), assigns role in `orbid_admin_role_assignments`, and logs to `orbid_admin_audit`.
   - `action: 'set_status'` (`BE-173`): bans/unbans user via `auth.admin.updateUserById({ ban_duration })`, blocks disabling self or last super admin, and logs to `orbid_admin_audit`.

3. **Dashboard Multi-Role Auth & Scoped Loading** (`orbid-dashboard`):
   - `src/lib/supabase.ts`: removed `previewSessionEnabled`.
   - `src/state/store.tsx`: stores `roles: RoleKey[]` and `allowedSections: SectionKey[]` (full union of active roles from `get_my_admin_roles()`), removed `previewSessionEnabled`/`switchRole`, and passes `roles` to `loadAll()` / `refreshSlice()` so out-of-scope endpoints are never called.
   - `src/components/Layout.tsx` & `src/App.tsx`: render sidebar navigation and route access from `allowedSections`, removed preview role switcher and preview copy.
   - `src/lib/backend/read-client.ts`: added `roles` gating to `readCatalog`, `readAdminLists`, `readSummaryWindow`, `readSettingsAndAccounts`, `readAdminQueues`; updated `mapAdminAccounts` to treat `banned_until > now()` as `'disabled'`.
   - `src/lib/backend/write-client.ts`: wired `settings.createAdmin` (`BE-171`) and `settings.setAdminStatus` (`BE-173`) to `supabase.functions.invoke('admin-manage-user', ...)`.
   - `docs/ROADMAP.md` & `docs/PROGRESS.md`: added `M9–M11` and recorded M9 submission.

---

## 2. Changed Files

### Shared Orbid Repo (`C:\Users\DEVI\Desktop\Projects\orbid`)
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261227120000_m9_role_scoped_admin_guards.sql` (new, applied)
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\functions\admin-manage-user\index.ts` (new, deployed v1 ACTIVE)

### Dashboard Repo (`C:\Users\DEVI\Desktop\Projects\orbid-dashboard`)
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\supabase.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\state\store.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\components\Layout.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\App.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\read-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\PROGRESS.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M9_REVIEW.md` (this report)

---

## 3. Exact Command & Live Verification Outputs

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
dist/assets/index-C0sNGfEC.js   473.05 kB │ gzip: 126.04 kB

✓ built in 5.43s
```
Exit code: `0`.

### Cloud Migration & Edge Function Deployment (`ldhhvbufltmstqxcsxpd`)
- Migration `20261227120000_m9_role_scoped_admin_guards.sql`: `Part 1/23: OK` … `Part 23/23: OK`.
- Edge Function `admin-manage-user`: `Deploy status: 201 Created` (`status: ACTIVE`, `version: 1`, `id: 9b6b5daa-3540-431d-a150-37b85e0719ec`).

### Live Anon, Scoped `finance_admin`, and `super_admin` Edge Provisioning Verification
```text
--- 1. ANON 401 CHECK ---
edge admin-manage-user (no auth): HTTP 401
rpc/is_orbid_any_admin (anon): HTTP 401
rpc/get_my_admin_roles (anon): HTTP 401
rpc/admin_list_role_assignments (anon): HTTP 401
rpc/get_platform_financial_summary (anon): HTTP 401
--- 2. FINANCE_ADMIN SCOPED TEST (is_admin=false) ---
finance_admin get_my_admin_roles: finance_admin
finance_admin get_platform_financial_summary: HTTP 200 success=True
finance_admin orbid_payments SELECT: HTTP 200
finance_admin admin_list_customers: success=False error=Administrator privileges required.
finance_admin admin_list_orders: success=False error=Administrator privileges required.
finance_admin admin_set_role: HTTP 400 (denied)
finance_admin edge admin-manage-user: HTTP 403 (denied)
--- 3. SUPER_ADMIN EDGE PROVISIONING (BE-171 & BE-173) ---
BE-171 create: success=True role=product_admin has_id=True
BE-173 disable: success=True status=disabled
admin_list_role_assignments banned_until set: True
disabled user login: HTTP 400 (blocked)
Cleanup: all temp users and test audit/role rows removed
```
