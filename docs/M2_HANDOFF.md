# M2 Builder Assignment — Admin auth, roles and access foundation (round 1)

Work in `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`. Start from the **C1 accepted working tree** (dummy data removed; backend contract layer present; independent C1 PASS + owner approval 2026-12-25). No Git repo yet; do not create parallel copies/worktrees.

Read in order:
1. `C:\Users\DEVI\Desktop\Projects\my-work-taste.md`
2. `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\AGENTS.md`
3. `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md` (M2 row; IDs R77, R79, R80–R90)
4. `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\BACKEND_EXPECTATIONS.md` (BE-001…BE-004, BE-170…BE-174; auth/role rules)
5. `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\C1_REVIEW.md` (accepted baseline; carry residual C1-F03 note)
6. Read-only source reference: `C:\Users\DEVI\Desktop\Projects\orbid` — `supabase/migrations/202612010001_emergency_security_remediation.sql` (`is_orbid_admin`, `orbid_profiles.is_admin`), `src/lib/orbid-service.ts` (`verifyAdminAccess`), `src/pages/AuthPages.tsx`, `docs/ROLE_PERMISSION_MATRIX.md`. Do NOT modify Orbid.

## Goal

Replace the local preview session with real admin authentication and a server-enforced multi-role access foundation. Login-only (no registration). Scoped roles: Super Admin, Product Admin, Vendor Admin, Order Admin, Finance Admin, Customer Support Admin, Logistics Admin, Chinese Team Manager; Accountant = Finance Admin alias/subset. Chinese Team Manager scope: manage/approve Chinese sellers and approve their withdrawals after operations forwards them (BE-086/BE-111/BE-117).

## Hard constraints

- **D1/D2 approved:** shared Orbid Supabase project/auth; new forward migrations live in `orbid-dashboard/supabase/migrations/`. Orbid historical migrations are immutable and Orbid root stays untouched.
- **Do NOT apply migrations to any cloud project, deploy, activate payments, or send external messages without explicit owner scope.** Write and review SQL locally; applying to dev/staging/prod is a separate authorized operation.
- **Secrets:** read `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` from `.env.local` (gitignored). Never commit real keys, put them in docs/logs/handoffs, or copy Orbid `.env` values into records. `.env.example` may list key names only.
- No client-side role elevation: navigation hiding is not authorization; every admin read/mutation must be enforced by RLS/RPC server-side. Preview role selector is a design aid only and must be removed from live/authenticated mode.

## Deliverables

1. **Supabase client** `src/lib/supabase.ts` (`@supabase/supabase-js`) reading env; honest "auth not configured" state when env is absent (no fake session). `.env.example` + ensure `.env.local` is gitignored.
2. **Auth adapter** implementing `BE-001 auth.signIn` (`signInWithPassword`), `BE-002 auth.signOut`, `BE-003 auth.getSession` (session + admin identity/roles). Wire `LoginPage` to real submit/error mapping; no registration route/link; session restore; sign-out. Keep the dev-only preview fallback strictly behind `import.meta.env.DEV` + explicit `VITE_ENABLE_PREVIEW_SESSION=true` and clearly labelled; it must be unreachable in production builds and removed once live BE-003 is verified.
3. **Forward migration** `supabase/migrations/<timestamp>_admin_roles.sql`:
   - Admin role model (text check or enum): `super_admin, product_admin, vendor_admin, order_admin, finance_admin, support_admin, logistics_admin, chinese_manager`; accountant treated as finance alias in code/RPC.
   - `orbid_admin_role_assignments` (user_id → role, granted_by, created_at, revoked_at; one active role set per user; audit).
   - `SECURITY DEFINER` helpers with fixed `search_path`: `has_admin_role(uid, role)`, `get_my_admin_roles()`; preserve/extend `is_orbid_admin()` so existing `orbid_profiles.is_admin = true` users map to **super_admin** without breaking current Orbid policies.
   - Admin account management RPCs for BE-170 list, BE-171 create, BE-172 update role, BE-173 enable/disable — super-admin guarded, audited, no self-lockout of the last super admin.
   - Permission matrix BE-174: server function/RLS consistent with `ROLE_META` section scopes in `src/lib/types.ts`; Finance/Chinese withdrawal operations enforce BE-086/BE-087/BE-117 separation (operations forwards; Chinese manager approves).
   - RLS/revoke grants following the existing Orbid security style; no public execute on admin RPCs.
4. **Store/UI wiring:** real session + server roles drive route guards and `DeniedState`; remove the client role selector in live mode; keep module data on the unavailable adapter (M3+) but auth/roles are real. C1-F03 (mapping BE-010/BE-180 snapshot data into the store) is data wiring and stays with M3 — do not expand M2 into module CRUD.
5. **Verification:** `npm run typecheck`, `npm run build`; static SQL/RLS self-review; update `docs/M2_REVIEW.md` with changed files, migration order, reproducible commands/results, and evidence. If an authorized Supabase dev/staging target or local Supabase stack + env is available: real login, no-registration, session restore/sign-out, wrong-role server 403 with no data change, admin account/role RPC checks, RLS verification, browser evidence. If not, mark live verification **BLOCKED** with the exact missing prerequisite (env keys + authorized migration target) and do not claim live auth passed.
6. Stop for independent review. The builder cannot approve its own work.

## Acceptance checks

- No registration UI/route; login-only; invalid credentials show mapped errors; no session is fabricated when env is absent.
- Existing Orbid admin (`is_admin=true`) retains super-admin-equivalent access; new role assignments work and are audited.
- A role without a section is denied **server-side** (RPC/RLS), not only hidden in the sidebar; a denied mutation leaves protected data unchanged.
- Migration is forward-only, does not edit Orbid migrations, and applies cleanly to an authorized target (or is statically reviewed + explicitly BLOCKED live).
- No secrets in git/docs; Orbid root `git status` unchanged apart from its two pre-existing untracked items.
- `docs/M2_REVIEW.md` records commands, results, skipped/blocked checks, risks and rollback.

Report path: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M2_REVIEW.md`.
