# M1 Review — Builder Submission (Round 1)

**Phase:** M1 — Complete frontend design (one-shot)
**Status:** Independently reviewed **PASS** round 2 (2026-12-24, recorded in `docs/PROGRESS.md`); owner skeletal walkthrough pending.
**Project root:** `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`
**Base:** Planning records + owner approvals (2026-12-24). No Git repository initialized yet; this is the first implementation submission, so the accepted code baseline is empty.
**Role note:** Implemented as builder under owner direction. Reviewer approval is required and was not self-granted.

## Change list

- **Project scaffold:** `package.json` (Vite + React + TypeScript + lucide-react), `tsconfig.json`, `vite.config.ts` (port 5174), `index.html`, `src/vite-env.d.ts`, `src/main.tsx`.
- **Brand/assets copied (not moved):** `public/brand/*` and `public/fonts/{bricolage-latin*,dm-sans-latin*}` from read-only Orbid checkout.
- **Design/tokens:** `src/styles.css` — dark Orbid-refined operations theme using OKLCH tokens, Bricolage Grotesque + DM Sans, responsive breakpoints, focus-visible states, reduced-motion handling.
- **Design system artifacts (skill-required):** `.commandcode/design/design-system.md`, `.commandcode/design/design-system.html`.
- **Data/types/state:** `src/lib/types.ts`, `src/data/mockData.ts` (all dummy records), `src/state/store.tsx` (in-memory mutations, simulated login/role preview, toast stack, hash route state).
- **Shell and primitives:** `src/components/Layout.tsx` (sidebar, topbar, role preview switcher, denied state, toasts), `src/components/ui.tsx` (buttons, panels, tabs, search, tables styles, badges, inputs, modals with focus trap, stat cards, bar/trend charts, progress, empty state, stars, notices).
- **Pages (12 modules):**
  - `OverviewPage.tsx` — R01–R06
  - `ProductsPage.tsx` — R07–R14
  - `VendorsPage.tsx` — R15–R22
  - `CustomersPage.tsx` — R23–R29
  - `OrdersPage.tsx` — R30–R37
  - `FinancePage.tsx` — R38–R45
  - `LogisticsPage.tsx` — R46–R52
  - `PromotionsPage.tsx` — R53–R59
  - `TrustPage.tsx` — R60–R65
  - `ReportsPage.tsx` — R66–R72
  - `SettingsPage.tsx` — R73–R79
  - `ChineseSellersPage.tsx` — R88 (plus R42 Chinese withdrawal step)
  - `LoginPage.tsx` — R90 design
- **Verification script:** `scripts/m1-browser-check.mjs` (Playwright, real Chromium).
- **Route map deliverable:** `docs/ROUTE_MAP.md`.
- **Evidence:** `docs/evidence/M1/*.png` (screenshots listed below).

## Dummy and simulation inventory

- All records live in `src/data/mockData.ts`; every mutation runs through `store.tsx` `update()` using a cloned in-memory object; reloading loses changes.
- Sign-in accepts any valid email and 6+ character password (pre-filled preview credentials); session stored in `sessionStorage` for the preview tab only.
- Role preview selector in the topbar is a design-preview control, not authorization; route scope is enforced only in the preview UI (denied state).
- Actions such as product approval/removal, vendor approve/suspend, order status updates, return approval (queues a refund record), refund processing, withdrawal approval/forwarding, Chinese Team Manager approval, delivery assignment/status, coupon/banner/campaign/flash-sale/notification/referral changes, policy/setting changes, admin account changes are all simulated in memory with toast + audit log entries.
- Reports CSV export downloads the dummy rows via browser Blob; no external call.
- No localStorage/sessionStorage customer data, no Supabase, no network calls, no secrets.

