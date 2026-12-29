# Orbid Admin Dashboard — Roadmap

Updated: 2026-12-25
Status: C0, M1, C1, M2, M3, M4, M5, and M6 accepted; **M8 (final checklist reconciliation & local Git prep) Round 1 submitted** (`R01–R93` reconciled).

### Phase status

- **C0** — **Accepted** (planning records + decisions approved 2026-12-24).
- **M1** — **Accepted** (independent review PASS; owner-accepted 2026-12-25).
- **C1** — **Accepted** (dummy data removed; BE-001…BE-180 contracts; independent PASS; owner-accepted 2026-12-25).
- **M2** — **Accepted** (real Supabase auth + `202612250001_admin_roles.sql` applied to cloud `ldhhvbufltmstqxcsxpd` + live auth/RLS verified).
- **M3** — **Accepted** (direct-RLS verticals + KPIs/Reports/Settings RPCs wired).
- **M4** — **Accepted** (deployed admin write workflows: `admin_set_role`, `orbid_categories`, `set/remove_orbid_featured_product`, `decide_orbid_kyc_document`, `decide_orbid_capability_application`, `decide_seller_verification`, `decide_orbid_withdrawal`).
- **M5** — **Accepted** (remaining deployed write RPCs: `BE-088` payout completion, `BE-076/077` returns, `BE-079` disputes, `BE-141` review reports, `BE-125` ad campaigns, `M4-F01` role-switch revoke).
- **M6** — **Accepted** (`20261225110000_admin_dashboard_read_and_chinese_rpc.sql` applied to `ldhhvbufltmstqxcsxpd`, 13 RPCs live-verified 401 anon / 200 admin / denied non-admin, wired into `read-client.ts`/`write-client.ts`/`store.tsx`).
- **M7** — **Partially wired / Deferred** (`R54`/`R55`/`R57`/`R78` reads & campaign/featured writes wired; remaining M7 promotions/CMS writes stay on `unavailable.ts`).
- **M8** — **Accepted** (`R01–R93` reconciled, local Git repo initialized, `docs/M8_REVIEW.md`).
- **M9 (Phase 1)** — **Accepted** (role-scoped server guards `20261227120000_m9_role_scoped_admin_guards.sql`, `admin-manage-user` Edge Function `BE-171`/`BE-173`, multi-role UI & scoped data loading, preview mode removed, `docs/M9_REVIEW.md`).
- **M10 (Phase 2)** — **Accepted** (`20261227130000_m10_complete_admin_rpcs.sql` applied to `ldhhvbufltmstqxcsxpd` in 35/35 parts, 27/27 anon 401 + live role-scoped smoke checks PASS, full `read-client.ts`/`write-client.ts` + `BE-156` CSV export wired, `docs/M10_REVIEW.md`).
- **M11 (Phase 3)** — **Complete / Round 1 submitted** (live Playwright browser verification across unauthenticated, non-admin, all 8 roles, and multi-role union PASS with 0 `pageerror`s and 0 401/403 console errors on allowed pages; local commit on `master`, `docs/M11_REVIEW.md`).

## Project identity

- **Project:** Orbid Admin Dashboard — separate new project, not inside the Orbid marketplace root.
- **Absolute root:** `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`
- **Read-only source reference:** `C:\Users\DEVI\Desktop\Projects\orbid` (main @ `ddd14bf`)
- **Working protocol:** `C:\Users\DEVI\Desktop\Projects\my-work-taste.md`
- **Brief source:** owner message 2026-12-24: admin checklist (all modules below), admin-role matrix screenshot, and earlier direction: "start from login, no registration, dashboard, scoped power for different admins, supa-admin, accountants, support team dashboard, chinese team managers etc." First task: a one-time, straight, complete frontend design pass.
- **Evidence caveat:** Current-evidence/gap statements come from read-only inspection of the Orbid checkout at `ddd14bf` plus the 16 Dec inventory snapshot (`docs/Orbid-inventory.md`) and local migrations through `202612210008_automobiles.sql`. The live Supabase project was not inspected and local migration files do not certify what ran in the linked database. Confirm each backend object in a safe environment before relying on it.

## Decision status — APPROVED 2026-12-24

The owner approved all decisions D1–D4 and clarified scope:

- **D1 accepted:** reuse the same Supabase project and auth identity as Orbid.
- **D2 accepted:** new admin schema/migrations are forward migrations owned by `orbid-dashboard/supabase/migrations`; apply to shared Supabase only when explicitly authorized and never edit Orbid's historical migrations.
- **D3 accepted:** seven role names from the supplied matrix — Super Admin, Product Admin, Vendor Admin, Order Admin, Finance Admin, Customer Support Admin, Logistics Admin — plus **Chinese Team Manager** with this scope: manages Chinese sellers, approves Chinese sellers, and handles their payment/withdrawal approval flow. When a Chinese vendor submits a withdrawal, operations processes it and sends it to the Chinese Team Manager, who approves the withdrawal for that seller. **Accountant** is treated as a Finance Admin alias/subset unless the owner later separates it.
- **D4 accepted with clarified sequence:** the one-shot M1 design covers **frontend flow only using dummy data and simulated actions**. The owner then reviews the skeletal flow. A prerequisite phase **C1** removes the dummy data/simulation and prepares the frontend's pure backend expectations before any live backend wiring begins (M2 onward).

## Roles and authority

