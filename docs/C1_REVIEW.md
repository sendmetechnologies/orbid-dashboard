# C1 Review — Builder Submission (Round 1)

**Phase:** C1 — Remove dummy data and define pure backend expectations
**Status:** Ready for independent review
**Project root:** `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`
**Base:** M1 round 3 working tree (independently accepted). Role note: implemented as builder under owner direction ("let's proceed"); independent review required and not self-granted.

## Change list

- **Deleted `src/data/mockData.ts`** (all dummy records). `src/lib/format.ts` provides `formatNaira`/`formatCount` with `—` for unknown values; `src/lib/snapshot.ts` provides `emptySnapshot()`.
- **`src/lib/types.ts`** — `MockStoreData` → `BackendSnapshot` (empty collections, `settings: SiteSettings | null`, `auditLog`).
- **New contract layer** — `src/lib/backend/contracts.ts` (typed `BackendAdapter`, `BackendResult`, `EXPECTATIONS` BE-001…BE-180 mapped to checklist IDs), `src/lib/backend/unavailable.ts` (every method returns `backend_not_connected` with its BE id), `src/lib/backend/index.ts`.
- **`src/state/store.tsx`** — removed the fake `update((draft)=>…)` mutation API; added `backend`, `attempt(label, BE-id, run)` (the only outcome reporter), `backendConnected` flag; session/role preview retained as navigation aids.
- **Pages (all 11 refactored):** Products, Vendors, Customers, Orders, Finance, Logistics, ChineseSellers, Promotions, Trust, Reports, Settings, Overview/PlatformActivity. Every action routes to a named BE expectation; every list renders an honest `EmptyState`/`Notice` naming its BE id; all metrics render `—` when unknown; hardcoded series (revenue, order health, sales trends, customer growth, abandoned carts, channel mix, best sellers, top vendors, courier rates, route charges, FAQ/policy/legal text, seeded settings values) removed; CSV Blob export fabrication removed (routes through BE-156).
- **`src/components/Layout.tsx` / `src/components/ui.tsx`** — shell copy says "Backend not connected · preview session" / "no data until backend wiring (BE-180)"; ConfirmModal subtitle no longer claims simulation.
- **`docs/BACKEND_EXPECTATIONS.md`** — full BE registry mapped to checklist IDs with read/mutation kinds, idempotency, audit and server-side authorization requirements.

## BE mapping summary (per module)

| Module | Reads | Mutations |
|---|---|---|
| Auth/roles | BE-003, BE-004 | BE-001 signIn, BE-002 signOut |
| Dashboard | BE-010, BE-011, BE-180 snapshot | — |
| Products | BE-020, BE-021, BE-030, BE-031 | BE-022–029, BE-032, BE-033 |
| Vendors | BE-040, BE-041, BE-047, BE-051, BE-052 | BE-042–046, BE-048–050, BE-053 |
| Customers | BE-060–062, BE-065 | BE-063, BE-064, BE-066–068 |
| Orders | BE-070, BE-071, BE-075, BE-078 | BE-072–074, BE-076, BE-077, BE-079 |
| Finance | BE-080–082, BE-085, BE-089, BE-091 | BE-083, BE-084, BE-086–088, BE-090 |
| Logistics | BE-100, BE-101, BE-105, BE-107 | BE-102–104, BE-106, BE-108 |
| Chinese Team Manager | BE-110, BE-113, BE-116 | BE-111, BE-112, BE-114, BE-115, BE-117 |
| Promotions | BE-120, BE-123, BE-126, BE-129, BE-132, BE-134, BE-136 | BE-121, BE-122, BE-124, BE-125, BE-127, BE-128, BE-130, BE-131, BE-133, BE-135, BE-137, BE-138 |
| Trust | BE-140, BE-142, BE-144 | BE-141, BE-143 |
| Reports | BE-150–155 | BE-156 export |
| Settings | BE-160, BE-163, BE-165, BE-168, BE-170, BE-174, BE-175 | BE-161, BE-162, BE-164, BE-166, BE-167, BE-169, BE-171–173, BE-176 |

## Commands and results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Exit 0 |
| Production build | `npm run build` | Exit 0 — `dist/index.html 0.55 kB`, CSS `43.31 kB` (gzip `8.35 kB`), JS `443.98 kB` (gzip `117.87 kB`) — smaller than M1 because the dummy dataset is gone |
| Static sweep | search for dummy names/IDs/metrics (`Adaeze`, `Lagos Loom`, `WD-9`, `SHP-6`, `₦184`, `12,480`), `update((draft`, `mockData`, `dummy`, `simulated` in `src/` | Only honest copy remains ("Preview session…", "backend expectation…"); no records, no fake-success paths |
| Browser verification | `node scripts/c1-browser-check.mjs` | **7 passed, 0 failed** — see evidence below |

