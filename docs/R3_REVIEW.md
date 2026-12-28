# R3 Review — Fix BE-171: Promote Existing Orbid Users + SendByte Email + Real Error Messages

**Status:** Ready for independent review

## Changed Files
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\functions\admin-manage-user\index.ts`
  - Added `SENDBYTE_API_KEY` / `SEND_URL = "https://api.sendbyte.africa/v1/emails"` / `EMAIL_FROM = "Orbid <no-reply@orbid.ng>"` and `sendAdminEmail()` helper.
  - Added `findExistingUserId()` helper (checks `orbid_profiles` by `ilike('email', rawEmail)`, then falls back to `auth.admin.listUsers`).
  - Updated `action === "create"` so:
    - Existing users are promoted using their existing `id` without calling `inviteUserByEmail` or `createUser`, upserting `orbid_admin_role_assignments`, logging to `orbid_admin_audit`, and sending a SendByte notification email when `SENDBYTE_API_KEY` is configured.
    - New users are invited via `auth.admin.generateLink({ type: "invite", ... })` + SendByte email when `SENDBYTE_API_KEY` is configured (with fallback to `inviteUserByEmail` otherwise), upserting `orbid_admin_role_assignments` and logging to `orbid_admin_audit`.
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\src\lib\backend\write-client.ts`
  - Added `unwrapFunctionError(error, fallback)` to parse `error.context.json()` on `FunctionsHttpError` responses from `supabase.functions.invoke('admin-manage-user', ...)`.
  - Wired `unwrapFunctionError` into `vendors.register`, `settings.createAdmin`, and `settings.setAdminStatus`.
- `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\R3_REVIEW.md`
  - Added this review report.

## Deployment & Build Verification
- **Edge Function Deploy (`admin-manage-user` on `ldhhvbufltmstqxcsxpd`):**
  - `Deploy status: 201 Created`, `version: 3`, `status: ACTIVE`.
- **`npm run typecheck` (`orbid-dashboard`):**
  - Exit code `0`.
- **`npm run build` (`orbid-dashboard`):**
  - Exit code `0` (`dist/assets/index-5ppvIO-Z.js` 728.45 kB, `dist/assets/index-CTxxLktU.css` 43.31 kB).

## Live Edge Function Verification
Verified against `https://ldhhvbufltmstqxcsxpd.supabase.co/functions/v1/admin-manage-user` using temporary `@example.com` test users (all temporary users and role/audit rows removed afterward):
```text
Promote existing user: success=True existing_user=True same_id=True role=finance_admin
Invite new user: success=True existing_user=False has_id=True role=product_admin
Cleanup: temp users removed
```
