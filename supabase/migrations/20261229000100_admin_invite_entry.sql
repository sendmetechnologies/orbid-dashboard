begin;
alter table public.orbid_admin_role_assignments
  add column if not exists invite_accepted_at timestamptz;

-- Preserve legacy access. Assigned roles require completed password setup.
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
      join auth.users u on u.id = a.user_id
      where a.user_id = p_user
        and u.email_confirmed_at is not null
        and coalesce(u.encrypted_password, '') <> ''
        and a.revoked_at is null
        and (a.role = p_role or a.role = 'super_admin')
    );
$$;

revoke all on function public.has_admin_role(uuid, text) from public, anon;
grant execute on function public.has_admin_role(uuid, text) to authenticated;

-- No credentials leave auth.users. Only a completed dashboard entry records acceptance.
create or replace function public.admin_invite_entry(p_action text)
returns text language plpgsql security definer set search_path = pg_catalog, pg_temp
as $$
declare
  uid uuid := auth.uid();
  has_password boolean;
  pending boolean;
begin
  if uid is null or not exists (select 1 from public.get_my_admin_roles()) then
    raise exception 'Admin access required';
  end if;
  select coalesce(u.encrypted_password, '') <> '' into has_password
    from auth.users u where u.id = uid and u.email_confirmed_at is not null;
  if has_password is null then return 'login'; end if;
  if not has_password then return 'setup'; end if;
  select exists (
    select 1 from public.orbid_admin_role_assignments a
    join public.orbid_admin_audit i on i.target_user_id = a.user_id and i.role = a.role
    where a.user_id = uid and a.revoked_at is null
      and i.action in ('create_admin','promote_admin')
      and (a.invite_accepted_at is null or i.created_at > a.invite_accepted_at)
  ) into pending;
  if pending and p_action in ('login','setup') then
    update public.orbid_admin_role_assignments a set invite_accepted_at = now()
    where a.user_id = uid and a.revoked_at is null and exists (
      select 1 from public.orbid_admin_audit i where i.target_user_id = uid
      and i.role = a.role and i.action in ('create_admin','promote_admin')
      and (a.invite_accepted_at is null or i.created_at > a.invite_accepted_at)
    );
  elsif pending or p_action = 'link' then return 'login';
  end if;
  return 'ready';
end;
$$;
revoke all on function public.admin_invite_entry(text) from public, anon;
grant execute on function public.admin_invite_entry(text) to authenticated;

create or replace function public.admin_list_role_assignments()
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  granted_by uuid,
  created_at timestamptz,
  revoked_at timestamptz,
  is_legacy_admin boolean,
  banned_until timestamptz,
  invited_at timestamptz,
  email_confirmed_at timestamptz,
  last_sign_in_at timestamptz,
  was_invited boolean,
  invite_accepted boolean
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
    public.orbid_legacy_is_admin(u.id),
    u.banned_until,
    u.invited_at,
    u.email_confirmed_at,
    u.last_sign_in_at,
    i.sent is not null as was_invited,
    coalesce(i.sent <= a.invite_accepted_at, false) as invite_accepted
  from public.orbid_admin_role_assignments a
  join auth.users u on u.id = a.user_id
  left join public.orbid_profiles p on p.id = u.id
  left join lateral (
    select max(aa.created_at) as sent from public.orbid_admin_audit aa
    where aa.target_user_id = a.user_id and aa.role = a.role
      and aa.action in ('create_admin','promote_admin')
  ) i on true
  where public.has_admin_role(auth.uid(), 'super_admin')
  order by a.created_at desc;
$$;

revoke all on function public.admin_list_role_assignments() from public, anon;
grant execute on function public.admin_list_role_assignments() to authenticated;

commit;
