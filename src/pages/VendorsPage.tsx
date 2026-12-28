import { useMemo, useState } from 'react';
import { Check, ExternalLink, Eye, Pencil, Plus, ShieldAlert, UserCheck, X } from 'lucide-react';
import { useApp } from '../state/store';
import { createKycSignedUrl } from '../lib/backend/read-client';
import { navigateWithParams, useHashParam } from '../lib/hash';
import type { VendorRecord } from '../lib/types';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Field,
  FormRow,
  Modal,
  PageHeader,
  Panel,
  SearchBar,
  Select,
  StatCard,
  TextInput,
} from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'directory' | 'verification' | 'complaints';

interface VendorForm {
  name: string;
  owner: string;
  email: string;
  phone: string;
  category: string;
  state: string;
  commissionPct: string;
  isChinese: boolean;
}

const CATEGORIES = ['Electronics', 'Fashion & fabrics', 'Home & living', 'Industrial & tools', 'Automobiles'];

function VendorsView({ view }: { view: View }) {
  const { data, backend, attempt, toast, busyLabel } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editTarget, setEditTarget] = useState<VendorRecord | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState<VendorRecord | null>(null);
  const [complaintNotes, setComplaintNotes] = useState<Record<string, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [form, setForm] = useState<VendorForm>({
    name: '', owner: '', email: '', phone: '', category: 'Electronics', state: '', commissionPct: '8', isChinese: false,
  });

  const perfById = useMemo(() => {
    const map = new Map<string, (typeof data.sellerPerformance)[number]>();
    for (const s of data.sellerPerformance) map.set(s.sellerId, s);
    return map;
  }, [data.sellerPerformance]);

  const enrichedVendors = useMemo(() => data.vendors.map((v) => {
    const perf = perfById.get(v.id);
    if (!perf) return v;
    return {
      ...v,
      name: v.name === '—' ? perf.storeName : v.name,
      sales: perf.gmv,
      orders: perf.orderCount,
    };
  }), [data.vendors, perfById]);

  const directoryVendors = useMemo(() => {
    const byUser = new Map<string, VendorRecord>();
    for (const v of enrichedVendors) {
      if (!byUser.has(v.id)) byUser.set(v.id, v);
    }
    return [...byUser.values()];
  }, [enrichedVendors]);

  const filtered = useMemo(() => directoryVendors.filter((v) => {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || [v.name, v.owner, v.email, v.id, v.state].some((x) => x.toLowerCase().includes(q));
    return matchesQuery && (statusFilter === 'all' || v.status === statusFilter);
  }), [directoryVendors, query, statusFilter]);

  const pending = data.vendors.filter((v) => v.status === 'pending');
  const active = data.vendors.filter((v) => v.status === 'active');
  const suspended = data.vendors.filter((v) => v.status === 'suspended');
  const avgCommission = Math.round((data.vendors.reduce((sum, v) => sum + v.commissionPct, 0) / Math.max(1, data.vendors.length)) * 10) / 10;
  const hasVendors = data.vendors.length > 0;

  const openEdit = (vendor: VendorRecord) => {
    setEditTarget(vendor);
    setForm({
      name: vendor.name, owner: vendor.owner, email: vendor.email, phone: vendor.phone,
      category: vendor.category, state: vendor.state, commissionPct: String(vendor.commissionPct), isChinese: vendor.isChinese,
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const commission = Number(form.commissionPct);
    if (!form.name.trim() || Number.isNaN(commission) || commission < 0 || commission > 30) {
      toast('Enter a vendor name and a commission between 0 and 30%.', 'danger');
      return;
    }
    await attempt('Update vendor', 'BE-043', () => backend.vendors.update(editTarget.id, {
      name: form.name.trim(), owner: form.owner.trim(), email: form.email.trim(), phone: form.phone.trim(),
      category: form.category, state: form.state.trim(), commissionPct: commission,
    }));
    setEditTarget(null);
  };

  const toggleSuspend = async () => {
    if (!suspendTarget) return;
    const reactivating = suspendTarget.status === 'suspended';
    await attempt(
      reactivating ? 'Reactivate vendor' : 'Suspend vendor',
      reactivating ? 'BE-046' : 'BE-045',
      () => (reactivating ? backend.vendors.reactivate(suspendTarget.id) : backend.vendors.suspend(suspendTarget.id)),
    );
    setSuspendTarget(null);
  };

  const registerVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.owner.trim()) {
      toast('Vendor name, owner and email are required.', 'danger');
      return;
    }
    await attempt('Register vendor', 'BE-042', () => backend.vendors.register({
      name: form.name.trim(),
      owner: form.owner.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      category: form.category,
      state: form.state.trim(),
      commissionPct: Number(form.commissionPct) || 0,
      isChinese: form.isChinese,
    }));
    setRegisterOpen(false);
  };

  const queueKeyFor = (v: VendorRecord) => v.queueKey ?? v.id;

  const approveVendor = (vendor: VendorRecord) => {
    const note = reviewNotes[queueKeyFor(vendor)]?.trim() || undefined;
    void attempt('Approve vendor', 'BE-049', () => backend.vendors.approve(vendor.id, note, {
      applicationId: vendor.applicationId,
      sourceType: vendor.sourceType,
    }));
  };

  const rejectVendor = (vendor: VendorRecord) => {
    const note = reviewNotes[queueKeyFor(vendor)]?.trim() || 'Application rejected';
    void attempt('Reject vendor application', 'BE-050', () => backend.vendors.reject(vendor.id, note, {
      applicationId: vendor.applicationId,
      sourceType: vendor.sourceType,
    }));
  };

  const setDocStatus = (vendor: VendorRecord, docName: string, next: 'approved' | 'rejected') => {
    const note = reviewNotes[queueKeyFor(vendor)]?.trim() || undefined;
    void attempt(next === 'approved' ? 'Verify document' : 'Reject document', 'BE-048', () => backend.vendors.decideDocument(vendor.id, docName, next, note));
  };

  const openDocument = async (storagePath: string) => {
    const res = await createKycSignedUrl(storagePath);
    if ('error' in res) {
      toast(`Cannot open document: ${res.error}`, 'danger');
      return;
    }
    window.open(res.url, '_blank', 'noopener,noreferrer');
  };

  const resolveComplaint = (id: string, status: 'investigating' | 'resolved') => {
    void attempt(status === 'resolved' ? 'Resolve complaint' : 'Investigate complaint', 'BE-053', () => backend.vendors.updateComplaint(id, status));
  };

  return (
    <div className="page">
      <PageHeader
        title={view === 'directory' ? 'Vendor directory' : view === 'verification' ? 'Vendor verification' : 'Vendor complaints'}
        subtitle={
          view === 'directory'
            ? 'Seller registration, performance, commissions and account actions.'
            : view === 'verification'
              ? 'Review seller information and documents before activation.'
              : 'Handle complaints raised against vendors.'
        }
        actions={view === 'directory' ? <Button variant="primary" icon={<Plus size={16} />} onClick={() => { setForm({ name: '', owner: '', email: '', phone: '', category: 'Electronics', state: '', commissionPct: '8', isChinese: false }); setRegisterOpen(true); }}>Register vendor</Button> : undefined}
      />

      {view === 'directory' && (
        <>
          <div className="stat-row">
            <StatCard label="Active vendors" value={hasVendors ? formatCount(active.length) : '—'} detail={hasVendors ? `${data.vendors.length} total in directory` : 'Pending backend — BE-040'} tone="success" />
            <StatCard label="Pending verification" value={hasVendors ? formatCount(pending.length) : '—'} detail={hasVendors ? 'Documents or seller checks incomplete' : 'Pending backend — BE-047'} tone="warning" />
            <StatCard label="Suspended" value={hasVendors ? formatCount(suspended.length) : '—'} detail={hasVendors ? 'Blocked from selling' : 'Pending backend — BE-040'} tone="danger" />
            <StatCard label="Average commission" value={hasVendors ? `${avgCommission}%` : '—'} detail={hasVendors ? 'Across vendors in the directory' : 'Pending backend — BE-044'} tone="accent" />
          </div>

          <Panel flush>
            <div className="table-toolbar">
              <SearchBar value={query} onChange={setQuery} placeholder="Search vendor, owner or email" />
              <div className="toolbar-right">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter vendor status">
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="suspended">Suspended</option>
                  <option value="rejected">Rejected</option>
                </Select>
                <Badge tone="neutral">{filtered.length} shown</Badge>
              </div>
            </div>
            {filtered.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Vendor</th>
                      <th>Owner / contact</th>
                      <th>Category</th>
                      <th className="num">Sales</th>
                      <th className="num">Commission</th>
                      <th>KYC</th>
                      <th>Status</th>
                      <th className="align-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((vendor) => (
                      <tr key={vendor.id}>
                        <td>
                          <div>
                            <strong>{vendor.name}</strong>
                            <span className="mono muted">{vendor.id} · {vendor.state}{vendor.isChinese ? ' · China vendor' : ''}</span>
                          </div>
                        </td>
                        <td>{vendor.owner}<span className="muted block">{vendor.email}</span></td>
                        <td>{vendor.category}</td>
                        <td className="num">{formatNaira(vendor.sales)}</td>
                        <td className="num">{vendor.commissionPct}%</td>
                        <td><Badge tone={vendor.kycStatus === 'verified' ? 'success' : vendor.kycStatus === 'pending' ? 'warning' : 'danger'} dot>{vendor.kycStatus}</Badge></td>
                        <td><Badge tone={vendor.status === 'active' ? 'success' : vendor.status === 'pending' ? 'warning' : 'danger'} dot>{vendor.status}</Badge></td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className="icon-btn" onClick={() => navigateWithParams('vendor-products', { id: vendor.id })} aria-label={`View products for ${vendor.name}`} title="View vendor products">
                              <Eye size={15} />
                            </button>
                            <button type="button" className="icon-btn" onClick={() => openEdit(vendor)} aria-label={`Edit ${vendor.name}`} title="Edit vendor">
                              <Pencil size={15} />
                            </button>
                            <Button variant={vendor.status === 'suspended' ? 'secondary' : 'ghost'} size="sm" onClick={() => setSuspendTarget(vendor)}>
                              {vendor.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No vendors match" description={hasVendors ? 'Try a different search or status filter.' : 'No vendors yet — the directory loads through BE-040 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected.'} />}
          </Panel>

          <Panel title="Seller sales & performance (30d)" subtitle="Live metrics from get_seller_performance_admin (R19)" flush>
            {data.sellerPerformance.length > 0 ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Seller</th>
                      <th>KYC</th>
                      <th className="num">Live products</th>
                      <th className="num">Orders</th>
                      <th className="num">GMV</th>
                      <th className="num">Commission</th>
                      <th className="num">Earnings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.sellerPerformance].sort((a, b) => b.gmv - a.gmv).map((s) => (
                      <tr key={s.sellerId}>
                        <td><strong>{s.storeName}</strong><span className="muted block mono">{s.sellerId.slice(0, 8)}</span></td>
                        <td><Badge tone={s.verified ? 'success' : 'neutral'} dot>{s.verified ? 'verified' : 'unverified'}</Badge></td>
                        <td className="num">{formatCount(s.liveProducts)}</td>
                        <td className="num">{formatCount(s.orderCount)}</td>
                        <td className="num">{formatNaira(s.gmv)}</td>
                        <td className="num">{formatNaira(s.commission)}</td>
                        <td className="num">{formatNaira(s.earnings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No seller performance data yet" description="Seller performance loads through BE-152 once the backend is connected." />
            )}
          </Panel>
        </>
      )}

      {view === 'verification' && (
        <div className="stack">
          {pending.length ? pending.map((vendor) => {
            const qKey = queueKeyFor(vendor);
            const cap = vendor.capability ?? vendor.category;
            const typeLabel = vendor.isChinese
              ? `Chinese ${cap}`
              : cap === 'Drop'
                ? 'Dropshipper application'
                : cap === 'Aff'
                  ? 'Affiliate application'
                  : cap === 'Sell'
                    ? 'Seller application'
                    : cap;
            const infoEntries = Object.entries(vendor.supportingInfo ?? {}).filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== '');
            return (
            <Panel
              key={qKey}
              title={vendor.name}
              subtitle={`${vendor.owner} · ${vendor.email} · registered ${vendor.registeredAt}`}
              actions={<Badge tone="warning">{typeLabel}</Badge>}
            >
              <div className="verify-grid">
                <div>
                  <h3 className="subhead">Documents</h3>
                  <ul className="doc-list">
                    {vendor.docs.length > 0 ? vendor.docs.map((doc) => (
                      <li key={doc.id ?? `${doc.name}-${doc.storagePath ?? ''}`}>
                        <div>
                          <strong>{doc.name}</strong>
                          {doc.originalFilename && <span className="muted block">{doc.originalFilename}</span>}
                          <Badge tone={doc.status === 'approved' ? 'success' : doc.status === 'pending' ? 'warning' : doc.status === 'missing' ? 'neutral' : 'danger'} dot>{doc.status}</Badge>
                        </div>
                        <div className="row-actions">
                          {doc.storagePath && (
                            <Button variant="secondary" size="sm" icon={<ExternalLink size={13} />} onClick={() => void openDocument(doc.storagePath!)}>
                              View document
                            </Button>
                          )}
                          {vendor.sourceType !== 'seller_verification' && doc.status !== 'approved' && <Button variant="primary" size="sm" onClick={() => setDocStatus(vendor, doc.name, 'approved')}>Verify</Button>}
                          {vendor.sourceType !== 'seller_verification' && doc.status !== 'rejected' && <Button variant="ghost" size="sm" onClick={() => setDocStatus(vendor, doc.name, 'rejected')}>Reject</Button>}
                        </div>
                      </li>
                    )) : <li className="muted">No KYC documents uploaded yet.</li>}
                  </ul>
                </div>
                <div className="verify-side">
                  <h3 className="subhead">Submitted details</h3>
                  <dl className="meta-list">
                    <div><dt>Account type</dt><dd>{typeLabel}</dd></div>
                    <div><dt>Location</dt><dd>{vendor.state}</dd></div>
                    <div><dt>Phone</dt><dd>{vendor.phone}</dd></div>
                    <div><dt>Commission</dt><dd>{vendor.commissionPct}%</dd></div>
                    <div><dt>KYC state</dt><dd><Badge tone={vendor.kycStatus === 'verified' ? 'success' : 'warning'}>{vendor.kycStatus}</Badge></dd></div>
                    {infoEntries.map(([k, val]) => (
                      <div key={k}><dt>{k.replace(/_/g, ' ')}</dt><dd>{typeof val === 'object' ? JSON.stringify(val) : String(val)}</dd></div>
                    ))}
                  </dl>
                  <Field label="Review note (optional)" htmlFor={`rev-note-${qKey}`}>
                    <TextInput
                      id={`rev-note-${qKey}`}
                      value={reviewNotes[qKey] ?? ''}
                      onChange={(e) => setReviewNotes({ ...reviewNotes, [qKey]: e.target.value })}
                      placeholder="Add optional approval or rejection note"
                    />
                  </Field>
                  <div className="verify-actions">
                    <Button variant="primary" icon={<UserCheck size={15} />} onClick={() => approveVendor(vendor)}>Approve application</Button>
                    <Button variant="ghost" icon={<X size={15} />} onClick={() => rejectVendor(vendor)}>Reject application</Button>
                  </div>
                </div>
              </div>
            </Panel>
          ); }) : <Panel><EmptyState title="No pending vendor applications" description="Seller, dropshipper, affiliate and KYC submissions waiting for verification load through BE-047." /></Panel>}
        </div>
      )}

      {view === 'complaints' && (
        <div className="stack">
          {data.vendorComplaints.length ? data.vendorComplaints.map((complaint) => (
            <Panel key={complaint.id} title={complaint.subject} subtitle={`${complaint.vendorName} · reported by ${complaint.reporter} · ${complaint.date}`} actions={<Badge tone={complaint.status === 'resolved' ? 'success' : complaint.status === 'investigating' ? 'warning' : 'danger'} dot>{complaint.status}</Badge>}>
              <p className="complaint-detail">{complaint.detail}</p>
              <div className="complaint-foot">
                <TextInput
                  value={complaintNotes[complaint.id] ?? ''}
                  onChange={(e) => setComplaintNotes({ ...complaintNotes, [complaint.id]: e.target.value })}
                  placeholder="Add investigation note"
                  aria-label={`Investigation note for ${complaint.id}`}
                />
                <div className="row-actions">
                  {complaint.status !== 'investigating' && complaint.status !== 'resolved' && (
                    <Button variant="secondary" icon={<ShieldAlert size={15} />} onClick={() => resolveComplaint(complaint.id, 'investigating')}>Investigate</Button>
                  )}
                  {complaint.status !== 'resolved' && (
                    <Button variant="primary" icon={<Check size={15} />} onClick={() => resolveComplaint(complaint.id, 'resolved')}>Resolve</Button>
                  )}
                </div>
              </div>
            </Panel>
          )) : (
            <Panel><EmptyState title="No vendor complaints yet" description="Complaints against vendors load through BE-052, and resolutions route to BE-053 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected." /></Panel>
          )}
        </div>
      )}

      <Modal
        open={Boolean(editTarget)}
        title={editTarget ? `Edit ${editTarget.name}` : 'Edit vendor'}
        subtitle={editTarget ? `${editTarget.id} · changes save through BE-043 once the backend is connected` : ''}
        onClose={() => setEditTarget(null)}
        footer={<><Button variant="ghost" onClick={() => setEditTarget(null)}>Cancel</Button><Button variant="primary" type="submit" form="vendor-edit-form" loading={Boolean(busyLabel)}>Save vendor</Button></>}
      >
        <form id="vendor-edit-form" onSubmit={saveEdit} className="form-grid">
          <Field label="Vendor name" htmlFor="ve-name"><TextInput id="ve-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <FormRow>
            <Field label="Owner" htmlFor="ve-owner"><TextInput id="ve-owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></Field>
            <Field label="Email" htmlFor="ve-email"><TextInput id="ve-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          </FormRow>
          <FormRow>
            <Field label="Phone" htmlFor="ve-phone"><TextInput id="ve-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="State / region" htmlFor="ve-state"><TextInput id="ve-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
          </FormRow>
          <FormRow>
            <Field label="Category" htmlFor="ve-cat"><Select id="ve-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
            <Field label="Commission (%)" htmlFor="ve-comm" hint="Platform fee applied to vendor settlements"><TextInput id="ve-comm" type="number" min="0" max="30" value={form.commissionPct} onChange={(e) => setForm({ ...form, commissionPct: e.target.value })} /></Field>
          </FormRow>
        </form>
      </Modal>

      <Modal
        open={registerOpen}
        title="Register new vendor"
        subtitle="Admin-assisted seller registration · saved through BE-042 once the backend is connected"
        onClose={() => setRegisterOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setRegisterOpen(false)}>Cancel</Button><Button variant="primary" type="submit" form="vendor-register-form" loading={Boolean(busyLabel)}>Register vendor</Button></>}
      >
        <form id="vendor-register-form" onSubmit={registerVendor} className="form-grid">
          <Field label="Vendor / business name" htmlFor="vr-name"><TextInput id="vr-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kano Agro Traders" /></Field>
          <FormRow>
            <Field label="Owner name" htmlFor="vr-owner"><TextInput id="vr-owner" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></Field>
            <Field label="Email" htmlFor="vr-email"><TextInput id="vr-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          </FormRow>
          <FormRow>
            <Field label="Category" htmlFor="vr-cat"><Select id="vr-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></Field>
            <Field label="Location" htmlFor="vr-state"><TextInput id="vr-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State or country" /></Field>
          </FormRow>
          <FormRow>
            <Field label="Commission (%)" htmlFor="vr-comm"><TextInput id="vr-comm" type="number" min="0" max="30" value={form.commissionPct} onChange={(e) => setForm({ ...form, commissionPct: e.target.value })} /></Field>
            <Field label="Vendor type" htmlFor="vr-china">
              <Select id="vr-china" value={form.isChinese ? 'china' : 'local'} onChange={(e) => setForm({ ...form, isChinese: e.target.value === 'china' })}>
                <option value="local">Local Nigerian seller</option>
                <option value="china">Chinese seller (China team)</option>
              </Select>
            </Field>
          </FormRow>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(suspendTarget)}
        title={suspendTarget?.status === 'suspended' ? 'Reactivate vendor?' : 'Suspend vendor account?'}
        description={suspendTarget ? (suspendTarget.status === 'suspended' ? `${suspendTarget.name} will regain seller access.` : `${suspendTarget.name} will be blocked from selling until reactivated.`) : ''}
        confirmLabel={suspendTarget?.status === 'suspended' ? 'Reactivate vendor' : 'Suspend vendor'}
        tone={suspendTarget?.status === 'suspended' ? 'primary' : 'danger'}
        onConfirm={toggleSuspend}
        onClose={() => setSuspendTarget(null)}
      />
    </div>
  );
}

