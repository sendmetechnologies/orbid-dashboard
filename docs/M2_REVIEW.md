# M2 Review — Builder Submission (Round 1)

**Phase:** M2 — Admin auth, roles and access foundation
**Status:** Builder complete; typecheck/build green. **Live auth verification BLOCKED** pending dashboard Supabase env and explicit authorization to apply the forward migration. Independent review not yet run.
**Project root:** `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`
**Base:** C1 accepted working tree.

## Change list

- **Dependency:** `@supabase/supabase-js ^2.119.2`.
- **`src/lib/supabase.ts`** — Supabase client from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; `isSupabaseConfigured`; dev-only `previewSessionEnabled` (`import.meta.env.DEV && VITE_ENABLE_PREVIEW_SESSION==='true'`), unreachable in production builds.
- **`src/lib/auth.ts`** — real auth adapter: `signInWithPassword` (BE-001), `signOutRemote` (BE-002), `restoreSession` + `fetchAdminSession` via `get_my_admin_roles()` RPC (BE-003); maps RPC roles to `RoleKey`, enforces super-admin/legacy admin, signs out non-admins.
- **`src/state/store.tsx`** — `liveAuth` state; real sign-in/sign-out/session restore when Supabase is configured; preview fallback only when env absent **and** dev preview flag is on; `switchRole` disabled in live sessions (server roles only); preview session key gated to dev flag. `useApp` export restored.
- **`src/pages/LoginPage.tsx`** — async submit awaits real `signIn(email,password)`; shows mapped auth/role errors; no registration path; logo + form only.
- **`src/components/Layout.tsx`** — topbar shows "Live admin session" vs "Backend not connected · preview session"; preview role switcher hidden in live mode.
- **`supabase/migrations/202612250001_admin_roles.sql`** — forward-only, dashboard-owned:
  - `orbid_admin_role_assignments` (8 roles, active unique assignment, granted_by, revoked_at) + `orbid_admin_audit`; RLS enabled, no public/anon access.
  - `orbid_legacy_is_admin()` reading existing `orbid_profiles.is_admin`; `has_admin_role(uid, role)` with super-admin/legacy bypass; `get_my_admin_roles()` (BE-003) granted to authenticated only.
  - `admin_list_role_assignments()` (BE-170), `admin_set_role(target, role, grant)` (BE-172/BE-173) super-admin guarded, audited, last-super-admin protection.
  - BE-171 auth-user invite/create intentionally left to service-role/Edge Function provisioning (not exposed to authenticated SQL); BE-174 matrix table placeholder documented; Orbid migrations and policies not modified.
- **Config:** `.env.example` (key names + preview flag), `.env.development.local` (`VITE_ENABLE_PREVIEW_SESSION=true`, gitignored `*.local`). No real secrets committed.

## Verification

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Exit 0 |
| Build | `npm run build` | Exit 0 — CSS 43.31 kB (gzip 8.35), JS 454.49 kB (gzip 121.26) |
| Migration | static review only | Not applied; no cloud/dev DB target authorized |
| Live login / 403 / RLS | browser + Supabase | **BLOCKED** — no `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` in dashboard env; migration not applied to any target; no admin test credentials. Preview fallback remains for local navigation only. |

## Carryovers / limitations

- C1-F03: mapping BE-010/BE-180 snapshot data into the store and removing the preview session/role selector after live BE-003 verification — data wiring, belongs to M3; preview selector is already hidden in live mode.
- BE-171 admin user provisioning and BE-174 per-section RLS enforcement beyond role/RPC guards are service-role/later-migration work; documented in `docs/BACKEND_EXPECTATIONS.md`.
- No module data CRUD is wired (M3+); the unavailable backend adapter remains for all non-auth actions.

---

## Independent review (round 1): NEEDS FIX → fixes applied; live BLOCKED

Independent agent re-ran typecheck/build (exit 0, sizes reproduced), static/auth/secrets/migration review and Orbid integrity. No auth bypass, client role elevation, secrets or C1/M1 regression. Live auth/RLS/migration-apply verification remains BLOCKED (no dashboard Supabase env, no authorized target). Findings and disposition:

- **F-01 (Med) stale Orbid baseline claim** — corrected: Orbid `052d736` dirty tree is a parallel Orbid C0/product workstream, not dashboard M2; recorded, not reverted.
- **F-02 (Med) BE-173 not implemented + overstated docs** — `admin_set_role` is BE-172 grant/revoke only; BE-171 invite and BE-173 disable/enable are explicitly documented as service-role/auth-admin deferrals in the migration comment and `docs/BACKEND_EXPECTATIONS.md` M2 addendum.
- **F-03 (Low) missing PUBLIC/anon revoke on `orbid_legacy_is_admin`** — fixed: `REVOKE ALL ... FROM PUBLIC, anon; GRANT EXECUTE ... TO authenticated, service_role`.
- **F-04 (Low) admin list non-super empty result / legacy admins absent** — documented live-migration hardening residual; super-admin guard + RLS mean no leak.
- **F-05 (Low) RPC-error session sign-out** — documented for live verification with env+migration.
- **F-06 (Low/Info) live-aware sidebar/denied copy** — fixed; preview selector/Overview hidden in live mode.
- **F-07 (Info) contradictory preview adapter call** — fixed; local-preview branch shows a single info toast.
- **F-08 (Info) audit/idempotency nits** — documented non-exploitable hardening notes for the live migration pass.

Post-fix: `npm run typecheck` exit 0; `npm run build` exit 0 (JS 454.95 kB gzip 121.44, CSS 43.31 kB gzip 8.35).

## Next

Owner provides/authorizes Supabase dev/staging env + migration apply + test accounts for live verification (real login, no-registration, session restore/sign-out, non-admin 403, RLS/RPC grants, audit). Module data wiring (BE-010/BE-180 snapshot, C1-F03) is M3.
- Orbid reference: dashboard M2 did not modify Orbid auth/migrations/.env. Orbid checkout advanced to HEAD `052d736` with an uncommitted parallel Orbid product/C0 workstream (ProductCard/slug/Split-Share, Orbid AGENTS/PROGRESS/C0 docs) — separate work, left untouched; the earlier `ddd14bf`/"two untracked" baseline was stale. No secrets in docs/logs; `.env.local`/`*.local` gitignored.

## Next

Independent review (static + migration) and, once the owner provides an authorized Supabase dev/staging target + env and applies `202612250001_admin_roles.sql`, live verification: real login, no-registration, session restore/sign-out, non-admin rejection, role-scoped 403 with no data change, and admin role grant/revoke audit.