## Browser evidence (`docs/evidence/C1/`)

`node scripts/c1-browser-check.mjs` against `http://127.0.0.1:5174` (Chromium 1260):

1. **sign in opens preview session** — empty login fields, fill credentials, enters Dashboard overview.
2. **all 55 pages render with no dummy records** — every sidebar route renders its heading; scanned rendered text for `Adaeze Okonkwo`, `Lagos Loom House`, `Chinedu Electronics`, `₦184,620,500`, `12,480`, `WD-901`, `SHP-601`, `PAY-8101`, `SUP-A418`, `Guangzhou Home Supplies`, `Shenzhen Digital Source` — none found.
3. **honest empty/unavailable states** — products, orders, payments, customer directory and withdrawals each render `.empty-state`/`.notice` panels naming their BE ids.
4. **mutation routes to named backend expectation** — New coupon → Create coupon reports toast: `Create coupon is not connected yet — BE-121 (see docs/BACKEND_EXPECTATIONS.md)`; no fabricated success.
5. **detail route shows honest unavailable state** — `#/order-detail?id=O-7781` renders not-available/BE-070/BE-071 state, no fake order.
6. **role scoping and denied route still work** — Product Admin sees 3 pages; `#/payments` renders the 403 outside-scope state.
7. **console clean** — no console/page errors.

Screenshot: `docs/evidence/C1/c1-overview-empty.png` (honest empty dashboard). `failure.png` is only written on failure; none expected.

Static sweep: no `../data/mockData` imports, no `update((draft` mutations, no dummy names/money/IDs in `src/`; remaining "preview" wording refers only to the local session/role navigation aid, which is removed with BE-001/BE-003/BE-004 in M2.

## Independent review (round 1): PASS

Independent agent re-ran typecheck/build (exit 0; sizes reproduced), the builder browser suite (7/7), its own Playwright role/403 checks (Chinese Team Manager 3 pages + Payments 403), static sweeps (0 mockData/update/dummy matches; 131 BE ids in registry, docs and adapter), and Orbid root integrity (only pre-existing untracked files). Verdict: **PASS — no blocking findings; C1 accepted.**

| Finding | Severity | Disposition |
|---|---|---|
| C1-F01 — returns approve/reject shared adapter result id (BE-076 hardcoded for both) | Low | **Fixed post-review:** `decideReturn` now returns BE-076 for approved and BE-077 for rejected; typecheck/build green. |
| C1-F02 — pre-filled create-form defaults/example placeholders | Low / advisory | **Owner decision: leave.** These are editable inputs/hints for new records, not saved data, metrics or success states; none match the deleted dummy dataset. |
| C1-F03 — startup snapshot loader ignores `result.data`; BE-180 aggregate has no stub method | Low / M2 residual | **Tracked for M2:** map BE-010/BE-180/individual reads into the store and remove the preview session/role selector when BE-001/BE-003/BE-004/BE-174 land. No C1 change required. |

Residual limitations (unchanged): no live backend/auth/DB (M2+); preview role selector is client-side navigation only, not authorization; runtime coverage is representative (55-route render + one mutation + detail/role checks), remaining actions verified by source inspection; Chromium 1260 only; no axe/keyboard/Firefox/WebKit audit. Dev server stopped after review.

## Honest-state design

- Unknown values render `—` (formatNaira/formatCount null fallback) with "pending backend — BE-xxx" detail; empty lists render `EmptyState` naming their BE id.
- Actions fire `attempt(...)`; the toast reads `<label> is not connected yet — BE-xxx (see docs/BACKEND_EXPECTATIONS.md)`. Nothing is mutated and nothing reports success.
- Detail routes with `?id=`/`?ref=` render "not available yet — BE-xxx" states.
- Preview session + role selector remain for local navigation only and say so; they disappear in M2 when BE-001/BE-003/BE-004 are wired.

## Skipped checks / known limitations

- No live backend, no Supabase calls, no migrations (by scope; M2+).
- Not every one of the 55 pages' action buttons is exercised by the browser check — representative actions across every module group plus full route rendering are covered; the full registry is in `docs/BACKEND_EXPECTATIONS.md`.
- Keyboard-only and axe audits still not run; Chromium 1260 only.
- The role selector is client-side preview scope, not authorization (documented; removed in M2).

## Rollback / cleanup

- New-project files only; `C:\Users\DEVI\Desktop\Projects\orbid` untouched. Rollback = revert the C1 working tree or delete the project folder; no shared state touched.
- Dev server stopped after verification.