export function VendorDirectoryPage() {
  return <VendorsView view="directory" />;
}

export function VendorVerificationPage() {
  return <VendorsView view="verification" />;
}

export function VendorComplaintsPage() {
  return <VendorsView view="complaints" />;
}

export function VendorProductsPage() {
  const { data } = useApp();
  const selectedId = useHashParam('id');
  const selectedVendor = data.vendors.find((v) => v.id === selectedId);
  const products = selectedVendor ? data.products.filter((p) => p.vendorId === selectedVendor.id) : [];

  if (!selectedVendor || !products.length) {
    return (
      <div className="page">
        <PageHeader title="Vendor products" subtitle="Products uploaded by a vendor, drawn from the product catalogue." />
        <Panel flush>
          <EmptyState title="No vendor products yet" description="Vendor products load through BE-051 once the backend is connected." />
        </Panel>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={`Products by ${selectedVendor.name}`}
        subtitle={`${selectedVendor.id} · ${selectedVendor.state} · ${selectedVendor.category}`}
        actions={<Button variant="secondary" onClick={() => navigateWithParams('vendor-products', {})}>All vendors</Button>}
      />
      <Panel flush>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th><th>Status</th></tr></thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td><strong>{product.title}</strong><span className="mono muted block">{product.id}</span></td>
                  <td>{product.category}<span className="muted"> / {product.subcategory}</span></td>
                  <td className="num">{formatNaira(product.price)}</td>
                  <td className="num">{product.stock}</td>
                  <td><Badge tone={product.status === 'live' ? 'success' : product.status === 'pending' ? 'warning' : 'danger'} dot>{product.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