| Role | Responsibility |
|---|---|
| Owner | Product direction, priorities, business rules, permission decisions, release approval. |
| Reviewer / Coordinator | Maintains roadmap/progress/AGENTS; assigns one builder phase at a time; independently verifies; records verdict. |
| Builder | Implements assigned scope, preserves accepted work, tests, records evidence, stops for independent review. |

## Decisions still owned by the owner

Recommended options are shown first. Record low-risk assumptions openly; do not silently drop difficult items.

| ID | Decision | Recommended choice | Consequence / why | Blocks |
|---|---|---|---|---|
| D1 | Backend and identity target | Reuse the same Supabase project and auth identity as Orbid | Admins are existing auth users mapped to new admin-role records; one login source; no second auth system. Alternative: separate auth store, which would duplicate identity and admin account handling. | M2 (M1 can design around either) |
| D2 | Where new admin schema/migrations live | Forward migrations in `orbid-dashboard/supabase/migrations`, applied to the shared Supabase target only when explicitly authorized | Keeps `orbid` root untouched and preserves history; two repositories target one database, so migration ledger coordination and non-production application are required. Alternative: add migrations to `orbid`, which conflicts with the separate-project boundary unless owner explicitly re-scopes it. | M2 |
| D3 | Role catalog and permission matrix | Use the seven roles in the supplied image: **Super Admin**, **Product Admin**, **Vendor Admin**, **Order Admin**, **Finance Admin**, **Customer Support Admin**, **Logistics Admin**. Treat **Accountant** as an alias/subset of Finance Admin unless owner wants a distinct role. Define **Chinese Team Manager** scope with the owner. Confirm whether the screenshot hides additional roles below Logistics Admin. | Role allow-list per route/action; Super Admin sees all; domain roles get their module plus necessary read access; all enforced server-side. Exact scope boundaries are needed before implementation of role guards. | M2; exact role scopes affect M4–M7 |
| D4 | M1 design data mode | Design against real login (when env is configured) with clearly separated, read-only preview fixtures for completeness; no writes, no fake production records presented as live | Lets the one-shot design cover every module/state while keeping data honest; fixtures must be dev-only/labelled and never substitute for live data in production. Alternative: wire live data in M1, which slows the design-first pass. | M1 |

Low-risk operating assumptions (openly recorded, not blocking):
- Adopt Orbid/Oja brand tokens (`#101A33`, `#F2A93B`, `#F5F7FC`; Bricolage Grotesque + DM Sans) refined into a dense admin visual language; reuse Orbid brand assets from `orbid/public/brand/` by copying (not moving).
- Dashboard is login-only; no registration/signup path.
- No production deployment or production data changes are authorized by acceptance of this plan.
- The existing Orbid marketplace stays untouched.

## Phases overview

Dependency order: C0 → M1 → C1 → M2 → M3 → M4 → M5 → M6 → M7 → M8.

Change from supplied order: checklist is organized module-by-module. Roadmap leads with the owner's explicit design-first directive (M1), then the owner-approved dummy-removal/backend-expectations prerequisite (C1), then the authorization foundation (M2), then one read-only operations milestone (M3) so monitoring is visible early, then write workflows by domain dependency (M4 product/vendor → M5 order/customer/trust → M6 finance/logistics → M7 promotions/settings). Commission setting (`R21`) precedes finance commission calculations (`R41`); returns (`R36`) precedes refund execution (`R43`); product featuring (`R14`) links to promotion featuring (`R55`).

| Phase | Title | Purpose | Checklist IDs | Responsible | Prerequisite | Stopping point |
|---|---|---|---|---|---|---|
| C0 | Project baseline and decisions | Create root records; freeze prerequisites; validate backend gap inventory | R91 | Reviewer (owner decisions) | Owner checklist | Roadmap presented; D1–D4 answered — approved 2026-12-24 |
| M1 | Complete frontend design (one-shot) | Deliver the entire visual/admin experience in one straight pass using dummy data and simulated actions | R92, R93 (visual coverage of all R01–R90), R90 design | Builder → Reviewer | C0, D4 | Owner visual/skeletal-flow acceptance or correction round |
| C1 | Remove dummy data and define pure backend expectations | Replace simulated actions/data with an explicit backend contract/typed expectations and strip dummy data | R93 | Builder → Reviewer | M1 owner review | No dummy/simulated data left; backend contract mapped to every screen/action; typed adapters ready |
| M2 | Admin auth, roles and access foundation | Login-only entry; admin accounts; scoped permission model; server-side guards | R77, R79, R80, R81, R82, R83, R84, R85, R86, R87, R88, R89, R90 | Builder → Reviewer | C1, D1–D3 | Role matrix verified against live DB/policy behavior |
| M3 | Read-only dashboard, monitoring and analytics | All viewing/tracking/monitoring/reporting surfaces wired to authorized data | R01, R02, R03, R04, R05, R06, R13, R19, R20, R23, R24, R27, R30, R31, R34, R38, R39, R40, R44, R45, R47, R48, R50, R60, R65, R66, R67, R68, R69, R70, R71, R72 | Builder → Reviewer | M2 | Read-only evidence reconciled per ID; no write actions exposed |
| M4 | Product and vendor management workflows | Add/edit/moderate products; approve/suspend/edit vendors; commissions | R07, R08, R09, R10, R11, R12, R14, R15, R16, R17, R18, R21 | Builder → Reviewer | M2, M3 read surfaces | Product/Vendor Admin workflows verified end-to-end |
| M5 | Order, customer and trust workflows | Orders/fulfilment/returns; customer account actions; reviews/complaints/disputes | R22, R25, R26, R28, R29, R32, R33, R35, R36, R37, R61, R62, R63, R64 | Builder → Reviewer | M4 | Workflow evidence for each ID; refund execution handed to M6 |
| M6 | Finance and logistics operations | Commissions, withdrawals, refunds; delivery assignment/tracking/charges/confirmation | R41, R42, R43, R46, R49, R51, R52 | Builder → Reviewer | M5 (R36 return flow), M2 scopes | Finance/Logistics workflows verified; no money movement in production |
| M7 | Promotions, marketing and platform settings | Coupons/campaigns/features/flash sales/banners/notifications/referrals; content/settings/policies | R53, R54, R55, R56, R57, R58, R59, R73, R74, R75, R76, R78 | Builder → Reviewer | M6 | Every setting/workflow verified; audit trail confirmed |
| M8 | Acceptance, hardening and handover | Full regression, authorization/queries/security checks, docs, release readiness | R01–R93 reconciliation | Reviewer | M7 | Accepted local version; deployment decision left to owner |

