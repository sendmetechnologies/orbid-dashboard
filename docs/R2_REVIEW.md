# Orbid Admin Dashboard — R2 (Round 2) Verification Queue Upgrade Review Report

**Status:** Ready for independent review  
**Date:** 2026-12-28  
**Scope:** Verification Queue Upgrade (Round 1 + Round 2) — Cloud migration apply, live RPC verification, account types, submitted details, document previews & review notes

---

## 1. Summary of Implemented Changes

1. **Orbid Backend Migration** (`C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261228130000_r2_verification_queue_upgrade.sql`):
   - Added Storage `SELECT` RLS policy `"Scoped admins can view KYC documents"` on `storage.objects` (`bucket_id = 'kyc-documents'`) for `vendor_admin`, `chinese_manager`, and `super_admin`.
   - Added scoped `SELECT` RLS policy on `orbid_seller_verifications` for `vendor_admin` and `chinese_manager`.
   - Upgraded `admin_list_vendor_applications()` to return:
     - `supporting_info` and `review_notes` on `orbid_capability_applications`
     - `storage_path`, `original_filename`, and `review_notes` on `orbid_kyc_documents`
     - `seller_verifications` from `public.orbid_seller_verifications` joined with `orbid_profiles` (`store_name`, `full_name`, `state`, `country`, `kyc_status`, `account_status`, `storefront_status`, `commission_pct`).

2. **Dashboard Types, Adapters & Verification Queue UI** (`orbid-dashboard`):
   - `src/lib/types.ts`: added `VendorDocRecord` (`storagePath`, `originalFilename`, `reviewNotes`) and `queueKey`, `sourceType`, `applicationId`, `capability`, `supportingInfo`, `reviewNotes` on `VendorRecord`.
   - `src/lib/backend/contracts.ts`, `unavailable.ts`, `write-client.ts`: added optional `note` and `meta` (`applicationId`, `sourceType`) to `vendors.decideDocument`, `vendors.approve`, and `vendors.reject`, routing `seller_verification` to `decide_seller_verification` and `capability` to `decide_orbid_capability_application` with `p_notes`.
   - `src/lib/backend/read-client.ts`: added `createKycSignedUrl(storagePath)` (`kyc-documents` bucket, 120s signed URL); updated `readAdminQueues()` to emit queue items for EVERY capability application (`app:<id>`), EVERY `seller_verifications` row (`sv:<id>`), and any standalone KYC document user (`kyc:<uid>`).
   - `src/pages/VendorsPage.tsx`: kept `VendorDirectoryPage` deduplicated per user while `VendorVerificationPage` (`#/vendor-verification`, no tabs) displays all pending account types, `supportingInfo` business details, `originalFilename`, a **View document** signed-URL button, and an optional **Review note** input passed to approve/reject/document decisions.

---

## 2. Changed Files

### Shared Orbid Repo (`C:\Users\DEVI\Desktop\Projects\orbid`)
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261228130000_r2_verification_queue_upgrade.sql` (new)

### Dashboard Repo (`C:\Users\DEVI\Desktop\Projects\orbid-dashboard`)
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\types.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\contracts.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\unavailable.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\read-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\pages\VendorsPage.tsx`
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\R2_REVIEW.md` (this report)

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
dist/assets/index-DbMgENI7.js   728.09 kB │ gzip: 190.97 kB

✓ built in 931ms
```
Exit code: `0`.

## 4. Cloud Apply & Live RPC Verification (Round 2)

### Cloud migration apply (`ldhhvbufltmstqxcsxpd`)
- Applied `C:\Users\DEVI\Desktop\Projects\orbid\supabase\migrations\20261228130000_r2_verification_queue_upgrade.sql` via Management API (`Part 1/5: OK` … `Part 5/5: OK`).

### Live authenticated `admin_list_vendor_applications()` check (`vendor_admin` temp user, cleaned up)
```text
admin_list_vendor_applications: success=True apps=14 docs=3 verifs=0
fields_verified: supporting_info=True doc_storage_path_filename=True seller_verifications_key=True
Cleanup: temp user removed
```
