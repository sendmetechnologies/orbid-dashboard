-- Orbid Admin Dashboard — M2 admin roles and access foundation
-- Forward-only migration for the dashboard-owned admin role model.
-- Safe to run on the shared Orbid Supabase project: it does NOT modify Orbid
-- tables/policies beyond reading public.orbid_profiles.is_admin and creating
-- new dashboard-owned objects. Apply only to an authorized dev/staging target.
-- Date: 2026-12-25

begin;

-- 1. Role assignments -------------------------------------------------------

create table if not exists public.orbid_admin_role_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (
    role in (
      'super_admin',
      'product_admin',
      'vendor_admin',
      'order_admin',
      'finance_admin',
      'support_admin',
      'logistics_admin',
      'chinese_manager'
    )
  ),
  granted_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, role)
);

create index if not exists ix_orbid_admin_roles_user_active
  on public.orbid_admin_role_assignments (user_id)
  where revoked_at is null;

create table if not exists public.orbid_admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id),
  target_user_id uuid references auth.users (id),
  action text not null,
  role text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.orbid_admin_role_assignments enable row level security;
alter table public.orbid_admin_audit enable row level security;

-- No direct table policies: all access goes through SECURITY DEFINER RPCs.
revoke all on public.orbid_admin_role_assignments from public, anon;
revoke all on public.orbid_admin_audit from public, anon;
grant select on public.orbid_admin_role_assignments to authenticated;
grant select on public.orbid_admin_audit to authenticated;

-- 2. Role helpers ------------------------------------------------------------

-- Existing Orbid super-admin boolean remains a source of truth for legacy
-- admins; this helper never removes that access.
create or replace function public.orbid_legacy_is_admin(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((select p.is_admin from public.orbid_profiles p where p.id = p_user), false);
$$;

revoke all on function public.orbid_legacy_is_admin(uuid) from public, anon;
grant execute on function public.orbid_legacy_is_admin(uuid) to authenticated, service_role;

create or replace function public.has_admin_role(p_user uuid, p_role text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    public.orbid_legacy_is_admin(p_user)
    or exists (
      select 1
      from public.orbid_admin_role_assignments a
      where a.user_id = p_user
        and a.revoked_at is null
        and (a.role = p_role or a.role = 'super_admin')
    );
$$;

revoke all on function public.has_admin_role(uuid, text) from public, anon;
grant execute on function public.has_admin_role(uuid, text) to authenticated;

-- BE-003: session restore + route guards. Returns one row per effective role,
-- always including super_admin for legacy is_admin users.
create or replace function public.get_my_admin_roles()
returns table (role text, is_super_admin boolean)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with assigned as (
    select distinct a.role, false as is_super_admin
    from public.orbid_admin_role_assignments a
    where a.user_id = auth.uid()
      and a.revoked_at is null
  ),
  legacy as (
    select 'super_admin'::text as role, true as is_super_admin
    where public.orbid_legacy_is_admin(auth.uid())
  ),
  super_flag as (
    select 'super_admin'::text as role, true as is_super_admin
    where exists (
      select 1 from public.orbid_admin_role_assignments a
      where a.user_id = auth.uid() and a.revoked_at is null and a.role = 'super_admin'
    )
  )
  select * from assigned
  union
  select * from legacy
  union
  select * from super_flag;
$$;

revoke all on function public.get_my_admin_roles() from public, anon;
grant execute on function public.get_my_admin_roles() to authenticated;

-- 3. Admin account management (BE-170 list, BE-172 grant/revoke) ------------
-- BE-171 (create/invite auth users) and BE-173 (disable/enable auth accounts)
-- are auth-admin / service-role operations, like BE-171 provisioning: they are
-- intentionally NOT exposed to authenticated SQL and are deferred to the
-- service-role/Edge Function admin provisioning pass. Role revocation via
-- admin_set_role is the M2 client-facing access removal mechanism.

create or replace function public.admin_list_role_assignments()
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  granted_by uuid,
  created_at timestamptz,
  revoked_at timestamptz,
  is_legacy_admin boolean
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    u.id,
    u.email,
    p.full_name,
    a.role,
    a.granted_by,
    a.created_at,
    a.revoked_at,
    public.orbid_legacy_is_admin(u.id)
  from public.orbid_admin_role_assignments a
  join auth.users u on u.id = a.user_id
  left join public.orbid_profiles p on p.id = u.id
  where public.has_admin_role(auth.uid(), 'super_admin')
  order by a.created_at desc;
$$;

revoke all on function public.admin_list_role_assignments() from public, anon;
grant execute on function public.admin_list_role_assignments() to authenticated;

create or replace function public.admin_set_role(
  p_target_user uuid,
  p_role text,
  p_grant boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_active_super_admins int;
begin
  if not public.has_admin_role(v_actor, 'super_admin') then
    raise exception 'super_admin role required';
  end if;

  if p_role not in (
    'super_admin','product_admin','vendor_admin','order_admin',
    'finance_admin','support_admin','logistics_admin','chinese_manager'
  ) then
    raise exception 'invalid admin role';
  end if;

  if p_grant then
    insert into public.orbid_admin_role_assignments (user_id, role, granted_by)
    values (p_target_user, p_role, v_actor)
    on conflict (user_id, role) do update
      set revoked_at = null, granted_by = excluded.granted_by, created_at = now();
  else
    -- Prevent removing the last active super admin (legacy boolean excluded:
    -- legacy admins are not assignment rows and cannot be revoked here).
    if p_role = 'super_admin' then
      select count(*) into v_active_super_admins
      from public.orbid_admin_role_assignments
      where role = 'super_admin' and revoked_at is null and user_id <> p_target_user;
      if v_active_super_admins = 0 and not public.orbid_legacy_is_admin(p_target_user) then
        raise exception 'cannot revoke the last super admin';
      end if;
    end if;

    update public.orbid_admin_role_assignments
      set revoked_at = now()
      where user_id = p_target_user and role = p_role and revoked_at is null;
  end if;

  insert into public.orbid_admin_audit (actor_id, target_user_id, action, role, metadata)
  values (
    v_actor, p_target_user,
    case when p_grant then 'grant_role' else 'revoke_role' end,
    p_role,
    jsonb_build_object('grant', p_grant)
  );

  return jsonb_build_object('ok', true, 'user_id', p_target_user, 'role', p_role, 'grant', p_grant);
end;
$$;

revoke all on function public.admin_set_role(uuid, text, boolean) from public, anon;
grant execute on function public.admin_set_role(uuid, text, boolean) to authenticated;

-- 4. Permission matrix (BE-174) ---------------------------------------------
-- Static design contract mirrored from src/lib/types.ts ROLE_META. The
-- frontend uses this for display; server RPCs/RLS remain the enforcement point.
create table if not exists public.orbid_admin_permission_matrix (
  role text not null,
  section text not null,
  primary key (role, section)
);

-- Matrix rows are owned by the application contract; seeded by the dashboard
-- migration when an authorized target is available. Kept empty in this file to
-- avoid duplicating the 55-section map in SQL; BE-174 reads ROLE_META until a
-- later migration seeds and enforces per-section policies.

commit;

notify pgrst, 'reload schema';
