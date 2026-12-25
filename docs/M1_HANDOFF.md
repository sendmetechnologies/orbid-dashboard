BUILDER ASSIGNMENT — M1 Complete frontend design (one-shot), round 1
Work in C:\Users\DEVI\Desktop\Projects\orbid-dashboard (new project; no Git branch yet; baseline is the planning records only).
Read in order:
1. C:\Users\DEVI\Desktop\Projects\my-work-taste.md
2. C:\Users\DEVI\Desktop\Projects\orbid-dashboard\AGENTS.md
3. C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\ROADMAP.md
4. C:\Users\DEVI\Desktop\Projects\orbid\docs\DESIGN_TOKENS.md (brand reference)
5. C:\Users\DEVI\Desktop\Projects\orbid\src\styles.css (reference only for palette/typography conventions)
Preserve: the separate project boundary; nothing in C:\Users\DEVI\Desktop\Projects\orbid may be modified. Preserve the approved brand identity and all existing local records.

Deliver: a complete, runnable admin dashboard frontend flow in one straight pass, using only dummy data and simulated actions, covering checklist IDs R01–R90 and role scoping R80–R89 for R92.
Prerequisites already verified: Orbid source inspected read-only (main @ ddd14bf); decisions approved 2026-12-24 — D1 shared Supabase/auth target; D2 forward migrations in dashboard repo; D3 role matrix: Super Admin, Product Admin, Vendor Admin, Order Admin, Finance Admin, Customer Support Admin, Logistics Admin, plus Chinese Team Manager (manages/approves Chinese sellers; operations processes a Chinese vendor withdrawal and forwards it to the manager, who approves the withdrawal for the seller); Accountant = Finance Admin alias/subset; D4 M1 is dummy-data/simulated frontend flow only, followed by C1 dummy removal and backend expectations.
Decisions already made: login-only entry (no registration); dark brand-refined product UI using Orbid/Oja identity (navy/gold, Bricolage Grotesque + DM Sans, no glow/particles); content renders immediately with no splash/full-screen loader; role switching is a clearly labelled design-preview control only, never a security claim.

Implement in this order
1. Scaffold the project: Vite + React + TypeScript in the new root; CSS token system; copy brand assets (do not move); fonts loaded reliably; package scripts for dev/typecheck/build.
2. Build the simulated login-only screen (no registration path) and the authenticated admin shell: sidebar/topbar, section navigation, breadcrumb/title, role preview selector, dummy notice, user menu/sign out, responsive drawer behavior.
3. Build the shared product-UI primitives: tables, filters/search, status badges, metric tiles/panels, buttons, inputs, tabs, drawers/modals, toasts, pagination, empty/loading/error states, and small visual charts without external chart dependencies.
4. Build all module surfaces with realistic dummy data and simulated mutations in memory for:
   - Dashboard overview (sales/revenue, customers, vendors, pending/completed/cancelled orders, daily/weekly/monthly transactions, platform activity)
   - Products (add/edit/images/categories & subcategories/approve-reject/remove/stock/feature)
   - Vendors/Sellers (register/approve, verify documents, suspend/reactivate, edit, performance, products by vendor, commission setting, complaints)
   - Customers (list, profile/account info, suspend/reactivate, assist/support, activity & purchase history, reviews/ratings)
   - Orders (all orders, pending queue, confirm/process, status transitions, shipped/delivered, cancel, returns/refunds, disputes)
   - Finance (incoming payments, success/failed transactions, vendor settlements, commission calculation, withdrawals with Chinese Team Manager approval step, refunds, financial reports, transaction history; include accountant/Finance Admin surfaces)
   - Delivery & Logistics (assign courier/logistics, ongoing deliveries, tracking, delivery charges, failed deliveries, complaints, confirm delivery)
   - Promotions & Marketing (coupons, campaigns, featuring products/vendors, flash sales, homepage banners, promotional notifications, referral programmes)
   - Reviews & Complaints (review monitoring, remove/hide abusive reviews, complaint responses, reported vendors investigation, buyer-seller disputes, satisfaction)
   - Reports & Analytics (sales/best sellers/top vendors/customer growth/abandoned carts/revenue & commissions/export)
   - Website & Settings (homepage content, site info, FAQs/support details, policies/terms, user permissions, payment & delivery settings, admin accounts & access)
   - Chinese Team Manager workspace: Chinese sellers queue, seller approvals, withdrawal requests forwarded by operations with approve/reject action.
5. Enforce role-scoped navigation and route behavior in the mock session: each role sees only its allowed sections; unauthorized route shows a clear denied state (design preview only). Include a role preview selector so Super Admin/owner can inspect every role flow.
6. Build states and edge cases: empty lists, error panel, loading skeleton only for real simulated async if any, overflow/long text, disabled controls, confirmation on destructive/financial actions, no dead links. No fabricated success claims — original owner flow wording: simulated actions must remain clearly dummy/preview.
7. Verify in a real browser at multiple viewports (360, 768, 1280+) for login, each role switching, all module routes, key modals/actions, console clean; capture evidence.

Preserve: Orbid brand palette/fonts; Orbid root untouched; existing records in this dashboard root.
Exclude: real Supabase auth/DB wiring, new database schema, production deployment, payment/refund actual money movement, registration routes, real customer data, any destructive DB operation.
Acceptance checks
- Login screen opens first, rejects empty/invalid form, signs in with dummy credentials, no registration link/route anywhere.
- Super Admin sees all checklist module surfaces; each scoped role shows only its modules and denied routes clearly; Chinese Team Manager sees Chinese sellers/approvals/withdrawals flow.
- Every checklist item R01–R90 has a visible, operable design surface (or is clearly represented within a module), with realistic dummy records and simulated mutations persisting in memory for the session.
- Responsive layouts adapt structure at 360/768/1280+; keyboard focus visible; tables scroll/overflow correctly.
- Real browser verification evidence recorded in C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M1_REVIEW.md, including widths, routes, console status and known limitations.
- No external secrets or real data; no full-screen loader/splash; no broken console errors.

Run in a safe local environment:
- npm install (if dependencies added)
- npm run typecheck (tsc --noEmit or equivalent)
- npm run build
- npm run dev and browser verification (Playwright or equivalent local browser; stop any dev server when done)
Update C:\Users\DEVI\Desktop\Projects\orbid-dashboard\docs\M1_REVIEW.md with version/change list, routes covered, commands + results, browser evidence, skipped checks, known limitations, dummy/simulation inventory.
Return: version/change list, remaining risks, skipped checks. Stop for independent review.
