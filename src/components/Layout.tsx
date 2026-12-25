import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  Bell,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  DollarSign,
  Factory,
  FileText,
  Folder,
  Gift,
  HandCoins,
  HeartPulse,
  History,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  ListChecks,
  LogOut,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Newspaper,
  Package,
  Receipt,
  RotateCcw,
  Scale,
  Send,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Ticket,
  TrendingUp,
  Truck,
  User,
  UserCheck,
  Users,
  UsersRound,
  Wallet,
  Zap,
  Menu,
  X,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { NAV_GROUPS, ROLE_META, ROLE_ORDER, SECTION_META, type NavGroup, type SectionKey } from '../lib/types';
import { useApp } from '../state/store';
import { Avatar, Button, cx } from './ui';

const PAGE_ICONS: Record<SectionKey, LucideIcon> = {
  overview: LayoutDashboard,
  'platform-activity': Activity,
  'product-catalogue': Package,
  'product-approvals': ClipboardCheck,
  categories: Folder,
  'vendor-directory': Store,
  'vendor-verification': ShieldCheck,
  'vendor-complaints': MessageSquare,
  'vendor-products': Boxes,
  'customer-directory': Users,
  'customer-profiles': User,
  'customer-support': LifeBuoy,
  'customer-activity': History,
  orders: ShoppingCart,
  'order-queue': ListChecks,
  'order-detail': FileText,
  returns: RotateCcw,
  disputes: Scale,
  payments: Wallet,
  transactions: ArrowLeftRight,
  settlements: HandCoins,
  withdrawals: Send,
  refunds: Receipt,
  'finance-reports': FileText,
  deliveries: Truck,
  'shipment-tracking': MapPin,
  'failed-deliveries': AlertTriangle,
  'delivery-charges': Banknote,
  'delivery-complaints': MessageCircle,
  'chinese-approvals': UserCheck,
  'chinese-sellers': Factory,
  'chinese-withdrawals': DollarSign,
  coupons: Ticket,
  campaigns: Megaphone,
  banners: Newspaper,
  features: Star,
  'flash-sales': Zap,
  notifications: Bell,
  referrals: Gift,
  reviews: Star,
  'reported-vendors': ShieldCheck,
  satisfaction: HeartPulse,
  'sales-report': LineChart,
  'product-performance': TrendingUp,
  'vendor-performance': UsersRound,
  'customer-growth': Users,
  'abandoned-carts': ShoppingCart,
  'revenue-commissions': DollarSign,
  'homepage-content': Newspaper,
  'site-info': Settings,
  faqs: LifeBuoy,
  policies: FileText,
  'admin-accounts': Users,
  permissions: ShieldCheck,
  'payment-settings': CreditCard,
};