## Phase details

### C0 — Project baseline and decisions
- **Purpose:** Establish the new project root and records; lock prerequisite decisions; validate the gap list against the live target when authorized.
- **Included:** Root scaffold for records; `AGENTS.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`; design/brand reference inventory; backend gap inventory; decisions D1–D4.
- **Exclusions:** Application code, Git history decisions, database changes, deployment.
- **Deliverables:** Planning records in `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`; recorded decisions.
- **Checks:** Records locate right paths and are usable by a stranger; no secrets; `orbid` root untouched (verify git state); decisions recorded.
- **Next phase needs:** D4 decision for M1 design data mode (D1–D3 needed by M2).

### M1 — Complete frontend design (one-shot)
- **Purpose:** Complete the entire admin frontend flow in one straight pass using dummy data and simulated actions: visual identity, component system, login-only entry, and every role/module surface.
- **Included:** Login screen with simulated sign-in (no registration link/flow); role-aware app shell/sidebar and role selection; all dashboard/module pages for R01–R90; tables, filters, detail/drawer/modal forms, empty/loading/error states, responsive layouts (360px, 768px, 1280px+); dummy records and simulated mutations held in memory; permission-aware navigation simplified through role switching for preview.
- **Exclusions:** Real admin write actions, new database schema, production deployment, real backend wiring; no live data dependency.
- **Deliverables:** Runnable frontend in `orbid-dashboard`; design tokens/components; route map; browser evidence (screenshots at multiple widths, console clean); `docs/M1_REVIEW.md`.
- **Checks:** Real browser exercise of simulated login, all routes, navigation, role switching, responsive widths, keyboard basics; no register route; simulated actions clearly remain client-only; no fake production claims; no full-screen loaders/splash screens.
- **Stopping point:** Owner walks the skeletal flow and accepts (or corrects); accepted baseline recorded.
- **Next phase needs:** Owner approval of skeletal flow and the list of dummy/simulated surfaces to convert.

### C1 — Remove dummy data and define pure backend expectations
- **Purpose:** Per owner direction, remove all dummy/simulated data and prepare the frontend for real backend integration with explicit expectations.
- **Included:** Inventory of every screen/state/action; typed data contracts (read models, mutations, role/scopes, error/edge states); replace in-memory dummy stores with explicit empty backend adapter interfaces; document required RPC/table/RLS expectations per checklist ID; remove dev-only simulation paths; ensure missing backend data renders honest empty/error states instead of fake values.
- **Exclusions:** Implementing/calling live backend, new database migrations, auth wiring (that belongs to M2+), production deployment.
- **Deliverables:** Contract/expectations doc mapped to R01–R92; typed adapter stubs without dummy data; UI still renders honestly with empty/unavailable states; browser check.
- **Checks:** Search proves no remaining dummy/simulated data; every action routes through a named backend expectation; no fabricated success; typecheck + build + real browser empty states.
- **Stopping point:** Independent PASS; owner approves backend expectations before M2.

### M2 — Admin auth, roles and access foundation
- **Purpose:** Make login-only, scoped admin access real and server-enforced.
- **Included:** Supabase auth login-only flow; admin account model; admin role schema and permission matrix; Super Admin/Product/Vendor/Order/Finance/Customer Support/Logistics/Chinese Team Manager(+Accountant resolution); role-aware route guards; user permissions and admin-account management; support for auditability required by later phases.
- **Exclusions:** Domain feature CRUD (M3+).
- **Deliverables:** Forward migrations (per D2), auth/RPC changes, admin UI for roles/accounts, automated authorization checks, evidence report.
- **Checks:** Authorized vs unauthorized control for every role; denied action leaves data unchanged; no client elevation; login-only; session boundaries; defensive failure paths.
- **Stopping point:** Independent review PASS on role matrix and auth; no next phase until accepted.
- **Next phase needs:** Verified role/permission RPCs and routes.

