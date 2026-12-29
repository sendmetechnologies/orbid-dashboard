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
    .some(part => /(?:^|[#&?])(?:error=|error_code=|access_token=|refresh_token=|code=|type=(?:invite|recovery|magiclink)(?:&|$))/.test(part));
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

async function fetchAdminSession(userId: string, email: string, action: 'restore' | 'login' | 'link', requireSetup = false): Promise<AuthResult> {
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
  // This only restricts navigation. Dashboard access still requires server approval.
  const state = requireSetup ? 'setup' : await entry(action);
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

const setupKey = 'orbid.pending-admin-setup';
const invalidLink = 'This invitation link expired or could not be verified. Ask your super admin to resend it and open the newest email.';

export async function restoreSession(): Promise<AdminSession | null> {
  if (!supabase) return null;
  const hash = new URLSearchParams(INITIAL_URL_HASH.slice(1));
  const query = new URLSearchParams(INITIAL_URL_SEARCH);
  const callback = hasAuthCallbackParams();
  const { data, error } = await supabase.auth.getSession();
  const session = data.session;
  const accessToken = hash.get('access_token');
  if (callback && (error || !session || [hash, query].some(p => p.has('error') || p.has('error_code'))
    || (accessToken ? accessToken !== session.access_token : !query.has('code')))) {
    throw new Error(invalidLink);
  }
  if (!session) return null;
  const { user } = session;
  const type = hash.get('type') ?? query.get('type');
  const requireSetup = callback
    ? type === 'invite' || (type === 'recovery' && user.user_metadata?.invited_needs_password !== false)
      || (type !== 'magiclink' && user.user_metadata?.invited_needs_password === true)
    : sessionStorage.getItem(setupKey) === user.id;
  const result = await fetchAdminSession(user.id, user.email ?? '', callback ? 'link' : 'restore', requireSetup);
  if (!result.ok) throw new Error(result.error);
  if (result.session.needsPassword) sessionStorage.setItem(setupKey, user.id);
  else sessionStorage.removeItem(setupKey);
  return result.session;
}

export async function completeInvitePassword(password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Auth is not configured for this environment.' };
  const { error } = await supabase.auth.updateUser({
    password,
    data: { invited_needs_password: false },
  });
  if (error) return { ok: false, error: error.message };
  sessionStorage.removeItem(setupKey);
  if (await entry('setup') !== 'ready') {
    await supabase.auth.signOut({ scope: 'local' });
    return { ok: false, error: 'Password saved. Please sign in again.' };
  }
  return { ok: true };
}
