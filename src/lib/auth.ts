import { INITIAL_URL_HASH, INITIAL_URL_SEARCH, supabase } from './supabase';
import type { RoleKey } from './types';

export interface AdminSession {
  userId: string;
  email: string;
  roles: RoleKey[];
  isSuperAdmin: boolean;
  needsPassword: boolean;
}

export type AuthResult =
  | { ok: true; session: AdminSession }
  | { ok: false; error: string };

const ADMIN_ROLES: RoleKey[] = [
  'super_admin',
  'product_admin',
  'vendor_admin',
  'order_admin',
  'finance_admin',
  'support_admin',
  'logistics_admin',
  'chinese_manager',
];

export function hasAuthCallbackParams(): boolean {
  return [INITIAL_URL_HASH, INITIAL_URL_SEARCH, window.location.hash, window.location.search]
    .some(part => /(?:^|[#&?])(?:access_token=|refresh_token=|code=|type=(?:invite|recovery|magiclink)(?:&|$))/.test(part));
}

async function entry(action: 'restore' | 'login' | 'setup' | 'link') {
  const { data, error } = await supabase!.rpc('admin_invite_entry', { p_action: action });
  return error ? null : data;
}

function normalizeRoles(raw: unknown, isSuperAdmin: boolean): RoleKey[] {
  const fromRpc = Array.isArray(raw)
    ? raw.map((r) => (typeof r === 'string' ? r : (r as { role?: string })?.role)).filter(Boolean) as string[]
    : [];
  const roles = new Set<RoleKey>();
  for (const r of fromRpc) {
    if ((ADMIN_ROLES as string[]).includes(r)) roles.add(r as RoleKey);
  }
  if (isSuperAdmin) roles.add('super_admin');
  return [...roles];
}

async function fetchAdminSession(userId: string, email: string, action: 'restore' | 'login' | 'link'): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: 'Auth is not configured for this environment.' };
  const { data, error } = await supabase.rpc('get_my_admin_roles');
  if (error) {
    return { ok: false, error: `Admin role check failed: ${error.message}` };
  }
  const rows = (data ?? []) as { role?: string; is_super_admin?: boolean }[];
  const isSuperAdmin = rows.some((r) => r.is_super_admin === true) || rows.some((r) => r.role === 'super_admin');
  const roles = normalizeRoles(rows, isSuperAdmin);
  if (!roles.length) {
    await supabase.auth.signOut();
    return { ok: false, error: 'This account does not have admin access.' };
  }
  const state = await entry(action);
  if (state !== 'ready' && state !== 'setup') {
    if (state === 'login') await supabase.auth.signOut({ scope: 'local' });
    return { ok: false, error: state === 'login' ? 'Sign in with your password.' : 'Could not verify password setup. Please try again.' };
  }
  const needsPassword = state === 'setup';
  return { ok: true, session: { userId, email, roles, isSuperAdmin, needsPassword } };
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, error: 'Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { ok: false, error: error?.message ?? 'Sign in failed.' };
  }
  return fetchAdminSession(data.user.id, data.user.email ?? email, 'login');
}

export async function signOutRemote(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}

export async function restoreSession(): Promise<AdminSession | null> {
  if (!supabase) return null;
  const action = hasAuthCallbackParams() ? 'link' : 'restore';
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const result = await fetchAdminSession(user.id, user.email ?? '', action);
  return result.ok ? result.session : null;
}

export async function completeInvitePassword(password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Auth is not configured for this environment.' };
  const { error } = await supabase.auth.updateUser({
    password,
    data: { invited_needs_password: false },
  });
  if (error) return { ok: false, error: error.message };
  if (await entry('setup') !== 'ready') {
    await supabase.auth.signOut({ scope: 'local' });
    return { ok: false, error: 'Password saved. Please sign in again.' };
  }
  return { ok: true };
}