### M3 — Read-only dashboard, monitoring and analytics
- **Purpose:** Deliver all monitoring/viewing/reporting surfaces with real (or D4-approved) authorized data.
- **Included:** KPI dashboard; customer/vendor/product/order/finance/delivery/review monitoring; reports and exports; metrics calculations; filters/search/pagination; empty/error states; exports using existing helpers where applicable.
- **Exclusions:** Any mutation beyond export/logging (no approvals, no suspensions, no refunds, no assignment).
- **Deliverables:** Wired read surfaces; any needed admin read RPCs/RLS (forward migrations); evidence per ID; M3 review.
- **Checks:** Every metric matches source queries on seeded/known data; totals reconcile; exports open and contain expected columns; role scoping; allowed controls.
- **Stopping point:** Independent PASS; live read paths verified.
- **Next phase needs:** Stable read models/RPCs used by action phases.

### M4 — Product and vendor management workflows
- **Purpose:** Product/category operations and vendor onboarding/verification/management.
- **Included:** Admin product create/edit/images/remove/categories/subcategories/approve-reject/moderate/stock/feature; vendor registration & approval/verification/suspend/edit/commissions; vendor products read; complaints wired to M5.
- **Exclusions:** Customer/order mutating workflows; finance payout/refund execution.
- **Deliverables:** UI + server actions/RPCs/RLS with audit evidence; file upload path; negative and permission tests.
- **Checks:** Role restrictions (Product/Vendor/Finance interactions); approval state persistence; image upload/remove; prohibited product stays hidden after reload; commission changes recorded; audit trail.
- **Stopping point:** PASS with end-to-end verification for each ID.
- **Next phase needs:** Vendor/product state and audit hooks usable by trust/finance.

### M5 — Order, customer and trust workflows
- **Purpose:** Order processing, customer account assistance, reviews/complaints/disputes.
- **Included:** All orders view/process/status/cancel; returns & refunds request flow; disputes; customer profiles/suspension/assistance/purchase history; reviews moderation; complaint response/investigation.
- **Exclusions:** Actual refund payment execution (M6), financial settlement mutations.
- **Deliverables:** Mutating routes/RPCs with guardrails; audit records; UI flows; evidence per ID.
- **Checks:** Order transition validation; unauthorized/suspended account behavior; return/refund state machine; dispute resolution changes persisted; review removal/report handling; audit.
- **Stopping point:** PASS; R36 return state accepted before M6 refund execution.
- **Next phase needs:** Return/approval state ready for refund processing.

### M6 — Finance and logistics operations
- **Purpose:** Financial operations and delivery/logistics management.
- **Included:** Commission calculations, withdrawal decisions, approved refund processing, delivery assignment/personnel, delivery charges, delivery complaints, delivery confirmation; finance and logistics surfaces connected to M3 views.
- **Exclusions:** Production money movement, actual bank/card credentials changes, deploying to production.
- **Deliverables:** RPCs/RLS + UI with strong idempotency and role scoping; evidence; reconciliation checks.
- **Checks:** Two-person/duplicate request behavior, idempotency, one-time effects, role scoping, failed callback/error recovery; simulated vs real integration labelled; money totals match ledger; no double payout/refund.
- **Stopping point:** PASS; no live financial activation assumed.
- **Next phase needs:** Stable finance/delivery configuration surfaces for settings.

### M7 — Promotions, marketing and platform settings
- **Purpose:** Marketing controls and platform configuration.
- **Included:** Coupons, campaigns, featuring, flash sales, homepage banners/content, promotional notifications, referral programmes, FAQs/support details, policies/terms, website info, payment/delivery settings; permission management UI dependencies.
- **Exclusions:** Admin account/role foundation (M2); irrelevant deep content management beyond scope.
- **Deliverables:** Configuration/admin surfaces and server actions; audit; evidence.
- **Checks:** Coupon/campaign validity boundaries; banner/homepage reload persistence; notification send/avoid duplicates; referral config; settings updates safe; role scoping; site content changes reflected; audit.
- **Stopping point:** PASS; checklist R01–R92 reconciled.

### M8 — Acceptance, hardening and handover
- **Purpose:** Final independent review across all checklist IDs, regression and handover.
- **Included:** Full checklist reconciliation; security/authorization tests; failure/edge checks; documentation; known limitations; release-readiness notes.
- **Exclusions:** Production deployment without explicit owner authorization.
- **Deliverables:** Final review report; reconciled roadmap; progress checkpoint; handover notes.
- **Checks:** Every ID is verified with evidence, deferred with reason, or awaiting named decision; all previous findings resolved; browser + server checks.
- **Stopping point:** Local acceptance recorded; owner decides deployment.

## Checklist mapping

Evidence/gap legend: **exists** = backend/UI object identified in Orbid checkout; **partial** = some pieces exist, needs admin extension/verification; **gap** = no admin-relevant implementation identified. All gap/partial claims require live-environment verification before reliance.

### Dashboard (M3)

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R01 | View total sales and revenue | Partial — `get_platform_financial_summary`, `get_sales_trend` exist; new dashboard surface missing | M2 scopes | M3 | Dashboard totals match financial RPC on known dataset | **Wired (M3)** |
| R02 | Monitor number of registered customers | Partial — `get_customer_summary` exists; surface missing | M2 | M3 | Customer count matches `orbid_profiles`/summary source | **Wired (M3)** |
| R03 | Monitor registered vendors and sellers | Partial — seller performance RPC/profiles exist; registration status count gap | M2 | M3 | Vendor/seller counts and states match source | **Wired (M3)** |
| R04 | Track pending, completed and cancelled orders | Partial — order statuses exist; admin all-orders read path needs verification/extension | M2 | M3 | Counts by status match known fixtures; reload preserves | **Wired (M3)** |
| R05 | View daily, weekly and monthly transactions | Partial — sales-trend granularity and payment data exist; transaction feed admin view gap | M2 | M3 | Period totals match source queries; daily/weekly/monthly switch works | **Wired (M3)** |
| R06 | Monitor platform performance and activities | Partial — analytics/search/delivery summaries exist; consolidated activity view gap | M2 | M3 | Activity view shows verified events/periods | **Partial (M3 summaries wired; BE-011 audit feed deferred)** |

