# Orbid Admin Dashboard — M6 (Round 2) Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-25  
**Scope:** M6 Round 1 + Round 2 — Shared Orbid admin read & Chinese-manager RPCs, cloud apply, live RPC verification & dashboard wiring

---

## 1. Summary of Implemented Changes

1. **Forward-Only Orbid Migration** (`C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261225110000_admin_dashboard_read_and_chinese_rpc.sql`):
   - Preserves all historical Orbid migrations and existing uncommitted parallel files (`docs/SELLER_CONTACT.md`, `supabase/.temp/cli-latest`).
   - Adds `admin_response`, `responded_by`, `responded_at` to `public.orbid_support_requests`.
   - Adds `forwarded_at`, `forwarded_by` to `public.orbid_withdrawals` and extends `ck_withdrawals_status` to allow `'forwarded'`.
   - Implements `SECURITY DEFINER` RPCs (`SET search_path = public, pg_temp`, `REVOKE ALL ... FROM PUBLIC, anon`, `GRANT EXECUTE ... TO authenticated`):
     - `admin_list_customers(p_query, p_status, p_limit, p_offset)` (`BE-060`)
     - `admin_get_customer(p_id)` (`BE-061`)
     - `admin_list_vendor_applications()` (`BE-047`, joins capability & KYC rows with `orbid_profiles` name/email/phone/state/country)
     - `admin_list_support_requests(p_status, p_query, p_limit, p_offset)` (`BE-065`)
     - `admin_respond_support_request(p_id, p_response, p_status)` (`BE-067`, `BE-068`)
     - `admin_list_orders(p_status, p_query, p_limit, p_offset)` (`BE-070`)
     - `admin_get_order(p_order_id)` (`BE-071`)
     - `admin_list_returns(p_limit, p_offset)` (`BE-075`)
     - `admin_list_disputes(p_limit, p_offset)` (`BE-078`)
     - `admin_list_wallet_transactions(p_limit, p_offset)` (`BE-081`)
     - `admin_list_settlements(p_limit, p_offset)` (`BE-082`)
     - `forward_orbid_withdrawal(p_withdrawal_id, p_notes)` (`BE-086`, Finance/Super Admin forwards `'pending'` -> `'forwarded'` with audit)
     - `decide_chinese_withdrawal(p_withdrawal_id, p_decision, p_notes)` (`BE-117`, guarded by `has_admin_role(auth.uid(), 'chinese_manager') OR has_admin_role(auth.uid(), 'super_admin')`, approves `'forwarded'` -> `'processing'` or rejects with atomic `wallet_credit` reversal and audit)

2. **Dashboard Read & Write Wiring** (`orbid-dashboard`):
   - `src/lib/backend/read-client.ts`: Added `readAdminQueues()` mapping `admin_list_customers`, `admin_list_vendor_applications`, `admin_list_support_requests`, `admin_list_orders`, `admin_list_returns`, `admin_list_disputes`, and `admin_list_settlements` with `safeRpc()` isolation (falls back gracefully to empty/BE states if RPC is not yet deployed).
   - `src/lib/backend/write-client.ts`: Wired `finance.forwardWithdrawal` (`BE-086`), `chinese.decideWithdrawal` (`BE-117`), `customers.respondSupport` (`BE-067`), and `customers.setSupportStatus` (`BE-068`).
   - `src/state/store.tsx`: Merged `readAdminQueues()` into initial authenticated load and added `'queues'` refresh slice.

3. **Docs & Checkpoint Sync**:
   - Cleaned up stale M2-era bottom lines in `AGENTS.md` checkpoint and updated `AGENTS.md`, `docs/ROADMAP.md`, and `docs/PROGRESS.md`.

---

## 2. Changed Files

