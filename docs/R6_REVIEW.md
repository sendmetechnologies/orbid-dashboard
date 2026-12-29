# Admin invite review · 2026-12-29

Local only, awaiting independent review. Apply 20261229000100_admin_invite_entry.sql before releasing the frontend. Verify the deployed R3 list function signature and role helpers first. Shared Supabase access was denied, so no production changes or emails were made.

Passwordless admins complete setup before dashboard data loads. Existing invited accounts sign in. Acceptance is recorded per role on dashboard password creation or password login following the latest create_admin or promote_admin audit event. Historical invites remain pending until the next such entry. Legacy admin access is preserved.

From the dashboard root run node scripts/admin-invite-check.mjs with @electric-sql/pglite and playwright available on NODE_PATH and Edge installed. The test uses a disposable database, synthetic accounts, simulated Auth HTTP responses and the real dashboard and migration. Setup, refresh, navigation guard, mixed badges, existing login and direct landing passed. npm run build passed with a bundle size warning. Live email delivery and callbacks remain unverified.
