# M2 Remote Apply Runbook — Supabase CLI / Management API

Created: 2026-12-25
Owner authorization: owner will provide a Supabase access token and direct CLI/API login + apply of pending dashboard changes ("use token to login through cli and make all changes"). Token is used for the session only — never written to this repo, docs, logs or git. Clear `SUPABASE_ACCESS_TOKEN` from the shell after use.

## Target and blast radius

- Shared Orbid Supabase project (D1 approved shared project/auth). Confirm project ref from `VITE_SUPABASE_URL` (`https://<ref>.supabase.co`) before applying. If the target is production, this runbook applies **additive, non-destructive** objects only; it does not modify or drop existing Orbid tables, functions, `is_orbid_admin()`, data or `.env`.
- Orbid root `C:\Users\DEVI\Desktop\Projects\orbid` is NOT modified. Do NOT run Orbid `supabase db push` (its migration history table is not guaranteed; pushing Orbid migrations is out of scope). Apply ONLY the single dashboard SQL file below.

## Pending remote change manifest

| # | Change | File / object | Type | Destructive? |
|---|---|---|---|---|
| 1 | Admin roles + access foundation migration | `C:\Users\DEVI\Desktop\Projects\orbid-dashboard\supabase\migrations\202612250001_admin_roles.sql` | New tables, functions, RLS, grants, audit | No — all new dashboard-owned names; `create or replace` only on new functions; reads `public.orbid_profiles.is_admin`; no drops/alters of Orbid objects |

Objects created by the migration:
- Tables: `public.orbid_admin_role_assignments`, `public.orbid_admin_audit`, `public.orbid_admin_permission_matrix` (empty placeholder).
- Functions: `public.orbid_legacy_is_admin(uuid)`, `public.has_admin_role(uuid,text)`, `public.get_my_admin_roles()`, `public.admin_list_role_assignments()`, `public.admin_set_role(uuid,text,boolean)`.
- RLS enabled on the two tables; `revoke ... from public, anon`; `grant ... to authenticated` (and `service_role` for the legacy wrapper); `search_path=public,pg_temp`; super-admin guard + last-super-admin protection; audit insert.
- `notify pgrst, 'reload schema';`

Local-only (NOT remote): dashboard `.env.local` / `.env.development.local` and `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` for the M2 browser client. BE-171 admin invite and BE-173 auth disable/enable remain service-role/auth-admin provisioning (deferred); role grant/revoke via `admin_set_role` is the M2 client access mechanism.

## Apply method A — Management API query (recommended; no DB password, no migration-history dependency)

PowerShell, token held in env for the session:

```powershell
$env:SUPABASE_ACCESS_TOKEN = '<owner-provided-token>'   # do not commit/log
$ref = '<orbid-project-ref>'                            # from VITE_SUPABASE_URL host segment
$sql = Get-Content -Raw 'C:\Users\DEVI\Desktop\Projects\orbid-dashboard\supabase\migrations\202612250001_admin_roles.sql'
$body = @{ query = $sql } | ConvertTo-Json -Depth 5
Invoke-RestMethod -Method Post `
  -Uri "https://api.supabase.com/v1/projects/$ref/database/query" `
  -Headers @{ Authorization = "Bearer $env:SUPABASE_ACCESS_TOKEN"; 'Content-Type' = 'application/json' } `
  -Body $body
Remove-Item Env:SUPABASE_ACCESS_TOKEN
```

If the multi-statement query endpoint rejects the script, apply statement groups (`begin;` … `commit;`, then `notify`) separately in the same order as the file, or use method B.

## Apply method B — Supabase CLI / psql

- CLI uses `SUPABASE_ACCESS_TOKEN` automatically (no interactive `supabase login` needed in CI): `$env:SUPABASE_ACCESS_TOKEN='<token>'`.
- Link/apply ONLY if a safe migration history path exists; otherwise use `psql "$DATABASE_URL" -f <migration.sql>` with the project DB connection string. Do not run `supabase db push` from the Orbid repo.

## Post-apply verification (SQL / API)

```sql
select proname from pg_proc
where proname in ('orbid_legacy_is_admin','has_admin_role','get_my_admin_roles','admin_list_role_assignments','admin_set_role')
order by proname;

select tablename from pg_tables
where schemaname='public' and tablename in ('orbid_admin_role_assignments','orbid_admin_audit');

select routine_name, grantee from information_schema.routine_privileges
where routine_name in ('orbid_legacy_is_admin','get_my_admin_roles','admin_set_role')
order by routine_name, grantee;
```

Expected: 5 functions, 2 tables; `orbid_legacy_is_admin` not granted to PUBLIC/anon; `get_my_admin_roles`/`admin_*` granted to authenticated. Then live UI verification requires test accounts: (1) legacy `is_admin=true` Orbid admin email+password, (2) role-assigned admin, (3) non-admin user — for real login, session restore/sign-out, non-admin 403 with no data change, and grant/revoke audit.

## Rollback (dashboard-owned objects only; never touch Orbid)

If the apply must be undone, drop only the new names in reverse dependency order:

```sql
drop function if exists public.admin_set_role(uuid,text,boolean);
drop function if exists public.admin_list_role_assignments();
drop function if exists public.get_my_admin_roles();
drop function if exists public.has_admin_role(uuid,text);
drop function if exists public.orbid_legacy_is_admin(uuid);
drop table if exists public.orbid_admin_audit;
drop table if exists public.orbid_admin_role_assignments;
drop table if exists public.orbid_admin_permission_matrix;
```

Do not drop or alter any pre-existing Orbid function/table (`is_orbid_admin`, `orbid_profiles`, etc.).
