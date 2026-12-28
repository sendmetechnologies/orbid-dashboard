# R5 Review — Invite Set-Password Screen & Clean Production Copy

**Status:** Ready for independent review

## Changed Files
- `C:\Users\DEVI\Desktop\Projects\orbid\supabase\functions\admin-manage-user\index.ts`
  - Added `invited_needs_password: true` to `user_metadata` when inviting a brand-new admin (`create` and `resend_invite` for unconfirmed users), leaving promoted existing users untouched.
  - Redeployed `admin-manage-user` to `ldhhvbufltmstqxcsxpd`.
- `src/lib/auth.ts`
  - Added `detectInviteOrRecoveryHash()`, `needsPassword` on `AdminSession`, and `completeInvitePassword(password)`.
  - Removed visible `(BE-003)` prefix from role check error message.
- `src/pages/SetPasswordPage.tsx`
  - Created dedicated set-password screen matching the minimal `LoginPage` design, displaying `"Your email <email> was invited as an admin, kindly create a password to proceed."`, password + confirm inputs (min 8 chars, show/hide toggle), and **Create password** button with `loading` O-loader.
- `src/state/store.tsx`, `src/App.tsx`, `src/components/Layout.tsx`
  - Added `'set-password'` route, `onAuthStateChange` invite/recovery detection, `completePasswordSetup()`, and human-readable `attempt()` toast messages without `BE-xxx` or `docs/BACKEND_EXPECTATIONS.md`.
- All 12 page files (`ChineseSellersPage.tsx`, `CustomersPage.tsx`, `FinancePage.tsx`, `LogisticsPage.tsx`, `OrdersPage.tsx`, `OverviewPage.tsx`, `ProductsPage.tsx`, `PromotionsPage.tsx`, `ReportsPage.tsx`, `SettingsPage.tsx`, `TrustPage.tsx`, `VendorsPage.tsx`)
  - Replaced all user-facing `BE-xxx`, `"pending backend"`, `"once the backend is connected"`, and `"BACKEND_EXPECTATIONS"` copy with clean operator-facing copy.
- `docs/R5_REVIEW.md`
  - Added this review report.

## Verification
- Grep scan across `src/pages/*.tsx`, `src/components/*.tsx`, and `src/state/store.tsx` for `pending backend|once the backend|BACKEND_EXPECTATIONS|Pending BE-`: **0 hits**.
- `npm run typecheck`: exited `0`.
- `npm run build`: exited `0` (`dist/assets/index-CUjjMRII.css` 44.81 kB, `dist/assets/index-aWcDouAe.js` 731.97 kB).
- Edge Function `admin-manage-user` redeployed to `ldhhvbufltmstqxcsxpd`.