## Commands and results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Exit 0 |
| Production build | `npm run build` | Exit 0 — `dist/index.html 0.57 kB`, CSS `43.42 kB` (gzip `8.35 kB`), JS `460.80 kB` (gzip `123.22 kB`) |
| Browser verification | `node scripts/m1-browser-check.mjs` | **16 checks passed, 0 failed**; console clean |
| Design check | `node "<design skill>/scripts/check.mjs" C:\Users\DEVI\Desktop\Projects\orbid-dashboard` | **0 FAIL, 1 WARN** (intentional circular status dots flagged as pill-radius reflex). Warnings: contrast/APCA cleaned in round; circle dots kept as deliberate status vocabulary. Note: checker does not read TSX class styles. |

## Browser verification evidence (`scripts/m1-browser-check.mjs`, Chromium 1260)

Passed checks:
1. Login-only screen, no registration link/copy.
2. Simulated sign-in enters overview as Super Admin.
3. Super Admin navigation has 12 sections.
4. All 12 module routes render non-empty content with matching headings.
5. No horizontal overflow at 1280px across all 12 sections.
6. Product approve simulated action (`4 -> 3` pending).
7. Product add modal adds a row to the catalogue.
8. Finance Admin processes/forwards Chinese withdrawal `WD-901`.
9. Chinese Team Manager approves `WD-901` with a note.
10. Chinese Team Manager sees 1 nav section and is denied Finance.
11. Product Admin sees 1 nav section and is denied Settings.
12. 768px viewport: no horizontal overflow on overview.
13. 360px viewport: no horizontal overflow across 6 sections checked (overview, products, finance, chinese, orders, settings).
14. Mobile navigation drawer opens via menu button.
15. 360px login + overview: no horizontal overflow.
16. Console clean: no console errors or page errors.

Screenshots (`docs/evidence/M1/`): `login-1280.png`, `overview-1280.png`, `products-1280.png`, `finance-1280.png`, `chinese-1280.png`, `settings-1280.png`, `reports-1280.png`, `overview-768.png`, `overview-360.png`, `products-360.png`, `finance-360.png`, `mobile-nav-360.png`, `login-360.png`, `overview-mobile-360.png`.

## Real browser/manual observations

- Inspected screenshots visually: dark navy brand theme, visible white Orbid lockup, gold accent hierarchy, density and alignment acceptable.
- Fixed during builder round: sign-in hashchange race (stale closure), inverted logo asset, desktop-leaking mobile controls, toolbar select wrapping, muted/danger contrast tokens.

## Skipped checks / known limitations

- No live Supabase/auth/DB wiring — intentionally out of M1; planned M2+ after C1.
- Not every simulated action across all 12 modules is exercised by the automated script; representative flows and route/state coverage were verified. Full per-ID interaction evidence belongs to later milestones/C1 expectations.
- Keyboard navigation was partially inspected (focus-visible CSS, modal Escape/focus trap implementation) but not exhaustively walked with keyboard only.
- Automated accessibility audit (e.g. axe) not run; design check script skipped TSX class usage with a note.
- 360px horizontal overflow checked on 6 of 12 sections rather than all 12 at that width; desktop 1280 checked on all 12.
- Browser testing used Chromium 1260 via local executable; Firefox/WebKit not run.
- Screenshots are full-page captures; fixed toasts appear within some full-page captures because they were active at capture time.

## Rollback / cleanup

- New project only; no files in `C:\Users\DEVI\Desktop\Projects\orbid` modified. Orbid `git status` still shows only pre-existing untracked `docs/SELLER_CONTACT.md` and `supabase/.temp/cli-latest`.
- Rollback = delete `orbid-dashboard` implementation files or revert root; no shared state touched.
- Dev server task running for review; stop it after review (`kill_shell` by task ID).

---

## Round 2 correction submission (2026-12-24)

**Status:** Independently reviewed **PASS** round 2 (see `docs/PROGRESS.md`); all findings resolved.
**Prior independent verdict:** NEEDS FIX — F01 blocking; F02, F03, F04, F05, F06 non-blocking.

