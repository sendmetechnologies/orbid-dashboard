# Orbid Admin — Frontend Route Map (M1 design preview)

Updated: 2026-12-24
Scope: M1 preview routes in `C:\Users\DEVI\Desktop\Projects\orbid-dashboard`. All data and actions are simulated on the client; this is not server-side authorization.

Navigation rule applied from owner feedback: **every separate data view is its own page, exposed in the sidebar**. No inline tabs switch page views. Record-level detail (customer profile, order detail, vendor products, shipment tracking) opens a dedicated page via the row action and is also reachable from its sidebar page.

## Routes by sidebar group

| Sidebar group | Hash route | Page / section | Checklist IDs | Allowed preview roles |
|---|---|---|---|---|
| Overview | `#/overview` | Dashboard overview | R01–R05 | Super Admin |
| Overview | `#/platform-activity` | Platform activity | R06 | Super Admin |
| Products | `#/product-catalogue` | Product catalogue | R07–R09, R13, R14 | Super Admin, Product Admin |
| Products | `#/product-approvals` | Product approvals | R11, R12 | Super Admin, Product Admin |
| Products | `#/categories` | Categories & subcategories | R10 | Super Admin, Product Admin |
| Vendors | `#/vendor-directory` | Vendor directory | R15, R17, R18, R21 | Super Admin, Vendor Admin |
| Vendors | `#/vendor-verification` | Vendor verification | R16 | Super Admin, Vendor Admin |
| Vendors | `#/vendor-complaints` | Vendor complaints | R22 | Super Admin, Vendor Admin |
| Vendors | `#/vendor-products` | Vendor products (`?id=V-###` detail) | R20 | Super Admin, Vendor Admin |
| Customers | `#/customer-directory` | Customer directory | R23 | Super Admin, Customer Support Admin |
| Customers | `#/customer-profiles` | Customer profiles (`?id=U-####` detail) | R24, R25, R27 | Super Admin, Customer Support Admin |
| Customers | `#/customer-support` | Customer support | R26, R28 | Super Admin, Customer Support Admin |
| Customers | `#/customer-activity` | Customer activity | R27 | Super Admin, Customer Support Admin |
| Orders | `#/orders` | All orders | R30, R31, R34 | Super Admin, Order Admin |
| Orders | `#/order-queue` | Order queue | R32 | Super Admin, Order Admin |
| Orders | `#/order-detail` | Order detail (`?id=O-####` detail) | R30, R33, R35 | Super Admin, Order Admin |
| Orders | `#/returns` | Returns & refunds | R36 | Super Admin, Order Admin |
| Orders | `#/disputes` | Order disputes | R37, R64 | Super Admin, Order Admin, Customer Support Admin |
| Finance | `#/payments` | Payments | R38 | Super Admin, Finance Admin |
| Finance | `#/transactions` | Transactions | R39, R45 | Super Admin, Finance Admin |
| Finance | `#/settlements` | Settlements & commissions | R40, R41 | Super Admin, Finance Admin |
| Finance | `#/withdrawals` | Withdrawal requests | R42, R88 | Super Admin, Finance Admin |
| Finance | `#/refunds` | Refunds | R43 | Super Admin, Finance Admin |
| Finance | `#/finance-reports` | Financial reports | R44 | Super Admin, Finance Admin |
| Logistics | `#/deliveries` | Deliveries | R46, R47, R48, R52 | Super Admin, Logistics Admin |
| Logistics | `#/shipment-tracking` | Shipment tracking (`?ref=SHP-###` detail) | R48 | Super Admin, Logistics Admin |
| Logistics | `#/failed-deliveries` | Failed deliveries | R50 | Super Admin, Logistics Admin |
| Logistics | `#/delivery-charges` | Delivery charges | R49 | Super Admin, Logistics Admin |
| Logistics | `#/delivery-complaints` | Delivery complaints | R51 | Super Admin, Logistics Admin |
| China sellers | `#/chinese-approvals` | Chinese seller approvals | R15, R88 | Super Admin, Chinese Team Manager |
| China sellers | `#/chinese-sellers` | Chinese sellers | R18, R20, R88 | Super Admin, Chinese Team Manager |
| China sellers | `#/chinese-withdrawals` | Chinese withdrawal approvals | R42, R88 | Super Admin, Chinese Team Manager |
| Promotions | `#/coupons` | Coupons | R53 | Super Admin |
| Promotions | `#/campaigns` | Campaigns | R54 | Super Admin |
| Promotions | `#/banners` | Homepage banners | R57 | Super Admin |
| Promotions | `#/features` | Featured products & vendors | R14, R55 | Super Admin |
| Promotions | `#/flash-sales` | Flash sales | R56 | Super Admin |
| Promotions | `#/notifications` | Promotional notifications | R58 | Super Admin |
| Promotions | `#/referrals` | Referral programme | R59 | Super Admin |
| Trust & safety | `#/reviews` | Customer reviews | R29, R60, R61 | Super Admin, Customer Support Admin |
| Trust & safety | `#/reported-vendors` | Reported vendors | R63 | Super Admin, Customer Support Admin |
| Trust & safety | `#/satisfaction` | Customer satisfaction | R65 | Super Admin, Customer Support Admin |
| Reports | `#/sales-report` | Sales report | R66, R72 | Super Admin, Finance Admin |
| Reports | `#/product-performance` | Best-selling products | R67, R72 | Super Admin, Finance Admin |
| Reports | `#/vendor-performance` | Top-performing vendors | R68, R72 | Super Admin, Finance Admin |
| Reports | `#/customer-growth` | Customer growth | R69, R72 | Super Admin, Finance Admin |
| Reports | `#/abandoned-carts` | Abandoned carts | R70, R72 | Super Admin, Finance Admin |
| Reports | `#/revenue-commissions` | Revenue & commissions | R71, R72 | Super Admin, Finance Admin |
| Settings | `#/homepage-content` | Homepage content | R73 | Super Admin |
| Settings | `#/site-info` | Site information | R74 | Super Admin |
| Settings | `#/faqs` | FAQs & support details | R75 | Super Admin |
| Settings | `#/policies` | Policies & terms | R76 | Super Admin |
| Settings | `#/admin-accounts` | Admin accounts | R79 | Super Admin |
| Settings | `#/permissions` | Role permissions | R77, R80–R89 | Super Admin |
| Settings | `#/payment-settings` | Payment & delivery settings | R78 | Super Admin |
| (entry) | `#/login` | Login — Orbid logo + form only | R90 | Unauthenticated; no registration route |

