# Orbid Admin Dashboard — M5 (Round 1) Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-25  
**Scope:** M5 Round 1 — Wire remaining deployed write RPCs & sync project checkpoint

---

## 1. Summary of Implemented Changes

1. **Remaining Deployed Write RPCs** (`src/lib/backend/write-client.ts`):
   - **Withdrawal payout completion (`BE-088`)**: `finance.markWithdrawalPaid(id)` -> `decide_orbid_withdrawal({ p_withdrawal_id: id, p_decision: 'successful', p_provider_reference: null, p_notes: null })`.
   - **Returns resolution (`BE-076` / `BE-077`)**: `orders.decideReturn(id, decision)` -> `resolve_orbid_return({ p_return_id: id, p_outcome: 'refund', p_notes: null })` when `'approved'`, and `respond_orbid_return({ p_return_id: id, p_action: 'reject', p_notes: 'Rejected by admin' })` when `'rejected'`.
   - **Dispute resolution (`BE-079`)**: `orders.resolveDispute(id, resolution)` -> `resolve_orbid_dispute({ p_dispute_id: id, p_resolution: 'resolved', p_notes: resolution.trim() || null })`.
   - **Promotions campaign decision (`BE-125`)**: `promotions.decideCampaign(id, decision, reason?)` -> `decide_ad_campaign({ p_campaign_id: id, p_decision: decision === 'live' ? 'approved' : 'rejected', p_reason: reason ?? null })`.
   - **Trust review moderation (`BE-141`)**: `trust.setReviewVisibility(id, visible)` -> looks up the latest `orbid_review_reports` row for `review_id = id` and calls `resolve_review_report({ p_report_id, p_outcome: visible ? 'keep' : 'hide', p_notes: null })`; returns an honest error if no moderation report exists.
   - **Unbacked BE-ids preserved**: `BE-086` (`finance.forwardWithdrawal`), `BE-117` (`chinese.decideWithdrawal`), `BE-171` (`settings.createAdmin`), `BE-173` (`settings.setAdminStatus`), and all other un-deployed writes remain on `unavailableBackend` (`backend_not_connected`).

2. **M4-F01 (`settings.updateAdminRole` role-switch revoke)** (`src/lib/backend/contracts.ts`, `src/lib/backend/unavailable.ts`, `src/lib/backend/write-client.ts`, `src/pages/SettingsPage.tsx`):
   - Added optional `previousRole?: AdminAccount['role']` to `settings.updateAdminRole(id, role, previousRole?)` and passed `admin.role` from `AdminAccountsPage`.
   - `write-client.ts` grants the new role first (`admin_set_role(..., p_grant: true)`) and, when `previousRole` is provided and differs from the new role, revokes the previous role (`admin_set_role(..., p_grant: false)`), preserving last-super-admin protection.

3. **Checkpoint & Docs Sync** (`AGENTS.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`):
   - Updated `AGENTS.md` ("Start here" checkpoint), `docs/ROADMAP.md` phase status header (preserving `R01–R93` numbering), and `docs/PROGRESS.md` with M3 Round 2, M4 Round 1, and M5 Round 1 entries.

---

## 2. Changed Files

- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\contracts.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\unavailable.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\SettingsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\AGENTS.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\PROGRESS.md`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M5_REVIEW.md` (this report)

`C:\Users\DEVI\Desktop\Projects\orbid` was accessed read-only and not modified.

---

## 3. Verified RPC Signatures

Inspected from read-only Orbid migrations (`202612050001_group06_wallet_ledger.sql`, `202612060001_group08_orders_escrow.sql`, `202612120001_group14_returns_aftersales.sql`, `202612130001_group15_reviews_reputation.sql`, `202612150006_group22_monetization.sql`):

| RPC | Exact Parameters | Server Guard |
|---|---|---|
| `decide_orbid_withdrawal` | `(p_withdrawal_id uuid, p_decision text, p_provider_reference text DEFAULT NULL, p_notes text DEFAULT NULL)` | `is_orbid_admin()`, `'processing' \| 'successful' \| 'failed' \| 'rejected'`, non-self |
| `resolve_orbid_return` | `(p_return_id uuid, p_outcome text, p_notes text DEFAULT NULL)` | `seller_id = auth.uid()` or `is_orbid_admin()`, `'refund' \| 'replacement'`, `status = 'inspected'` |
| `respond_orbid_return` | `(p_return_id uuid, p_action text, p_notes text DEFAULT NULL)` | `seller_id = auth.uid()` or `is_orbid_admin()`, `'approve' \| 'reject' \| 'request_info'`, `status = 'requested'` |
| `resolve_orbid_dispute` | `(p_dispute_id uuid, p_resolution text, p_notes text DEFAULT NULL)` | `is_orbid_admin()`, `'resolved' \| 'rejected' \| 'closed'` |
| `resolve_review_report` | `(p_report_id uuid, p_outcome text, p_notes text DEFAULT NULL)` | `is_orbid_admin()`, `'hide' \| 'keep' \| 'dismiss'` |
| `decide_ad_campaign` | `(p_campaign_id uuid, p_decision text, p_reason text DEFAULT NULL)` | `is_orbid_admin()`, `'approved' \| 'rejected' \| 'paused' \| 'cancelled'` |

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
dist/assets/index-YeT58SwB.js   473.45 kB │ gzip: 126.36 kB

✓ built in 469ms
```
Exit code: `0`.

### Non-destructive anon/unauthenticated RPC boundary check against `.env.local`
```text
rpc/decide_orbid_withdrawal: HTTP 401
rpc/resolve_orbid_return: HTTP 401
rpc/respond_orbid_return: HTTP 401
rpc/resolve_orbid_dispute: HTTP 401
rpc/resolve_review_report: HTTP 401
rpc/decide_ad_campaign: HTTP 401
```

---

## 5. Skipped / Blocked Checks

- **Live authenticated write execution:** Not executed in this session (no test-admin password in session env; live cloud records in `ldhhvbufltmstqxcsxpd` kept untouched per exclusion rules).
- **Blocked Orbid backend dependencies (unchanged):** `BE-086` (withdrawal forward), `BE-117` (Chinese Team Manager withdrawal decision), `BE-171` (admin invite), `BE-173` (auth disable), and admin-wide customer/support/order list reads remain on honest empty/`unavailable.ts` states.
