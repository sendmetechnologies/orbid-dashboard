BUILDER ASSIGNMENT — C1 Remove dummy data and define pure backend expectations, round 1
Work in C:\Users\DEVI\Desktop\Projects\orbid-dashboard (no Git repo; accepted baseline is the M1 round 3 working tree).
Read in order:
1. C:\Users\DEVI\Desktop\Projects\my-work-taste.md
2. C:\Users\DEVI\Desktop\Projects\orbid-dashboard\AGENTS.md
3. C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md (C1 scope and R93)
4. C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROUTE_MAP.md
5. C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M1_REVIEW.md (accepted M1 design)
Preserve: the accepted M1 visual design, the 55-page sidebar structure, the minimal login page, the dashboard naming rule, and the owner's navigation rule (no inline tabs; page views live in the sidebar).
Exclude: live backend wiring, real Supabase calls, new database migrations, real auth (all M2+), production deployment.

Deliver: remove every dummy record and every simulated mutation; prepare the frontend's pure backend expectations (R93).
Requirements
1. Delete `src/data/mockData.ts`. Replace `MockStoreData` with a `BackendSnapshot` whose collections are empty and `settings` nullable.
2. Define typed backend contracts in `src/lib/backend/contracts.ts` (read models, mutation inputs/outputs, role/scopes, error shape `BackendResult`, `EXPECTATIONS` BE-001…BE-180 mapped to checklist IDs) and an `unavailable` adapter implementation that returns a named expectation failure for every method.
3. Route every action through `attempt(label, BE-id, () => backend.<module>.<method>(…))`; `attempt` is the only thing that reports outcomes. No local fake success toasts, no `update((draft)=>…)` mutations, no fabricated refund/record creation.
4. Every list renders an honest empty/unavailable `EmptyState`/`Notice` naming its BE id; every metric renders `—`/unknown instead of invented numbers; hardcoded chart series and export fabrication are removed (export routes through BE-156).
5. Keep the preview session + role selector as navigation/permission aids for the unwired state, clearly labelled; they are removed in M2 with BE-001/BE-003/BE-004.
6. Write `docs/BACKEND_EXPECTATIONS.md` mapping every read/mutation to a BE id and checklist IDs, with idempotency/audit/authorization requirements.
7. Verify: `npm run typecheck`, `npm run build`, a browser check that (a) all 55 routes render honest empty/unavailable states, (b) no dummy names/metrics/records appear anywhere, (c) an action attempt toasts its BE id instead of success, (d) role scoping and denied routes still work, (e) no console errors.

Acceptance checks
- Grep/search finds no dummy records (names, money, IDs) and no `update((draft` mutations and no `mockData` import.
- Representative action on each module group reports `not connected — BE-…`; no success is ever fabricated.
- Detail pages with `?id=`/`?ref=` render honest unavailable states.
- Typecheck + build exit 0; browser verification evidence recorded in `docs/C1_REVIEW.md`.
Update `docs/C1_REVIEW.md` with the change list, BE mapping summary, commands + results, browser evidence and known limitations. Stop for independent review.