## Behavior

- Signed-out users on any hash route stay on `#/login`. The login page contains only the Orbid logo and the login form: no dashboard copy, marketing copy, preview notes or registration path.
- UI copy says **dashboard**, never “console”.
- Sidebar has 12 collapsible groups and 55 page buttons for Super Admin. The group containing the current page auto-expands.
- Inline tab controls do not switch page views anywhere (`role=tab` is unused).
- Record-level data views are dedicated pages:
  - `#/customer-profiles?id=U-9001` opens Adaeze Okonkwo's profile page.
  - `#/order-detail?id=O-7781` opens ORD-7781's order detail page.
  - `#/vendor-products?id=V-201` opens Lagos Loom House's product catalogue page.
  - `#/shipment-tracking?ref=SHP-601` opens SHP-601's tracking page.
  - Each also has a sidebar entry listing the candidates.
- Modals remain only for actions and confirmations (add/edit forms, approve/reject with a note, destructive/financial confirmations), not for page views.
- Direct access to a section outside the selected preview role renders `DeniedState` (403) and keeps its URL on reload; unknown signed-in hashes normalise to the first allowed page.
- Topbar role selector (`Preview role`) switches between the eight roles for design review only; it is not an authorization control. Real authorization is M2.
- Accountant is an alias/subset of Finance Admin (finance + reports pages).
- Chinese Team Manager flow: Finance Admin processes a submitted Chinese vendor withdrawal and forwards it (`submitted` → `forwarded`); only Chinese Team Manager sees the approve/reject action on `#/chinese-withdrawals` (`forwarded` → `approved` / `rejected`).
- Mobile/tablet (≤1024px): sidebar is a drawer opened from the topbar menu button, closes on nav selection, Close button, scrim tap, or Escape.
