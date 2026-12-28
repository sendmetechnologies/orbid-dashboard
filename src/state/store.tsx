import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createLiveBackend, unavailableBackend, type BackendAdapter, type RefreshSlice } from '../lib/backend';
import { readAdminLists, readAdminQueues, readCatalog, readM10Bundles, readSettingsAndAccounts, readSummaryWindow } from '../lib/backend/read-client';
import type { BackendResult, ExpectationId } from '../lib/backend/contracts';
import { emptySnapshot } from '../lib/snapshot';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { completeInvitePassword, detectInviteOrRecoveryHash, fetchAdminSession, hasAuthCallbackParams, restoreSession, signInWithPassword, signOutRemote, type AdminSession } from '../lib/auth';
import { ROLE_META, ROLE_ORDER, SECTION_META, type BackendSnapshot, type RoleKey, type SectionKey } from '../lib/types';

type Toast = { id: number; message: string; tone: 'info' | 'success' | 'warning' | 'danger' };
export type RouteKey = SectionKey | 'login' | 'set-password';
export type SignInResult = { ok: true } | { ok: false; error: string };

interface AppContextValue {
  data: BackendSnapshot;
  backend: BackendAdapter;
  backendConnected: boolean;
  liveAuth: boolean;
  busyLabel: string | null;
  attempt: <T>(label: string, expectation: ExpectationId, run: () => Promise<BackendResult<T>>) => Promise<BackendResult<T>>;
  toast: (message: string, tone?: Toast['tone']) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  signedIn: boolean;
  needsPassword: boolean;
  email: string;
  role: RoleKey;
  roles: RoleKey[];
  allowedSections: SectionKey[];
  displayName: string;
  section: RouteKey;
  navigate: (section: RouteKey) => void;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  completePasswordSetup: (password: string) => Promise<SignInResult>;
  signOut: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const VALID_SECTIONS = new Set(Object.keys(SECTION_META));

function readHashRoute(): RouteKey {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (raw === 'login') return 'login';
  if (raw === 'set-password') return 'set-password';
  if (VALID_SECTIONS.has(raw)) return raw as SectionKey;
  return 'login';
}

function firstAllowed(roles: RoleKey[]): SectionKey {
  for (const r of roles) {
    if (ROLE_META[r]?.sections.length) return ROLE_META[r].sections[0];
  }
  return 'overview';
}

function unionAllowedSections(roles: RoleKey[]): SectionKey[] {
  const set = new Set<SectionKey>();
  for (const r of roles) {
    for (const s of ROLE_META[r]?.sections ?? []) set.add(s);
  }
  return [...set];
}

function primaryRole(roles: RoleKey[]): RoleKey {
  if (roles.includes('super_admin')) return 'super_admin';
  return roles[0] ?? 'support_admin';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BackendSnapshot>(() => emptySnapshot());
  const [liveAuth, setLiveAuth] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState<RoleKey[]>([]);
  const [section, setSection] = useState<RouteKey>('login');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const busyCount = useRef(0);
  const toastId = useRef(1);
  const signedInRef = useRef(signedIn);
  const needsPasswordRef = useRef(needsPassword);
  const rolesRef = useRef(roles);
  signedInRef.current = signedIn;
  needsPasswordRef.current = needsPassword;
  rolesRef.current = roles;

  const beginBusy = useCallback((label: string) => {
    busyCount.current += 1;
    setBusyLabel(label);
  }, []);

  const endBusy = useCallback(() => {
    busyCount.current = Math.max(0, busyCount.current - 1);
    if (busyCount.current === 0) setBusyLabel(null);
  }, []);

  const role = useMemo(() => primaryRole(roles), [roles]);
  const allowedSections = useMemo(() => unionAllowedSections(roles), [roles]);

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

  const attempt = useCallback(async <T,>(label: string, _expectation: ExpectationId, run: () => Promise<BackendResult<T>>): Promise<BackendResult<T>> => {
    beginBusy(`${label}…`);
    try {
      const result = await run();
      if (result.ok) {
        toast(`${label} completed.`, 'success');
      } else if (result.code === 'backend_not_connected') {
        toast(`${label} is currently unavailable.`, 'warning');
      } else {
        toast(`${label} failed: ${result.message}`, 'danger');
      }
      return result;
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, toast]);

  const navigate = useCallback((next: RouteKey) => {
    setSection(next);
    const targetHash = next === 'login' ? '#/login' : next === 'set-password' ? '#/set-password' : `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  const refreshSlice = useCallback(async (slice: RefreshSlice) => {
    beginBusy('Refreshing data…');
    try {
      const activeRoles = rolesRef.current;
      if (slice === 'catalog') {
        const catalog = await readCatalog(activeRoles);
        if (catalog) setData((prev) => ({ ...prev, ...catalog }));
      } else if (slice === 'lists') {
        const lists = await readAdminLists(activeRoles);
        if (lists) setData((prev) => ({ ...prev, ...lists }));
      } else if (slice === 'settings') {
        const settings = await readSettingsAndAccounts(activeRoles);
        if (settings) setData((prev) => ({ ...prev, ...settings }));
      } else if (slice === 'queues') {
        const queues = await readAdminQueues(activeRoles);
        if (queues) setData((prev) => ({ ...prev, ...queues }));
      } else if (slice === 'm10') {
        const bundles = await readM10Bundles(activeRoles);
        if (bundles) setData((prev) => ({ ...prev, ...bundles }));
      }
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy]);

  const activeBackend = useMemo<BackendAdapter>(
    () => (liveAuth ? createLiveBackend(refreshSlice) : unavailableBackend),
    [liveAuth, refreshSlice],
  );

  const applyLiveSession = useCallback((session: AdminSession) => {
    const nextRoles = session.roles;
    setEmail(session.email);
    setRoles(nextRoles);
    setLiveAuth(true);
    setSignedIn(true);
    setNeedsPassword(session.needsPassword);
    if (session.needsPassword) {
      navigate('set-password');
      return;
    }
    const hashRoute = readHashRoute();
    const allowed = unionAllowedSections(nextRoles);
    if (hashRoute !== 'login' && hashRoute !== 'set-password' && allowed.includes(hashRoute)) {
      navigate(hashRoute);
    } else {
      navigate(firstAllowed(nextRoles));
    }
  }, [navigate]);

  const completePasswordSetup = useCallback(async (password: string): Promise<SignInResult> => {
    beginBusy('Creating password…');
    try {
      const res = await completeInvitePassword(password);
      if (!res.ok) return res;
      setNeedsPassword(false);
      toast('Password created. Welcome to the Orbid Admin Dashboard.', 'success');
      navigate(firstAllowed(rolesRef.current));
      return { ok: true };
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, navigate, toast]);

  const signIn = useCallback(async (rawEmail: string, password: string): Promise<SignInResult> => {
    const nextEmail = rawEmail.trim().toLowerCase();

    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' };
    }

    beginBusy('Signing in…');
    try {
      const result = await signInWithPassword(nextEmail, password);
      if (!result.ok) return { ok: false, error: result.error };
      applyLiveSession(result.session);
      return { ok: true };
    } finally {
      endBusy();
    }
  }, [applyLiveSession, beginBusy, endBusy]);

  const signOut = useCallback(async () => {
    await signOutRemote();
    setLiveAuth(false);
    setSignedIn(false);
    setNeedsPassword(false);
    setEmail('');
    setRoles([]);
    setData(emptySnapshot());
    navigate('login');
  }, [navigate]);

  useEffect(() => {
    const onHash = () => {
      const route = readHashRoute();
      if (!signedInRef.current) {
        if (hasAuthCallbackParams()) return;
        if (route !== 'login') {
          setSection('login');
          window.location.hash = '#/login';
        } else {
          setSection('login');
        }
        return;
      }
      if (needsPasswordRef.current) {
        setSection('set-password');
        if (window.location.hash !== '#/set-password') {
          window.location.hash = '#/set-password';
        }
        return;
      }
      if (route === 'login' || route === 'set-password') {
        const fallback = firstAllowed(rolesRef.current);
        setSection(fallback);
        window.location.hash = `#/${fallback}`;
        return;
      }
      setSection(route);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!signedInRef.current && window.location.hash && window.location.hash !== '#/login' && !hasAuthCallbackParams()) {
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

    const sub = supabase?.auth.onAuthStateChange((event, authSession) => {
      if (cancelled || !authSession?.user) return;
      if (
        event === 'PASSWORD_RECOVERY'
        || event === 'SIGNED_IN'
        || event === 'INITIAL_SESSION'
      ) {
        const needsPwd =
          event === 'PASSWORD_RECOVERY'
          || detectInviteOrRecoveryHash()
          || Boolean(authSession.user.user_metadata?.invited_needs_password);
        if (!signedInRef.current || needsPwd) {
          void fetchAdminSession(authSession.user.id, authSession.user.email ?? '', needsPwd).then((res) => {
            if (!cancelled && res.ok) applyLiveSession(res.session);
          });
        }
      }
    });

    return () => {
      cancelled = true;
      sub?.data?.subscription?.unsubscribe();
    };
  }, [applyLiveSession]);

  // Role-scoped live read wiring: each admin only fetches slices allowed by their active roles.
  useEffect(() => {
    if (!signedIn || !liveAuth || roles.length === 0) return;
    let cancelled = false;
    const loadAll = async () => {
      const [catalog, lists, summary, settings, queues, bundles] = await Promise.all([
        readCatalog(roles),
        readAdminLists(roles),
        readSummaryWindow('month', roles),
        readSettingsAndAccounts(roles),
        readAdminQueues(roles),
        readM10Bundles(roles),
      ]);
      if (cancelled) return;
      setData((prev) => ({
        ...prev,
        ...(catalog ?? {}),
        ...(lists ?? {}),
        ...(summary ?? {}),
        ...(settings ?? {}),
        ...(queues ?? {}),
        ...(bundles ?? {}),
      }));
    };
    void loadAll();
    return () => { cancelled = true; };
  }, [signedIn, liveAuth, roles]);

  const displayName = useMemo(() => {
    if (email) return email.split('@')[0] || email;
    return ROLE_META[role].label;
  }, [email, role]);

  const value = useMemo<AppContextValue>(() => ({
    data,
    backend: activeBackend,
    backendConnected: liveAuth,
    liveAuth,
    busyLabel,
    attempt,
    toast,
    toasts,
    dismissToast,
    signedIn,
    needsPassword,
    email,
    role,
    roles,
    allowedSections,
    displayName,
    section,
    navigate,
    signIn,
    completePasswordSetup,
    signOut,
  }), [data, activeBackend, liveAuth, busyLabel, attempt, toast, toasts, dismissToast, signedIn, needsPassword, email, role, roles, allowedSections, displayName, section, navigate, signIn, completePasswordSetup, signOut]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { ROLE_ORDER };