### Product Management (read items in M3; actions in M4)

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R07 | Add new products to the platform | Gap — seller `create_orbid_product` is seller-scoped; admin creation path not identified | M2 | M4 | Product Admin creates product; appears in list/store; audit recorded | **Deferred (seller-scoped in Orbid; BE-022 on `unavailable.ts`)** |
| R08 | Edit product names, descriptions and prices | Gap — product update RLS is seller-owned; admin edit RPC not identified | M2, R07 | M4 | Edited fields persist and are visible; audit recorded | **Deferred (seller-scoped in Orbid; BE-023 on `unavailable.ts`)** |
| R09 | Upload and remove product images | Partial — seller upload helper exists; admin authorization/removal gap | M2 | M4 | Upload appears in product; removal persists after reload | **Deferred (seller-scoped in Orbid; BE-024 on `unavailable.ts`)** |
| R10 | Create product categories and subcategories | Exists — `orbid_categories` with `parent_id`, RPC `upsert_orbid_category`, AdminDashboard categories tab | M2 | M4 | Create category/subcategory; list reflects; validation | **Wired (M3/M4)** |
| R11 | Approve or reject products uploaded by vendors | Gap — no admin product approval queue/status model identified; verify product status lifecycle | M2, R07 | M4 | Approve publishes, reject keeps hidden with reason; reload persists | **Deferred (no admin product approval RPC; BE-025/026 on `unavailable.ts`)** |
| R12 | Remove prohibited or misleading products | Gap — admin unpublish/moderation path not identified | M2 | M4 | Removed product cannot be bought; still auditable | **Deferred (no admin product removal RPC; BE-027/028 on `unavailable.ts`)** |
| R13 | Monitor product stock and availability | Partial — stock/variants/inventory movements exist; admin monitor surface gap | M2 | M3 | Low-stock/out-of-stock lists match source; role-scoped | **Wired (M3)** |
| R14 | Feature selected products on homepage | Exists — `set_orbid_featured_product` RPC + SearchDiscoveryAdmin pattern; new surface needed | M2 | M4 | Feature/unfeature persists on homepage; duplicate prevented | **Wired (M4)** |

### Vendor/Seller Management (read items in M3; actions in M4)

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R15 | Register and approve new vendors | Partial — seller signup/capability applications/KYC exist; admin-created vendor registration gap | M2 | M4 | Vendor registration/approval changes state and access correctly | **Partial (M4/M6 approve/reject wired; BE-042 register deferred)** |
| R16 | Verify seller information and documents | Exists — KYC queue/decisions, `seller_verifications`, `getKycReviewUrl` | M2 | M4 | Approve/reject document persists; status shown; audit | **Wired (M3/M4/M6)** |
| R17 | Suspend or deactivate vendor accounts | Partial — `set_orbid_storefront_status` exists; account/role suspension gap | M2 | M4 | Suspended vendor cannot sell; reactivation restores per rules | **Deferred (BE-045/046 on `unavailable.ts`)** |
| R18 | Edit vendor information | Gap — admin profile edit not identified; sensitive-field trigger/RLS must be respected | M2 | M4 | Edits persist; protected fields enforced; audit | **Deferred (BE-043 on `unavailable.ts`)** |
| R19 | Monitor vendor sales and performance | Exists — `get_seller_performance_admin` | M2 | M3 | Vendor performance rows match known data; filters work | **Wired (M3)** |
| R20 | View products uploaded by each vendor | Partial — products readable; per-vendor admin view surface gap | M2 | M3 | Vendor product list matches source; role-scoped | **Wired (M3)** |
| R21 | Set vendor commissions and platform charges | Partial — global config + commission catalogue/nodes exist; seller-specific overrides unverified | M2 | M4 | Commission change applies to new calculations and is audited | **Deferred (BE-044 on `unavailable.ts`)** |
| R22 | Handle complaints against vendors | Partial — disputes/support requests/review reports exist; unified admin complaint queue gap | M2, R16 | M5 | Complaint can be reviewed, responded to, resolved with audit | **Deferred (BE-052/053 on `unavailable.ts`)** |

### Customer Management

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R23 | View registered customers | Partial — profiles exist/public read; admin-filtered customer list gap | M2 | M3 | Customer list/search matches source; pagination | **Wired (M6)** |
| R24 | Access customer profiles and account information | Partial — own profile RPC only; admin private view gap | M2 | M3 | Profile view shows allowed fields; no restricted leak | **Wired (M6)** |
| R25 | Suspend or deactivate accounts when necessary | Gap — account suspension path not identified | M2 | M5 | Suspended user blocked from protected actions; can reactivate per policy | **Deferred (service-role auth/ban; BE-063/064 on `unavailable.ts`)** |
| R26 | Assist customers with account-related issues | Gap — support requests are service-role-only; admin support desk gap | M2 | M5 | Support agent opens request, adds response/state, audit recorded | **Partial (M6 `admin_respond_support_request` wired; BE-066 create deferred)** |
| R27 | Monitor customer activities and purchase history | Partial — orders/events exist; admin read path gap | M2 | M3 | History matches order/event source for fixture user | **Partial (M6 `admin_get_customer` orders wired; BE-062 feed deferred)** |
| R28 | Handle customer complaints | Gap — no admin support-request queue/response path | M2 | M5 | Complaint lifecycle from open to resolved persists; audit | **Wired (M6)** |
| R29 | Manage customer reviews and ratings | Partial — reviews + reports exist; moderation/hide path gap | M2 | M5 | Review moderation state persists; rating recalculation verified | **Wired (M5 `resolve_review_report`)** |