export function AppShell({ children }: { children: ReactNode }) {
  const { data, section, navigate, role, switchRole, displayName, email, signOut, toasts, dismissToast, liveAuth } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const allowed = ROLE_META[role].sections;
  const currentMeta = SECTION_META[section === 'login' ? allowed[0] : section];
  const [openGroups, setOpenGroups] = useState<NavGroup[]>(() => [currentMeta.group]);

  useEffect(() => {
    if (section === 'login') return;
    setOpenGroups((prev) => (prev.includes(SECTION_META[section].group) ? prev : [...prev, SECTION_META[section].group]));
  }, [section]);

  const grouped = useMemo(() => NAV_GROUPS.map((group) => ({
    group,
    items: allowed.map((key) => SECTION_META[key]).filter((item) => item.group === group),
  })).filter((entry) => entry.items.length > 0), [allowed]);

  const go = (next: SectionKey) => {
    navigate(next);
    setMobileOpen(false);
  };

  const toggleGroup = (group: NavGroup) => {
    setOpenGroups((prev) => (prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]));
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="shell">
      <div className={cx('sidebar-scrim', mobileOpen && 'is-open')} onClick={() => setMobileOpen(false)} aria-hidden="true" />
      <aside id="app-sidebar" className={cx('sidebar', mobileOpen && 'is-open')} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <a href="#/overview" className="brand-link" onClick={(e) => { e.preventDefault(); go(allowed[0]); }}>
            <img src="/brand/open-ring-lockup-dark.svg" alt="Orbid" className="brand-logo" />
          </a>
          <button type="button" className="icon-btn sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
            <X size={18} />
          </button>
          <p className="sidebar-sub">Admin dashboard</p>
        </div>

        <nav className="sidebar-nav">
          {grouped.map(({ group, items }) => {
            const isOpen = openGroups.includes(group);
            return (
              <div className={cx('nav-group', isOpen && 'nav-group-open')} key={group}>
                <button
                  type="button"
                  className="nav-group-toggle"
                  onClick={() => toggleGroup(group)}
                  aria-expanded={isOpen}
                >
                  {isOpen ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronRight size={13} aria-hidden="true" />}
                  <span>{group}</span>
                </button>
                {isOpen && items.map((item) => {
                  const Icon = PAGE_ICONS[item.key];
                  const active = section === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={cx('nav-item', active && 'nav-item-active')}
                      onClick={() => go(item.key)}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{item.short}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-session">
            <Avatar name={displayName} tone="gold" />
            <div>
              <strong>{displayName}</strong>
              <span>{ROLE_META[role].label}</span>
            </div>
          </div>
          <p className="sidebar-note">{liveAuth ? 'Live admin session · role-scoped access' : 'Preview session · no data until backend wiring (BE-180)'}</p>
        </div>
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="app-sidebar">
              <Menu size={19} />
            </button>
            <div className="topbar-title">
              <span className="topbar-context">{currentMeta.group}</span>
              <strong>{currentMeta.label}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <span className="preview-pill">{liveAuth ? 'Live admin session' : 'Backend not connected · preview session'}</span>
            {!liveAuth && (
            <label className="role-switch">
              <span>Viewing as</span>
              <div className="role-select-wrap">
                <select
                  value={role}
                  onChange={(e) => switchRole(e.target.value as typeof role)}
                  aria-label="Preview role"
                >
                  {ROLE_ORDER.map((key) => (
                    <option key={key} value={key}>{ROLE_META[key].label}</option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </div>
            </label>
            )}
            <div className="topbar-user">
              <Avatar name={displayName} tone="blue" />
              <div className="topbar-user-copy">
                <strong>{displayName}</strong>
                <span>{email}</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" icon={<LogOut size={15} />} onClick={signOut} className="signout-btn">
              Sign out
            </Button>
          </div>
        </header>

        <main className="content" id="main-content">
          {children}
        </main>
      </div>

      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={cx('toast', `toast-${t.tone}`)} role="status">
            <span>{t.message}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DeniedState({ sectionKey }: { sectionKey: SectionKey }) {
  const { role, navigate, liveAuth } = useApp();
  const meta = SECTION_META[sectionKey];
  const fallback = ROLE_META[role].sections[0];
  return (
    <div className="denied">
      <div className="denied-mark" aria-hidden="true">403</div>
      <h1>{meta.label} is outside this role's scope</h1>
      <p>
        {liveAuth
          ? 'Your server-assigned roles do not include this section. Contact a Super Admin if you need access.'
          : `${ROLE_META[role].label} can access ${ROLE_META[role].sections.map((key) => SECTION_META[key].short).join(', ')}. Sign in as another role in the preview selector, or return to an allowed workspace.`}
      </p>
      <div className="denied-actions">
        <Button variant="primary" onClick={() => navigate(fallback)}>Open {SECTION_META[fallback].short}</Button>
        {!liveAuth && ROLE_META[role].sections.includes('overview') && (
          <Button variant="secondary" onClick={() => navigate('overview')}>Overview</Button>
        )}
      </div>
      {!liveAuth && <p className="denied-note">Role preview is a design control only. Real authorization is enforced server-side in M2/M3. Admin accounts are listed in Settings.</p>}
    </div>
  );
}