### Shared Orbid Repo (`C:\Users\DEVI\Desktop\Projects\orbid`)
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261225110000_admin_dashboard_read_and_chinese_rpc.sql` (new)

### Dashboard Repo (`C:\Users\DEVI\Desktop\Projects\orbid-dashboard`)
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\read-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\state\store.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\AGENTS.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\PROGRESS.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M6_REVIEW.md` (this report)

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
dist/assets/index-vCff15c9.js   474.33 kB │ gzip: 126.53 kB

✓ built in 1.88s
```
Exit code: `0`.

### `git status -sb` (`C:\Users\DEVI\Desktop\Projects\orbid`)
```text
## main...origin/main
?? docs/SELLER_CONTACT.md
?? supabase/.temp/cli-latest
?? supabase/migrations/20261225110000_admin_dashboard_read_and_chinese_rpc.sql
```

### Environment check
```text
Has SUPABASE_ACCESS_TOKEN: False
```

---

## 4. Live Cloud Apply & RPC Verification (Round 2)

### Cloud migration apply (`ldhhvbufltmstqxcsxpd`)
- Applied `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261225110000_admin_dashboard_read_and_chinese_rpc.sql` via Management API `POST /v1/projects/ldhhvbufltmstqxcsxpd/database/query` in 15 parts (`Part 1/15: OK` … `Part 15/15: OK`).
- Post-apply `pg_proc` check:
```text
Verified functions (13): admin_get_customer, admin_get_order, admin_list_customers, admin_list_disputes, admin_list_orders, admin_list_returns, admin_list_settlements, admin_list_support_requests, admin_list_vendor_applications, admin_list_wallet_transactions, admin_respond_support_request, decide_chinese_withdrawal, forward_orbid_withdrawal
```

### Live anon-key, admin, and non-admin RPC verification
Temporary GoTrue test users were created in-memory for the verification run and deleted in `finally` (`Cleanup: temp users removed`).

```text
--- ANON 401 CHECK ---
admin_list_customers: HTTP 401
admin_get_customer: HTTP 401
admin_list_vendor_applications: HTTP 401
admin_list_support_requests: HTTP 401
admin_respond_support_request: HTTP 401
admin_list_orders: HTTP 401
admin_get_order: HTTP 401
admin_list_returns: HTTP 401
admin_list_disputes: HTTP 401
admin_list_wallet_transactions: HTTP 401
admin_list_settlements: HTTP 401
forward_orbid_withdrawal: HTTP 401
decide_chinese_withdrawal: HTTP 401
--- ADMIN READ RPCS ---
admin_list_customers: HTTP 200 success=True count=5
admin_list_vendor_applications: HTTP 200 success=True count=12
admin_list_support_requests: HTTP 200 success=True count=0
admin_list_orders: HTTP 200 success=True count=3
admin_list_returns: HTTP 200 success=True count=0
admin_list_disputes: HTTP 200 success=True count=0
admin_list_wallet_transactions: HTTP 200 success=True count=5
admin_list_settlements: HTTP 200 success=True count=0
--- ADMIN GUARDED WRITE / DETAIL PROBES (ZERO UUID) ---
admin_get_customer (admin): HTTP 200 success=False error=Customer not found.
admin_get_order (admin): HTTP 200 success=False error=Order not found.
admin_respond_support_request (admin): HTTP 200 success=False error=Support request not found.
forward_orbid_withdrawal (admin): HTTP 200 success=False error=Withdrawal not found.
decide_chinese_withdrawal (admin): HTTP 200 success=False error=Withdrawal not found.
--- NON-ADMIN DENIAL CHECKS ---
admin_list_customers (non-admin): HTTP 200 success=False error=Administrator privileges required.
admin_list_orders (non-admin): HTTP 200 success=False error=Administrator privileges required.
admin_list_support_requests (non-admin): HTTP 200 success=False error=Administrator privileges required.
forward_orbid_withdrawal (non-admin): HTTP 200 success=False error=Finance or Super Admin role required.
decide_chinese_withdrawal (non-admin): HTTP 200 success=False error=Chinese Team Manager or Super Admin role required.
Cleanup: temp users removed
```