### Order Management

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R30 | View all customer orders | Partial — orders table exists; admin RLS/policy path needs verification/extension | M2 | M3 | Order list shows all orders; filters/search work | **Wired (M6)** |
| R31 | Track pending orders | Partial — status fields exist; admin query path gap | M2 | M3 | Pending queue matches source and updates per state | **Wired (M6)** |
| R32 | Confirm and process orders | Gap — seller-scoped acknowledge/dispatch; admin action needs new RPC | M2 | M5 | Order Admin confirm/process updates state and audit | **Deferred (seller-scoped in Orbid; BE-072 on `unavailable.ts`)** |
| R33 | Update order status | Gap — fulfilment RPC authorization not admin; verify/implement | M2, R32 | M5 | Valid transitions accepted, invalid rejected; reload persists | **Deferred (seller-scoped in Orbid; BE-073 on `unavailable.ts`)** |
| R34 | Monitor shipped and delivered orders | Partial — delivery/order state exists; admin monitoring path gap | M2 | M3 | Shipped/delivered lists match delivery records | **Wired (M6)** |
| R35 | Cancel orders where necessary | Partial — `cancel_orbid_order` exists; admin authorization/cascade verification | M2 | M5 | Cancellation releases funds per rules; prevents double cancel | **Deferred (BE-074 on `unavailable.ts`)** |
| R36 | Manage returns and refunds | Partial — return tables/RPCs exist; admin queue/RLS gap | M2 | M5 | Return request→inspect/resolve state persists; refund handoff recorded | **Wired (M5/M6)** |
| R37 | Resolve disputes between buyers | Partial — overlaps R64; `orbid_disputes` + `resolve_orbid_dispute`; admin access to verify | M2 | M5 | Dispute resolution persists and is audited (same workflow as R64) | **Wired (M5/M6)** |

### Payment and Financial Management

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R38 | Monitor incoming payments | Partial — `orbid_payments` admin view policy exists; new dashboard surface missing | M2 | M3 | Payment totals/list match source | **Wired (M3)** |
| R39 | View successful and failed transactions | Partial — payments admin read; wallet-transaction admin view gap | M2 | M3 | Failure/success filter matches known fixtures | **Wired (M3/M6)** |
| R40 | Monitor vendor payments and settlements | Partial — settlements participants-only policy; partner commissions admin read exists; vendor admin view gap | M2 | M3 | Settlement rows match source; statuses displayed | **Wired (M6)** |
| R41 | Calculate platform commissions | Partial — commission catalogue/RPCs and performance commission exist; admin calc surface/verification gap | M2, R21 | M6 | Commission calculation reconciles with catalogue/ledger | **Deferred (BE-084 on `unavailable.ts`)** |
| R42 | Manage withdrawal requests | Exists — withdrawals admin select/update + `decide_orbid_withdrawal`; surface needed | M2 | M6 | Approve/reject changes status; audit; idempotent decision | **Wired (M4/M5/M6)** |
| R43 | Process approved refunds | Partial — refund lifecycle RPCs exist; admin execution authorization to verify | M2, R36 | M6 | Approved refund executes once; failed path recoverable; ledger balanced | **Deferred (BE-089/090 on `unavailable.ts`; return refunds wired via R36)** |
| R44 | Generate financial reports | Exists — financial summary/reconciliation/report-export helpers; surface wired | M2 | M3 | Generated report matches source period; export logged | **Wired (M3)** |
| R45 | Monitor transaction history | Partial — wallet transactions own-only policy; admin history gap | M2 | M3 | History list matches source ledger for fixture | **Wired (M6)** |

### Delivery and Logistics Management

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R46 | Assign delivery personnel or logistics companies | Partial — courier fields and RPCs exist; admin assignment path gap/verify | M2 | M6 | Assignment persists; delivery shows assigned courier | **Deferred (BE-102 on `unavailable.ts`)** |
| R47 | Monitor ongoing deliveries | Partial — deliveries/events exist; admin RLS gap | M2 | M3 | Ongoing list matches delivery state | **Wired (M3)** |
| R48 | Track delivery status | Partial — status/events exist; admin view/update authorization verify | M2 | M3 | Status timeline matches events; no unauthorized mutation | **Partial (M3 read wired; BE-103 write deferred)** |
| R49 | Manage delivery charges | Partial — platform config/seller settings/SendMe fares exist; admin surface gap | M2 | M6 | Charge change applies to new quotes only; persistence | **Deferred (BE-105/106 on `unavailable.ts`)** |
| R50 | Monitor failed deliveries | Partial — issue fields exist; admin monitor gap | M2 | M3 | Failed list matches reported issues | **Wired (M3)** |
| R51 | Handle delivery complaints | Partial — support/delivery events exist; admin complaint workflow gap | M2 | M6 | Complaint acknowledged/resolved with audit | **Deferred (BE-107/108 on `unavailable.ts`)** |
| R52 | Confirm successful deliveries | Partial — buyer PIN RPC exists; admin override/confirm path gap/verify | M2 | M6 | Confirmation updates delivery and settlement per rules; audit | **Deferred (BE-103 on `unavailable.ts`)** |