### Corrections applied

| Finding | Fix | Regression evidence |
|---|---|---|
| **F01 (High, blocking)** — mobile drawer scrim covered sidebar, nav taps hit scrim | `src/styles.css`: `.sidebar.is-open { z-index: 70 }` inside ≤1024px block (scrim stays 60, topbar 30) | `scripts/m1-browser-check.mjs`: open drawer at 360, assert `elementFromPoint` over nav is inside sidebar, real pointer tap on Products → hash `#/products`, heading Product management, drawer closed — **PASS** |
| **F05 (Info)** — drawer evidence captured mid-animation and only asserted class | Script waits 350ms after `.is-open` before capture; `mobile-nav-360.png` regenerated showing full navigation; regression asserts navigation result, close button, scrim tap, Escape | screenshot `docs/evidence/M1/mobile-nav-360.png`; 4 drawer regression checks PASS |
| **F02 (Low)** — reload lost current route / denied URLs silently rerouted | `src/state/store.tsx`: `initialSection()` derives section from `readHashRoute()` when signed in; mount effect normalises signed-in `#/login` (and signed-out non-login hashes); denied hashes keep URL and render `DeniedState` | Script PASS: signed-in reload on `#/reports` → Reports & analytics with hash `#/reports`; Product Admin reload on `#/settings` → 403 heading with hash `#/settings` |
| **F03 (Low)** — favicon referenced missing SVG | `index.html`: favicon switched to existing `/brand/open-ring-favicon-32.png` | Script PASS: fetch `/brand/open-ring-favicon-32.png` → 200 `image/png` |
| **F04 (Low)** — no route map deliverable | Added `docs/ROUTE_MAP.md` (hash route → page → checklist IDs → allowed roles, denied behavior, Chinese withdrawal path, mobile drawer behavior) | File exists and linked in this report |
| **F06 (Low)** — Escape did not close mobile drawer; menu lacked expanded state | `src/components/Layout.tsx`: Escape keydown closes open drawer; `.mobile-menu` now has `aria-expanded` and `aria-controls="app-sidebar"`; sidebar has `id="app-sidebar"` | Script PASS: open drawer → press Escape → `.sidebar.is-open` removed |

### Round 2 verification commands and results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Exit 0 |
| Production build | `npm run build` | Exit 0 — `dist/index.html 0.56 kB`, CSS `43.43 kB` (gzip `8.35 kB`), JS `461.27 kB` (gzip `123.33 kB`) |
| Browser regression | `node scripts/m1-browser-check.mjs` | **22 checks passed, 0 failed**; console clean |
| Design check | `node "C:\Users\DEVI\AppData\Local\Programs\Command Code\resources\app\node_modules\@commandcode\harness\dist\bundled\design\scripts\check.mjs" "C:\Users\DEVI\Desktop\Projects\orbid-dashboard"` | **0 FAIL, 1 WARN** (intentional circular status dots reflex); 63 OKLCH colors, 0 hex; TSX class styles not measured as noted |

Round 2 browser checks added to the previous 16:
1. signed-in reload preserves `#/reports`;
2. denied route reload keeps `#/settings` 403 for Product Admin;
3. mobile drawer nav pointer tap navigates and closes;
4. mobile drawer Close button closes;
5. mobile drawer scrim tap closes;
6. mobile drawer Escape closes;
7. favicon asset served as PNG.

### Changed files in round 2
- `src/styles.css` (z-index fix)
- `src/components/Layout.tsx` (drawer Escape/ARIA)
- `src/state/store.tsx` (initial route + hash normalization)
- `index.html` (favicon)
- `scripts/m1-browser-check.mjs` (regression checks + evidence timing)
- `docs/ROUTE_MAP.md` (new)
- `docs/M1_REVIEW.md` (this round)
- regenerated `docs/evidence/M1/*.png`

