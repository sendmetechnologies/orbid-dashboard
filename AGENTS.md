# Orbid Admin Dashboard — Agent Guide

## Start here (checkpoint)

Updated: 2026-12-25

- **Project and absolute root:** Orbid Admin Dashboard — `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`
- **Current goal and checklist IDs:** Build the separate admin dashboard for Orbid — login-only entry, role-scoped admin access, and operator workflows for all checklist items `R01`–`R93` reconciled in `docs/ROADMAP.md`. C0–M10 accepted; M11 (Phase 3: live role-by-role browser verification & final commit) Round 1 submitted (`docs/M11_REVIEW.md`).
- **Working branch or version and outstanding local changes:** Local Git repository on `master` in `C:\Users\DEVI\Desktop\Projects\orbid-dashboard` (`sendmetechnologies` local config, `.gitignore` excluding `*.local`/`dist`/`node_modules`). Includes M1–M8 baseline + M9 role-scoped auth/Edge provisioning + M10 complete admin read/write RPCs + M11 live browser verification across all 8 roles + multi-role union.
- **Last accepted baseline / latest submission / latest reviewed version:** Accepted baselines: C0–M10 (all cloud migrations & `admin-manage-user` Edge Function applied and live-verified on `ldhhvbufltmstqxcsxpd`). Latest submission: M11 Round 1 (`docs/M11_REVIEW.md`).
- **Current phase, round, verdict and reason:** `M11 (Phase 3) — live role-by-role browser verification & final commit`, Round 1 submitted (`docs/M11_REVIEW.md`). Playwright verified unauthenticated redirect, non-admin login rejection, all 8 roles' exact sidebar counts + 403 `DeniedState` + zero `pageerror`s/401/403 console errors on allowed pages, and multi-role union (`vendor_admin` + `chinese_manager` = 7 pages). `npm run typecheck` & `npm run build` exit 0.
- **Decisions resolved 2026-12-24:** D1 shared Supabase/auth; D2 forward migrations in dashboard repo; D3 role matrix + Chinese Team Manager scope (manages/approves Chinese sellers; approves their withdrawals after operations processes and forwards to them) and Accountant = Finance Admin alias/subset; D4 M1 is dummy-data/simulated frontend flow only, followed by C1 to remove dummy data and define pure backend expectations.
- **Evidence and absolute paths:**
- **START HERE — full session handover (2026-12-25):** `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\HANDOVER_2026-12-25.md` — exact paths, done/verified state, cloud/deployment targets, test accounts (ids only), blocked Orbid backend contracts, ordered remaining work, git/secret rules.
  - Working protocol: `C:\Users\DEVI\Desktop\Projects\my-work-taste.md`
  - Roadmap and checklist mapping: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md`
  - Route map: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROUTE_MAP.md`
  - Progress log: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\PROGRESS.md`
  - M1 assignment: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M1_HANDOFF.md`
  - M1 builder report (round 1 + round 2): `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M1_REVIEW.md`
  - C1 builder report + independent PASS: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\C1_REVIEW.md`
  - Backend expectations contract: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\BACKEND_EXPECTATIONS.md`
  - M2 assignment: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M2_HANDOFF.md`
  - Evidence screenshots: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\evidence\M1\`, `...\evidence\C1\`
  - Design system: `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\.commandcode\design\design-system.md` and `design-system.html`
  - Read-only source project: `C:\Users\DEVI\Desktop\Projects\orbid` (entry docs: `AGENTS.md`, `README.md`; design: `docs\DESIGN_TOKENS.md`; role matrix: `docs\ROLE_PERMISSION_MATRIX.md`; technical inventory: `docs\Orbid-inventory.md`)
  - Source inspection baseline: `src\App.tsx`, `src\pages\AdminDashboardPage.tsx`, `src\lib\orbid-service.ts`, `src\pages\AuthPages.tsx`, `supabase\migrations\*` through `202612210008_automobiles.sql`. NOTE: read-only Orbid reference advanced to HEAD `052d736` with an uncommitted parallel Orbid product/C0 workstream (ProductCard/slug/Split-Share, Orbid AGENTS/PROGRESS/C0 docs); dashboard M2 did not modify Orbid auth/migrations/.env and the parallel worktree is not to be reverted.
- **Open findings, pending decisions and unverified checks:** C0–M6 closed. Deferred items (BE-171 admin invite, BE-173 auth disable, and remaining unbacked M7/settings/product/logistics writes) are explicitly documented in `docs/ROADMAP.md` and `docs/M8_REVIEW.md` and remain on honest `unavailable.ts` / empty states. Remaining design audits (axe/keyboard/Firefox/WebKit) remain non-blocking backlog.
- **Local state / deployed state / authorization limits:** Dashboard frontend local (`npm run typecheck` and `npm run build` exit 0); local Git repo initialized with initial commit; dev server stopped; no hosting deploy (`git push` / Vercel deferred to owner). M2 `202612250001_admin_roles.sql` and M6 `20261225110000_admin_dashboard_read_and_chinese_rpc.sql` are applied to cloud `ldhhvbufltmstqxcsxpd`.
- **Next responsible role and exactly one next action:** Independent reviewer verifies M8 (`docs/M8_REVIEW.md`) and records local acceptance; owner decides hosting/deployment and rotates the shared `sbp_` personal access token.

## Role boundaries

| Role | Responsibility |
|---|---|
| **Owner** | Product direction, priorities, business rules, role-permission decisions, release approval. |
| **Reviewer / Coordinator** | Maintains this guide and records; maps the checklist and dependencies; prepares one builder assignment at a time; independently verifies submitted work; records the verdict and next action. Does not silently approve its own work. |
| **Builder** | Implements only the assigned phase scope, preserves accepted work, tests, records evidence in the phase review file, and stops for independent review. |

The builder cannot approve its own work. The reviewer gives correction instructions and leaves implementation to the builder unless the owner explicitly reassigns it.

## Absolute paths and working conventions

- **This project:** `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`
- **Read-only source reference:** `C:\Users\DEVI\Desktop\Projects\orbid`
- **Working protocol:** `C:\Users\DEVI\Desktop\Projects\my-work-taste.md`
- **Branch policy:** Not yet defined for this new project. Do not split into parallel copies or worktrees without explicit owner direction.
- **Source integrity:** Do not modify files in `orbid` as part of dashboard work unless a later, explicitly scoped assignment requires it. Treat Orbid's historical migrations as immutable; any new schema changes are forward-only and must be authorized.
- **Security invariants:** No client-side role elevation. Authorization must be enforced server-side (RLS/RPCs), not just hidden in navigation. Never put secrets, credentials or customer data in prompts, logs or records. Real browser verification is required for UI work.
- **Design direction:** Start from the established Orbid/Oja brand language (navy `#101A33`, gold `#F2A93B`, canvas `#F5F7FC`, Bricolage Grotesque + DM Sans, rounded, restrained — no glow/particles). First task is a complete, one-shot frontend design pass (`M1`).
- **New project expectation:** Frontend design is delivered as the first task in one straight pass, then backend wiring is verified independently in later phases.
- **Records policy:** Keep the checkpoint above current at every handoff/decision; update the roadmap, progress log and phase files together. Preserve history in the progress log.

## Record links

- [Roadmap and checklist](docs/ROADMAP.md)
- [Progress log](docs/PROGRESS.md)
- Phase assignment/review files will be added as `docs/M<n>_HANDOFF.md` and `docs/M<n>_REVIEW.md` when the phase is assigned.

## Known source facts (for orientation)

- Orbid is a React 19 + Vite + TypeScript app using Supabase for auth, Postgres/RLS, RPCs and Edge Functions.
- Existing Orbid `/admin` is a single `AdminDashboardPage` gated by `verifyAdminAccess()` → RPC `is_orbid_admin()` → `orbid_profiles.is_admin = true`. There is no role table or staff-role hierarchy today.
- Orbid's existing admin UI covers categories, capability/KYC approvals, auctions/splits, referrals/coins config, search discovery, analytics, homepage, and monetization. Many checklist items require new admin RPCs/RLS or forward migrations.
- `orbid_support_requests` exists (migration `202612210004`) but is currently service-role-readable only — no admin read path.
- The dashboard must be login-only (no registration flow). Admin accounts and scoped permissions are a new foundation, not present in Orbid.

## Admin invite checkpoint · 2026-12-29
Local changes tested, awaiting independent review. See docs/R6_REVIEW.md for migration ordering, coverage and live verification limits.