### Promotions and Marketing (M7)

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R53 | Create discount codes and coupons | Exists — `orbid_coupons` admin ALL policy; admin UI gap | M2 | M7 | Coupon creates, applies at checkout per rules; invalid rejected | **Deferred (BE-120..122 on `unavailable.ts`)** |
| R54 | Set up promotional campaigns | Partial — ad campaigns + decisions exist; admin campaign creation scope verify/gap | M2 | M7 | Campaign setup persists; status/rejection works | **Partial (M5 `decide_ad_campaign` wired; BE-123/124 deferred)** |
| R55 | Feature products and vendors | Partial — overlaps R14; product featuring exists; vendor featuring gap | M2, R14 | M7 | Featured items persist and render; unfeature works | **Partial (M4 product featuring wired; BE-131 vendor deferred)** |
| R56 | Create flash sales | Gap — flash-sale model not identified | M2 | M7 | Flash sale with window/price applies only inside window | **Deferred (no flash-sale backend; BE-132/133 on `unavailable.ts`)** |
| R57 | Manage homepage banners | Exists — promo slides RPCs + HomepageAdmin; wire | M2 | M7 | Banner create/edit/reorder/delete persists; live reflecting rules | **Partial (M3 `orbid_promo_slides` read wired; BE-127/128 deferred)** |
| R58 | Send promotional notifications | Partial — announcements/notifications/email dispatch exist; admin promo fan-out surface gap | M2 | M7 | Promo notification sends once; opt-out respected; logged | **Deferred (BE-134/135 on `unavailable.ts`)** |
| R59 | Manage referral programmes | Partial — referral config/table exist; admin programme surface gap | M2 | M7 | Referral config change persists; rewards per rules | **Deferred (BE-136..138 on `unavailable.ts`)** |

### Reviews and Complaints (read M3; actions M5)

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R60 | Monitor customer reviews | Exists — reviews public read; admin surface gap | M2 | M3 | Review list/search matches source | **Deferred (`orbid_reviews` empty; BE-140 on `unavailable.ts`)** |
| R61 | Remove fake or abusive reviews | Partial — review reports + `resolve_review_report` exist; removal/hide path gap/verify | M2 | M5 | Abusive review hidden/removed; rating recalculated; audit | **Wired (M5 `resolve_review_report`)** |
| R62 | Respond to customer complaints | Gap — support-request admin queue/response absent; overlaps R28 | M2, R28 | M5 | Complaint response persists; customer sees status | **Wired (M6 `admin_respond_support_request`)** |
| R63 | Investigate reported vendors | Partial — reports/disputes/support data exist; admin investigation workflow gap | M2 | M5 | Investigation notes/outcome persist with audit | **Deferred (BE-142/143 on `unavailable.ts`)** |
| R64 | Resolve buyer-seller disputes | Partial — `resolve_orbid_dispute` exists; admin authorization verify; overlaps R37 | M2, R37 | M5 | Resolution outcome applied; parties see state; audit | **Wired (M5/M6)** |
| R65 | Monitor customer satisfaction | Partial — reviews/ratings/reputation data exist; satisfaction analytics gap | M2 | M3 | Satisfaction metrics match review data | **Deferred (BE-144 on `unavailable.ts`)** |

### Reports and Analytics (M3)

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R66 | Generate sales reports | Exists — sales trend + analytics; new surface | M2 | M3 | Report for chosen period matches source totals | **Wired (M3)** |
| R67 | Monitor best-selling products | Partial — category/seller product performance exist; admin best-seller RPC gap/verify | M2 | M3 | Ranking matches verifiable source query | **Wired (M3 `get_category_performance`)** |
| R68 | Identify top-performing vendors | Exists — `get_seller_performance_admin` | M2 | M3 | Ranking matches source; period filter works | **Wired (M3)** |
| R69 | Track customer growth | Exists — `get_customer_summary` | M2 | M3 | Growth series matches signup dates | **Wired (M3)** |
| R70 | Monitor abandoned carts | Gap — cart/checkout data exists; abandoned-cart query/report not identified | M2 | M3 | Abandoned cart count/value matches defined rule | **Deferred (no abandoned-cart RPC; BE-154 on `unavailable.ts`)** |
| R71 | Analyse revenue and commissions | Exists — financial summary + vendor commission data | M2 | M3 | Revenue/commission totals reconcile with ledger | **Wired (M3)** |
| R72 | Export reports for business decisions | Exists — CSV/Excel/export-log helpers; wire each report | M2 | M3 | Export downloads expected columns/rows; export logged | **Partial (M3 export log read wired; BE-156 export action deferred)** |

