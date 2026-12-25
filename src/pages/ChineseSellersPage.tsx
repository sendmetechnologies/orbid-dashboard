import { useMemo, useState } from 'react';
import { Check, Eye, Pencil, UserCheck, X } from 'lucide-react';
import { useApp } from '../state/store';
import { navigateWithParams } from '../lib/hash';
import type { VendorRecord, VendorStatus, WithdrawalRecord } from '../lib/types';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  FormRow,
  Modal,
  PageHeader,
  Panel,
  SearchBar,
  TextArea,
  TextInput,
} from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'approvals' | 'sellers' | 'withdrawals';

function ChineseView({ view }: { view: View }) {
  const { data, backend, attempt, toast } = useApp();
  const [query, setQuery] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState<{ item: WithdrawalRecord; action: 'approve' | 'reject' } | null>(null);
  const [note, setNote] = useState('');
  const [editSeller, setEditSeller] = useState<VendorRecord | null>(null);
  const [editForm, setEditForm] = useState({ name: '', owner: '', email: '', phone: '', state: '', commissionPct: '0' });

  const chineseVendors = data.vendors.filter((v) => v.isChinese);
  const pendingSellers = chineseVendors.filter((v) => v.status === 'pending');
  const managerQueue = data.withdrawals.filter((w) => w.isChinese && w.status === 'forwarded');

  const filteredSellers = useMemo(() => chineseVendors.filter((v) => {
    const q = query.trim().toLowerCase();
    return !q || [v.name, v.owner, v.email, v.id, v.state].some((x) => x.toLowerCase().includes(q));
  }), [chineseVendors, query]);

  const approveSeller = async (vendor: VendorRecord) => {
    await attempt('Approve Chinese seller', 'BE-111', () => backend.chinese.approveSeller(vendor.id));
  };

  const rejectSeller = async (vendor: VendorRecord) => {
    await attempt('Reject Chinese seller', 'BE-112', () => backend.chinese.rejectSeller(vendor.id, 'Application rejected'));
  };

  const toggleSellerStatus = async (vendor: VendorRecord) => {
    const next: VendorStatus = vendor.status === 'suspended' ? 'active' : 'suspended';
    await attempt('Set Chinese seller status', 'BE-115', () => backend.chinese.setSellerStatus(vendor.id, next));
  };

  const openEditSeller = (vendor: VendorRecord) => {
    setEditSeller(vendor);
    setEditForm({ name: vendor.name, owner: vendor.owner, email: vendor.email, phone: vendor.phone, state: vendor.state, commissionPct: String(vendor.commissionPct) });
  };

  const saveSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSeller) return;
    const pct = Number(editForm.commissionPct);
    if (!editForm.name.trim() || Number.isNaN(pct) || pct < 0 || pct > 30) {
      toast('Enter a seller name and a valid commission between 0 and 30%.', 'danger');
      return;
    }
    const target = editSeller;
    const patch = { name: editForm.name.trim(), owner: editForm.owner.trim(), email: editForm.email.trim(), phone: editForm.phone.trim(), state: editForm.state.trim(), commissionPct: pct };
    const result = await attempt('Update Chinese seller', 'BE-114', () => backend.chinese.updateSeller(target.id, patch));
    if (result.ok) setEditSeller(null);
  };

  const decideWithdrawal = async () => {
    if (!withdrawTarget) return;
    const { item, action } = withdrawTarget;
    const result = await attempt('Decide Chinese withdrawal', 'BE-117', () => backend.chinese.decideWithdrawal(item.id, action === 'approve' ? 'approved' : 'rejected', note.trim() || undefined));
    if (result.ok) {
      setWithdrawTarget(null);
      setNote('');
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={view === 'approvals' ? 'Chinese seller approvals' : view === 'sellers' ? 'Chinese sellers' : 'Chinese withdrawal approvals'}
        subtitle={
          view === 'approvals' ? 'Approve or reject Chinese seller applications.'
            : view === 'sellers' ? 'Manage Chinese seller accounts and performance.'
              : 'Withdrawals forwarded by operations; approve or reject each Chinese seller payout.'
        }
        actions={<Badge tone="info">Chinese Team Manager scope</Badge>}
      />

      {view === 'approvals' && (
        <div className="stack">
          {pendingSellers.length ? pendingSellers.map((vendor) => (
            <Panel key={vendor.id} title={vendor.name} subtitle={`${vendor.owner} · ${vendor.email} · ${vendor.state} · registered ${vendor.registeredAt}`} actions={<Badge tone="warning">Awaiting approval</Badge>}>
              <div className="verify-grid">
                <div>
                  <h3 className="subhead">Documents</h3>
                  <ul className="doc-list">
                    {vendor.docs.map((doc) => (
                      <li key={doc.name}>
                        <div><strong>{doc.name}</strong><Badge tone={doc.status === 'approved' ? 'success' : doc.status === 'pending' ? 'warning' : doc.status === 'missing' ? 'neutral' : 'danger'} dot>{doc.status}</Badge></div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="verify-side">
                  <h3 className="subhead">Seller check</h3>
                  <dl className="meta-list">
                    <div><dt>Category</dt><dd>{vendor.category}</dd></div>
                    <div><dt>Location</dt><dd>{vendor.state}</dd></div>
                    <div><dt>Commission</dt><dd>{vendor.commissionPct}%</dd></div>
                    <div><dt>KYC state</dt><dd><Badge tone="warning">{vendor.kycStatus}</Badge></dd></div>
                  </dl>
                  <div className="verify-actions">
                    <Button variant="primary" icon={<UserCheck size={15} />} onClick={() => approveSeller(vendor)}>Approve seller</Button>
                    <Button variant="ghost" icon={<X size={15} />} onClick={() => rejectSeller(vendor)}>Reject</Button>
                  </div>
                  <p className="panel-note">Approval routes through BE-111 (chinese.approveSeller); the backend activates the seller and reviews their submitted products.</p>
                </div>
              </div>
            </Panel>
          )) : <Panel><EmptyState title="No Chinese seller approvals loaded" description="Applications awaiting approval arrive via BE-110 (chinese.approvalQueue) — pending backend connection." /></Panel>}
        </div>
      )}

      {view === 'sellers' && (
        <Panel flush>
          <div className="table-toolbar">
            <SearchBar value={query} onChange={setQuery} placeholder="Search Chinese seller, owner or ID" />
            <Badge tone="neutral">{filteredSellers.length ? formatCount(filteredSellers.length) : '—'} sellers</Badge>
          </div>
          {filteredSellers.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Chinese seller</th><th>Owner / contact</th><th>Location</th><th className="num">Sales</th><th className="num">Products</th><th className="num">Commission</th><th>Status</th><th className="align-right">Actions</th></tr></thead>
                <tbody>
                  {filteredSellers.map((vendor) => (
                    <tr key={vendor.id}>
                      <td><strong>{vendor.name}</strong><span className="mono muted block">{vendor.id}</span></td>
                      <td>{vendor.owner}<span className="muted block">{vendor.email}</span></td>
                      <td>{vendor.state}</td>
                      <td className="num">{formatNaira(vendor.sales)}</td>
                      <td className="num">{formatCount(data.products.filter((p) => p.vendorId === vendor.id).length)}</td>
                      <td className="num">{vendor.commissionPct}%</td>
                      <td><Badge tone={vendor.status === 'active' ? 'success' : vendor.status === 'pending' ? 'warning' : 'danger'} dot>{vendor.status}</Badge></td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="icon-btn" onClick={() => navigateWithParams('vendor-products', { id: vendor.id })} aria-label={`View products for ${vendor.name}`} title="View seller products"><Eye size={15} /></button>
                          <button type="button" className="icon-btn" onClick={() => openEditSeller(vendor)} aria-label={`Edit ${vendor.name}`} title="Edit Chinese seller"><Pencil size={15} /></button>
                          <Button variant={vendor.status === 'suspended' ? 'secondary' : 'ghost'} size="sm" onClick={() => toggleSellerStatus(vendor)}>{vendor.status === 'suspended' ? 'Reactivate' : 'Suspend'}</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No Chinese sellers loaded" description="The Chinese seller directory arrives via BE-113 (chinese.sellers) — pending backend connection. Sellers matching your search appear here." />}
        </Panel>
      )}

      {view === 'withdrawals' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Withdrawals forwarded by operations; approve or reject each Chinese seller payout.</span>
            <Badge tone="warning">{managerQueue.length ? formatCount(managerQueue.length) : '—'} awaiting your decision</Badge>
          </div>
          {data.withdrawals.filter((w) => w.isChinese).length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Withdrawal</th><th>Seller</th><th className="num">Amount</th><th>Destination</th><th>Status</th><th>Approval path</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.withdrawals.filter((w) => w.isChinese).map((withdrawal) => (
                    <tr key={withdrawal.id}>
                      <td><strong className="mono">{withdrawal.reference}</strong><span className="muted block">{withdrawal.requestedAt}</span></td>
                      <td><strong>{withdrawal.vendor}</strong></td>
                      <td className="num">{formatNaira(withdrawal.amount)}</td>
                      <td>{withdrawal.bank}</td>
                      <td><Badge tone={withdrawal.status === 'approved' || withdrawal.status === 'paid' ? 'success' : withdrawal.status === 'rejected' ? 'danger' : withdrawal.status === 'forwarded' ? 'info' : 'warning'} dot>{withdrawal.status}</Badge></td>
                      <td className="cell-wrap">
                        {withdrawal.status === 'submitted' && 'Waiting for operations to process and forward'}
                        {withdrawal.status === 'forwarded' && `Forwarded ${withdrawal.forwardedAt ?? ''} · awaiting Chinese Team Manager`}
                        {(withdrawal.status === 'approved' || withdrawal.status === 'paid') && `Approved by ${withdrawal.decidedBy ?? 'Chinese Team Manager'}`}
                        {withdrawal.status === 'rejected' && `Rejected: ${withdrawal.note ?? 'No note'}`}
                      </td>
                      <td>
                        {withdrawal.status === 'forwarded' ? (
                          <div className="row-actions">
                            <Button variant="primary" size="sm" icon={<Check size={14} />} onClick={() => { setWithdrawTarget({ item: withdrawal, action: 'approve' }); setNote(''); }}>Approve</Button>
                            <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={() => { setWithdrawTarget({ item: withdrawal, action: 'reject' }); setNote(''); }}>Reject</Button>
                          </div>
                        ) : (
                          <span className="muted">{withdrawal.status === 'submitted' ? 'Operations queue' : 'Decided'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No Chinese seller withdrawals loaded" description="Forwarded Chinese seller withdrawal requests arrive via BE-116 (chinese.withdrawals) — pending backend connection." />}
        </Panel>
      )}

      <Modal
        open={Boolean(withdrawTarget)}
        title={withdrawTarget?.action === 'approve' ? 'Approve Chinese seller withdrawal' : 'Reject Chinese seller withdrawal'}
        subtitle={withdrawTarget ? `${withdrawTarget.item.reference} · ${withdrawTarget.item.vendor} · ${formatNaira(withdrawTarget.item.amount)} · ${withdrawTarget.item.bank}` : ''}
        onClose={() => setWithdrawTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setWithdrawTarget(null)}>Cancel</Button>
            <Button variant={withdrawTarget?.action === 'approve' ? 'primary' : 'danger'} onClick={decideWithdrawal}>
              {withdrawTarget?.action === 'approve' ? 'Approve withdrawal' : 'Reject withdrawal'}
            </Button>
          </>
        }
      >
        <Field label="Manager note" htmlFor="cm-note">
          <TextArea id="cm-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={withdrawTarget?.action === 'approve' ? 'Approval note for operations and seller' : 'Reason for rejection'} />
        </Field>
        <p className="panel-note">This is the Chinese Team Manager decision step. Decisions are recorded through BE-117 (chinese.decideWithdrawal); Finance processes payment after an approval is recorded.</p>
      </Modal>

      <Modal
        open={Boolean(editSeller)}
        title={editSeller ? `Edit ${editSeller.name}` : 'Edit Chinese seller'}
        subtitle="Chinese Team Manager edit · saved through BE-114"
        onClose={() => setEditSeller(null)}
        footer={<><Button variant="ghost" onClick={() => setEditSeller(null)}>Cancel</Button><Button variant="primary" type="submit" form="cm-edit-form">Save seller</Button></>}
      >
        <form id="cm-edit-form" onSubmit={saveSeller} className="form-grid">
          <Field label="Seller name" htmlFor="cm-name"><TextInput id="cm-name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></Field>
          <FormRow>
            <Field label="Owner" htmlFor="cm-owner"><TextInput id="cm-owner" value={editForm.owner} onChange={(e) => setEditForm({ ...editForm, owner: e.target.value })} /></Field>
            <Field label="Email" htmlFor="cm-email"><TextInput id="cm-email" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></Field>
          </FormRow>
          <FormRow>
            <Field label="Location" htmlFor="cm-state"><TextInput id="cm-state" value={editForm.state} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })} /></Field>
            <Field label="Commission (%)" htmlFor="cm-pct"><TextInput id="cm-pct" type="number" min="0" max="30" value={editForm.commissionPct} onChange={(e) => setEditForm({ ...editForm, commissionPct: e.target.value })} /></Field>
          </FormRow>
          <Field label="Phone" htmlFor="cm-phone"><TextInput id="cm-phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></Field>
        </form>
      </Modal>
    </div>
  );
}

export function ChineseApprovalsPage() {
  return <ChineseView view="approvals" />;
}

export function ChineseSellersPage() {
  return <ChineseView view="sellers" />;
}

export function ChineseWithdrawalsPage() {
  return <ChineseView view="withdrawals" />;
}