### Remaining limitations
Unchanged from round 1: preview-only auth/roles and in-memory dummy data by M1 design; C1 removes dummy data and defines pure backend expectations; Chromium 1260 only; full keyboard walkthrough and axe audit not run; 360 overflow checked on 6 sections (desktop checked on all 12). No Orbid root files modified; no secrets or network calls added.

---

## Round 3 — owner feedback correction (2026-12-24)

**Owner feedback received:** the design was good but lacked the true requirements: never use inline buttons/tabs for page views; any button that displays a separate data view must become its own page added to the sidebar; information was too clustered; rename “console” to “dashboard”; remove all information from the login page except the Orbid logo and the login form.

### Changes

| Feedback | Fix | Evidence |
|---|---|---|
| No inline buttons/tabs for page views | Removed every `Tabs`/tab strip and segmented page-view control. Each former tab is its own sidebar page. Reports period switching changed from segmented buttons to a `<select>`. | `node scripts/m1-browser-check.mjs` asserts `role="tab"`/`.tab` count is **0** on all 55 routes. |
| Separate data views become sidebar pages | 12 collapsible sidebar groups expose **55 page buttons**. Record-level views are dedicated pages with their own sidebar entries: `#/customer-profiles?id=U-9001`, `#/order-detail?id=O-7781`, `#/vendor-products?id=V-201`, `#/shipment-tracking?ref=SHP-601`. Row buttons navigate to those pages (verified no `.modal-layer` opens). Modals remain only for actions/confirmations. | PASS checks: sidebar page navigation (12 groups / 55 buttons); customer profile, order detail, vendor products, shipment tracking page navigations. |
| Information too clustered | Split every dense module into single-view pages (overview, platform activity, catalogue/approvals/categories, directory/verification/complaints/products, directory/profiles/support/activity, orders/queue/detail/returns/disputes, payments/transactions/settlements/withdrawals/refunds/reports, deliveries/tracking/failed/charges/complaints, chinese approvals/sellers/withdrawals, coupons/campaigns/banners/features/flash/notifications/referrals, reviews/reported/satisfaction, six report pages, seven settings pages). | All 55 routes render with expected headings and no 1280/360 overflow. |
| Rename console to dashboard | Sidebar subtitle now “Admin dashboard”; browser title “Orbid Admin — Dashboard”; all UI copy checked for the word “console”. | PASS check `dashboard naming — no console copy in UI`. |
| Minimal login | `LoginPage` now renders only the Orbid logo and the sign-in form (email, password, show/hide, submit). Removed brand narrative, feature list, edition label, preview-credentials box, legal footer, forgot-password link and all other copy. | PASS check `minimal login page — only Orbid logo + login form` with forbidden-word scan (console/dashboard/operations/preview/dummy/marketplace/register/sign up/create account) at 1280 and 360. |

### Round 3 verification commands and results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Exit 0 |
| Production build | `npm run build` | Exit 0 — `dist/index.html 0.55 kB`, CSS `44.20 kB` (gzip `8.46 kB`), JS `470.18 kB` (gzip `125.58 kB`) |
| Browser regression | `node scripts/m1-browser-check.mjs` | **23 checks passed, 0 failed**; console clean |
| Design check | `node "<design skill>/scripts/check.mjs" "C:\Users\DEVI\Desktop\Projects\orbid-dashboard"` | **0 FAIL, 1 WARN** (intentional circular status dots) |

### Round 3 independent review and post-review fixes

**Independent verdict: PASS** (4 non-blocking findings). All four were fixed before the owner walkthrough and the regression was rerun:

| Finding | Fix | Verification |
|---|---|---|
| R3-F01 (Low) — pre-filled demo credentials (`orbid-preview`) inside the login form | Login fields now start empty; only placeholders remain | Login DOM check + screenshot `login-1280.png`; browser script now types credentials before sign-in |
| R3-F02 (Low) — dead `Tabs`/`TabItem` component code and unused import remained | Removed `Tabs`/`TabItem` from `src/components/ui.tsx`, removed unused import in `ChineseSellersPage.tsx`, removed tab CSS from `src/styles.css`, updated design-system anti-references | `npm run typecheck` exit 0; browser scan asserts 0 tab nodes on 55 routes |
| R3-F03 (Low) — `mobile-nav-360.png` captured after drawer closed | Screenshot now taken while `.sidebar.is-open` is visible | `mobile-nav-360.png` shows the open grouped navigation |
| R3-F04 (Info) — withdrawals footer named the wrong approval page | Copy now points to the **Chinese withdrawal approvals** page | `FinancePage.tsx` footer text |

Post-fix results: `npm run typecheck` exit 0; `npm run build` exit 0 (CSS `43.31 kB` gzip `8.35 kB`, JS `470.16 kB` gzip `125.57 kB`); `node scripts/m1-browser-check.mjs` **23 PASS / 0 FAIL**; design check **0 FAIL / 1 WARN** (intentional circular dots).

Round 3 browser checks: minimal login (1280/360), sign-in, 12 sidebar groups / 55 page buttons, all 55 routes render with no tabs and no overflow at 1280 and 360, dedicated detail-page navigations for customer profile / order detail / vendor products / shipment tracking, Chinese withdrawal forward → manager approval, Chinese/Product role scoping and denied reload consistency, 768 overflow, mobile drawer group toggle + navigation + close/scrim/Escape, favicon, no console copy, console clean.

Evidence regenerated in `docs/evidence/M1/`: `login-1280.png`, `login-360.png`, `overview-1280.png`, `overview-768.png`, `overview-360.png`, `overview-mobile-360.png`, `product-catalogue-1280.png`, `product-catalogue-360.png`, `vendor-directory-1280.png`, `customer-profiles-1280.png`, `orders-1280.png`, `withdrawals-1280.png`, `withdrawals-360.png`, `chinese-withdrawals-1280.png`, `admin-accounts-1280.png`, `sales-report-1280.png`, `mobile-nav-360.png`.

### Changed files in round 3
- `src/lib/types.ts` — 55 page keys, 12 nav groups, new role→page scope maps.
- `src/lib/hash.ts` — hash query params for detail pages.
- `src/components/Layout.tsx` — collapsible grouped sidebar (55 page buttons), dashboard naming, ARIA group toggles.
- `src/App.tsx` — route map for 55 pages.
- `src/pages/LoginPage.tsx` — logo + form only.
- `src/pages/OverviewPage.tsx` — split into Dashboard overview + Platform activity; removed range toggles and inline navigation buttons.
- `src/pages/ProductsPage.tsx`, `VendorsPage.tsx`, `CustomersPage.tsx`, `OrdersPage.tsx`, `FinancePage.tsx`, `LogisticsPage.tsx`, `ChineseSellersPage.tsx`, `PromotionsPage.tsx`, `TrustPage.tsx`, `ReportsPage.tsx`, `SettingsPage.tsx` — split into per-view pages; removed tab strips; record detail views moved to dedicated routes.
- `src/styles.css` — grouped sidebar toggles, minimal login styles.
- `index.html` — title renamed to dashboard.
- `scripts/m1-browser-check.mjs` — rewritten for 55-page structure.
- `docs/ROUTE_MAP.md` — rewritten for 55 routes.

### Remaining limitations
Same as round 1/2: preview-only auth/roles and in-memory dummy data by M1 design (C1 removes dummy data and defines backend expectations); Chromium 1260 only; exhaustive keyboard-only and axe audits not run; role scope verified for Product Admin and Chinese Team Manager in automation (other roles mapped in `docs/ROUTE_MAP.md` and the permission matrix page); not every simulated action across all 55 pages is executed by the regression suite. No Orbid root files modified; no secrets or external network calls added.