### Website and Platform Settings

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R73 | Manage homepage content | Exists — homepage section RPCs + HomepageAdmin; wire | M2 | M7 | Section changes persist and render per rules | **Deferred (BE-160..162 on `unavailable.ts`)** |
| R74 | Update website information | Gap — general site-info configuration model not identified | M2 | M7 | Site info update persists and appears where expected | **Deferred (BE-163/164 on `unavailable.ts`)** |
| R75 | Manage FAQs and customer support details | Gap — FAQ/support-contact admin model not identified | M2 | M7 | FAQ/support details edit persists and reflects | **Deferred (BE-165..167 on `unavailable.ts`)** |
| R76 | Set platform policies and terms | Gap — static legal docs; editable policy model not identified | M2 | M7 | Policy edits persist; public-facing version updates by rule | **Deferred (BE-168/169 on `unavailable.ts`)** |
| R77 | Manage user permissions | Gap — admin role/permission model absent; requires new schema/policy | D1–D3 | M2 | Admin can assign/revoke scoped roles; effective after reload | **Verified (M2/M4/M5 `admin_set_role`)** |
| R78 | Configure payment and delivery settings | Partial — platform config + delivery providers/sendme flag exist; safe admin surface gap | M2 | M7 | Setting changes persist; invalid values rejected; no live money config changes without scope | **Partial (M3 `get_orbid_finance_settings` & `get_orbid_commission_catalogue` wired; BE-176 deferred)** |
| R79 | Manage admin accounts and access | Gap — admin role/account management absent | D1–D3 | M2 | Super Admin creates/disables admin accounts and sees effective scope | **Partial (M2/M3/M4 `admin_list_role_assignments` & `admin_set_role` wired; BE-171/173 deferred to service-role)** |

### Admin roles, access and project constraints

| ID | Requested outcome | Current evidence or gap | Depends on | Phase | Observable acceptance check | Status |
|---|---|---|---|---|---|---|
| R80 | Scoped admin roles — not every admin sees everything | Gap — only `orbid_profiles.is_admin` boolean + `is_orbid_admin()` exist | D1–D3 | M2 | Each role sees/does only its allowed routes/actions; denied actions leave data unchanged | **Verified (M2/M6)** |
| R81 | Super Admin — full platform control | Gap — no role hierarchy; `is_admin` is all-or-nothing | D1–D3 | M2 | Super Admin has full allowed scope and can manage admins | **Verified (M2/M6)** |
| R82 | Product Admin — products and categories | Gap — role missing | D3 | M2 (surfaces M4) | Product Admin allowed product/category actions, denied others | **Verified (M2/M4)** |
| R83 | Vendor Admin — seller registration/verification | Gap — role missing | D3 | M2 (surfaces M4) | Vendor Admin scoped to vendor/KYC actions, denied others | **Verified (M2/M4)** |
| R84 | Order Admin — orders and fulfilment | Gap — role missing | D3 | M2 (surfaces M5) | Order Admin scoped to orders/returns, denied others | **Verified (M2/M6)** |
| R85 | Finance Admin — payments, refunds, settlements | Gap — role missing | D3 | M2 (surfaces M6) | Finance Admin scoped to finance, denied others | **Verified (M2/M6)** |
| R86 | Customer Support Admin — complaints/customer issues | Gap — role missing; support requests service-role-only | D3 | M2 (surfaces M5) | Support Admin scoped to customer/complaints, denied others | **Verified (M2/M6)** |
| R87 | Logistics Admin — deliveries and tracking | Gap — role missing | D3 | M2 (surfaces M6) | Logistics Admin scoped to delivery/lists, denied others | **Verified (M2/M3)** |
| R88 | Chinese Team Manager role (scope approved: manages/approves Chinese sellers; approves their withdrawals after operations processes the request and sends it to the manager) | Gap — not in schema; scope now defined by owner | D3 approved | M2 (surfaces M4/M6) | Scoped to Chinese sellers/approvals/withdrawal approval; denied other actions; withdrawal approval flow enforced | **Verified (M2/M6 `forward_orbid_withdrawal` + `decide_chinese_withdrawal`)** |
| R89 | Accountant role (approved: Finance Admin alias/subset) | Gap — resolved as Finance Admin scope unless owner separates later | D3 approved | M2 | Finance Admin scope covers accountant duties; no conflicting duplicate role | **Verified (M2/M4)** |
| R90 | Login-only entry, no registration | Partial — Orbid has login + registration to exclude; M1 simulates login; real auth in M2 | M1, M2 | M2 (design M1) | Login works; no registration route/link; signup unavailable | **Verified (M1/M2)** |
| R91 | New project separate from orbid root | In progress — root created with records; no code | — | C0 | `orbid-dashboard` exists; `orbid` git state remains unchanged | **Accepted (C0–M8)** |
| R92 | One-shot complete frontend design as first task | Verified — M1 round 3 (owner feedback: sidebar pages, no tabs, minimal login) PASS; owner-accepted 2026-12-25 | C0, D4 | M1 | Complete dummy-data flow reviewed in real browser across widths and roles; owner acceptance | **Accepted** |
| R93 | Remove dummy data and prepare pure backend expectations | C1 complete — dummy dataset deleted; BE-001…BE-180 contracts + unavailable adapter; honest empty states; independent PASS; owner-accepted 2026-12-25 | M1 accepted | C1 | No dummy/simulated data remains; every action routes through a named backend expectation; `docs/BACKEND_EXPECTATIONS.md` | **Accepted** |

## Reconciliation rule

Every ID must end as one of: verified with evidence, explicitly deferred with a reason, or awaiting a named decision. Later additions get new IDs (R93+) and are never renumbered against accepted work.

- [ ] Verify R6 migration against live schema and test actual email callbacks before release. See R6_REVIEW.md.
