import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createLiveBackend, unavailableBackend, type BackendAdapter, type RefreshSlice } from '../lib/backend';
import { readAdminLists, readAdminQueues, readCatalog, readSettingsAndAccounts, readSummaryWindow } from '../lib/backend/read-client';
import type { BackendResult, ExpectationId } from '../lib/backend/contracts';
import { emptySnapshot } from '../lib/snapshot';
import { isSupabaseConfigured, previewSessionEnabled } from '../lib/supabase';
import { restoreSession, signInWithPassword, signOutRemote, type AdminSession } from '../lib/auth';
import { ROLE_META, ROLE_ORDER, SECTION_META, type BackendSnapshot, type RoleKey, type SectionKey } from '../lib/types';

type Toast = { id: number; message: string; tone: 'info' | 'success' | 'warning' | 'danger' };
export type RouteKey = SectionKey | 'login';
export type SignInResult = { ok: true } | { ok: false; error: string };

interface AppContextValue {
  data: BackendSnapshot;
  backend: BackendAdapter;
  backendConnected: boolean;
  liveAuth: boolean;
  attempt: <T>(label: string, expectation: ExpectationId, run: () => Promise<BackendResult<T>>) => Promise<BackendResult<T>>;
  toast: (message: string, tone?: Toast['tone']) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  signedIn: boolean;
  email: string;
  role: RoleKey;
  displayName: string;
  section: RouteKey;
  navigate: (section: RouteKey) => void;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => void;
  switchRole: (role: RoleKey) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const SESSION_KEY = 'orbid-admin-preview-session';
const VALID_SECTIONS = new Set(Object.keys(SECTION_META));

function readStoredSession(): { email: string; role: RoleKey } | null {
  if (!previewSessionEnabled) return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: string; role?: RoleKey };
    if (!parsed.email || !parsed.role || !ROLE_META[parsed.role]) return null;
    return { email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

function readHashRoute(): RouteKey {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (raw === 'login') return 'login';
  if (VALID_SECTIONS.has(raw)) return raw as SectionKey;
  return 'login';
}

function firstAllowed(role: RoleKey): SectionKey {
  return ROLE_META[role].sections[0];
}

function initialSection(session: { role: RoleKey } | null): RouteKey {
  if (!session) return 'login';
  const route = readHashRoute();
  if (route !== 'login') return route;
  return firstAllowed(session.role);
}

function roleFromSession(session: AdminSession): RoleKey {
  if (session.roles.includes('super_admin')) return 'super_admin';
  return session.roles[0] ?? 'support_admin';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const stored = useRef(readStoredSession());
  const [data, setData] = useState<BackendSnapshot>(() => emptySnapshot());
  const [liveAuth, setLiveAuth] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean>(() => Boolean(stored.current));
  const [email, setEmail] = useState<string>(() => stored.current?.email ?? '');
  const [role, setRole] = useState<RoleKey>(() => stored.current?.role ?? 'super_admin');
  const [section, setSection] = useState<RouteKey>(() => initialSection(stored.current));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(1);
  const signedInRef = useRef(signedIn);
  const roleRef = useRef(role);
  const liveRef = useRef(liveAuth);
  signedInRef.current = signedIn;
  roleRef.current = role;
  liveRef.current = liveAuth;

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    const id = toastId.current++;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const attempt = useCallback(async <T,>(label: string, expectation: ExpectationId, run: () => Promise<BackendResult<T>>): Promise<BackendResult<T>> => {
    const result = await run();
    if (result.ok) {
      toast(`${label} completed.`, 'success');
    } else if (result.code === 'backend_not_connected') {
      toast(`${label} is not connected yet — ${expectation} (see docs/BACKEND_EXPECTATIONS.md)`, 'warning');
    } else {
      toast(`${label} failed (${expectation}): ${result.message}`, 'danger');
    }
    return result;
  }, [toast]);

  const refreshSlice = useCallback(async (slice: RefreshSlice) => {
    if (slice === 'catalog') {
      const catalog = await readCatalog();
      if (catalog) setData((prev) => ({ ...prev, ...catalog }));
    } else if (slice === 'lists') {
      const lists = await readAdminLists();
      if (lists) setData((prev) => ({ ...prev, ...lists }));
    } else if (slice === 'settings') {
      const settings = await readSettingsAndAccounts();
      if (settings) setData((prev) => ({ ...prev, ...settings }));
    } else if (slice === 'queues') {
      const queues = await readAdminQueues();
      if (queues) setData((prev) => ({ ...prev, ...queues }));
    }
  }, []);

  const activeBackend = useMemo<BackendAdapter>(
    () => (liveAuth ? createLiveBackend(refreshSlice) : unavailableBackend),
    [liveAuth, refreshSlice],
  );

  const navigate = useCallback((next: RouteKey) => {
    setSection(next);
    const targetHash = next === 'login' ? '#/login' : `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  const persistPreviewSession = useCallback((nextEmail: string, nextRole: RoleKey) => {
    if (!previewSessionEnabled) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: nextEmail, role: nextRole }));
    } catch {
      /* session storage may be blocked; preview continues in memory */
    }
  }, []);

  const applyLiveSession = useCallback((session: AdminSession) => {
    const nextRole = roleFromSession(session);
    setEmail(session.email);
    setRole(nextRole);
    setLiveAuth(true);
    setSignedIn(true);
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    navigate(firstAllowed(nextRole));
  }, [navigate]);

  const signIn = useCallback(async (rawEmail: string, password: string): Promise<SignInResult> => {
    const nextEmail = rawEmail.trim().toLowerCase();

    if (isSupabaseConfigured) {
      const result = await signInWithPassword(nextEmail, password);
      if (!result.ok) return { ok: false, error: result.error };
      applyLiveSession(result.session);
      return { ok: true };
    }

    if (previewSessionEnabled) {
      toast('Local preview session — real sign-in is wired in M2 (BE-001).', 'info');
      const nextRole: RoleKey = 'super_admin';
      setEmail(nextEmail);
      setRole(nextRole);
      setLiveAuth(false);
      setSignedIn(true);
      persistPreviewSession(nextEmail, nextRole);
      navigate(firstAllowed(nextRole));
      return { ok: true };
    }

    return { ok: false, error: 'Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or enable the local preview session.' };
  }, [applyLiveSession, attempt, navigate, persistPreviewSession, toast]);

  const signOut = useCallback(async () => {
    if (liveRef.current) {
      await signOutRemote();
    } else {
      await attempt('Sign out', 'BE-002', () => unavailableBackend.auth.signOut());
    }
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    setLiveAuth(false);
    setSignedIn(false);
    setEmail('');
    setData(emptySnapshot());
    navigate('login');
  }, [attempt, navigate]);

  const switchRole = useCallback((nextRole: RoleKey) => {
    if (liveRef.current) {
      toast('Role switching is disabled for live admin sessions; roles come from the server (BE-003/BE-004).', 'info');
      return;
    }
    setRole(nextRole);
    persistPreviewSession(email, nextRole);
    if (section !== 'login' && !ROLE_META[nextRole].sections.includes(section as SectionKey)) {
      navigate(firstAllowed(nextRole));
    }
    toast(`Previewing ${ROLE_META[nextRole].label} scope. Role enforcement is wired in M2 (BE-003/BE-004).`, 'info');
  }, [email, navigate, persistPreviewSession, section, toast]);

  useEffect(() => {
    const onHash = () => {
      const route = readHashRoute();
      if (!signedInRef.current) {
        if (route !== 'login') {
          setSection('login');
          window.location.hash = '#/login';
        } else {
          setSection('login');
        }
        return;
      }
      if (route === 'login') {
        const allowed = firstAllowed(roleRef.current);
        setSection(allowed);
        window.location.hash = `#/${allowed}`;
        return;
      }
      setSection(route);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (signedInRef.current) {
      if (readHashRoute() === 'login') {
        window.location.hash = `#/${firstAllowed(roleRef.current)}`;
      }
    } else if (window.location.hash && window.location.hash !== '#/login') {
      window.location.hash = '#/login';
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    restoreSession().then((session) => {
      if (cancelled) return;
      if (session) applyLiveSession(session);
    }).catch(() => { /* no live session */ });
    return () => { cancelled = true; };
  }, [applyLiveSession]);

  // M3 live read wiring: direct RLS tables + SECURITY DEFINER summary/settings RPCs.
  // Returns null in local preview (no Supabase env) or when a source is
  // unavailable; per-RPC try/catch ensures one denied/empty source never blanks others.
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    const loadAll = async () => {
      const [catalog, lists, summary, settings, queues] = await Promise.all([
        readCatalog(),
        readAdminLists(),
        readSummaryWindow('month'),
        readSettingsAndAccounts(),
        readAdminQueues(),
      ]);
      if (cancelled) return;
      setData((prev) => ({
        ...prev,
        ...(catalog ?? {}),
        ...(lists ?? {}),
        ...(summary ?? {}),
        ...(settings ?? {}),
        ...(queues ?? {}),
      }));
    };
    void loadAll();
    return () => { cancelled = true; };
  }, [signedIn, liveAuth]);

  const displayName = useMemo(() => {
    if (email) return email.split('@')[0] || email;
    return ROLE_META[role].label;
  }, [email, role]);

  const value = useMemo<AppContextValue>(() => ({
    data,
    backend: activeBackend,
    backendConnected: liveAuth,
    liveAuth,
    attempt,
    toast,
    toasts,
    dismissToast,
    signedIn,
    email,
    role,
    displayName,
    section,
    navigate,
    signIn,
    signOut,
    switchRole,
  }), [data, activeBackend, liveAuth, attempt, toast, toasts, dismissToast, signedIn, email, role, displayName, section, navigate, signIn, signOut, switchRole]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { ROLE_ORDER };
