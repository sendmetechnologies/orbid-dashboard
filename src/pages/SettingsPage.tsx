import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '../state/store';
import { ROLE_META, ROLE_ORDER, SECTION_META, type AdminAccount, type RoleKey, type SectionKey } from '../lib/types';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Field,
  FormRow,
  Modal,
  Notice,
  PageHeader,
  Panel,
  Select,
  TextArea,
  TextInput,
} from '../components/ui';
import { formatNaira } from '../lib/format';

const ALL_SECTIONS = Object.keys(SECTION_META) as SectionKey[];

export function HomepageContentPage() {
  const { data, attempt, backend } = useApp();

  const moveSection = (id: string, direction: -1 | 1) => {
    void attempt('Reorder homepage section', 'BE-161', () => backend.settings.reorderHomepage(id, direction));
  };

  const toggleSection = (id: string, next: boolean) => {
    void attempt('Homepage section visibility', 'BE-162', () => backend.settings.setHomepageVisible(id, next));
  };

  return (
    <div className="page">
      <PageHeader title="Homepage content" subtitle="Sections shown on the marketplace homepage, in display order." />
      <Panel flush>
        {data.homepageSections.length > 0 ? (
          <div className="section-list">
            {[...data.homepageSections].sort((a, b) => a.order - b.order).map((section, index, arr) => (
              <div className="section-item" key={section.id}>
                <div className="section-order">{section.order}</div>
                <div className="section-copy">
                  <strong>{section.title}</strong>
                  <span className="muted">{section.type} · {section.id}</span>
                </div>
                <Badge tone={section.active ? 'success' : 'neutral'} dot>{section.active ? 'visible' : 'hidden'}</Badge>
                <div className="row-actions">
                  <button type="button" className="icon-btn" onClick={() => moveSection(section.id, -1)} disabled={index === 0} aria-label={`Move ${section.title} up`}><ArrowUp size={15} /></button>
                  <button type="button" className="icon-btn" onClick={() => moveSection(section.id, 1)} disabled={index === arr.length - 1} aria-label={`Move ${section.title} down`}><ArrowDown size={15} /></button>
                  <Button variant="ghost" size="sm" onClick={() => toggleSection(section.id, !section.active)}>{section.active ? 'Hide' : 'Show'}</Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No homepage sections yet"
            description="Homepage sections load through BE-160 once the backend is connected."
          />
        )}
        <p className="panel-note panel-note-pad">Banner content and featured products/vendors are managed in Promotions. Section order persists through BE-161 and visibility through BE-162 once the backend is connected.</p>
      </Panel>
    </div>
  );
}

export function SiteInfoPage() {
  const { attempt, backend, toast, busyLabel } = useApp();
  const [siteForm, setSiteForm] = useState({ siteName: '', supportEmail: '', supportPhone: '' });

  const saveSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteForm.siteName.trim() || !siteForm.supportEmail.trim()) { toast('Site name and support email are required.', 'danger'); return; }
    void attempt('Save site information', 'BE-164', () => backend.settings.updateSiteInfo({
      siteName: siteForm.siteName.trim(),
      supportEmail: siteForm.supportEmail.trim(),
      supportPhone: siteForm.supportPhone.trim(),
    }));
  };

  return (
    <div className="page">
      <PageHeader title="Site information" subtitle="Public support details and site identity." />
      <section className="split-grid">
        <Panel title="Website information" subtitle="Public contact details">
          <form className="stack-form" onSubmit={saveSite}>
            <Field label="Site name" htmlFor="site-name"><TextInput id="site-name" value={siteForm.siteName} onChange={(e) => setSiteForm({ ...siteForm, siteName: e.target.value })} /></Field>
            <FormRow>
              <Field label="Support email" htmlFor="site-email"><TextInput id="site-email" type="email" value={siteForm.supportEmail} onChange={(e) => setSiteForm({ ...siteForm, supportEmail: e.target.value })} /></Field>
              <Field label="Support phone" htmlFor="site-phone"><TextInput id="site-phone" value={siteForm.supportPhone} onChange={(e) => setSiteForm({ ...siteForm, supportPhone: e.target.value })} /></Field>
            </FormRow>
            <Button type="submit" variant="primary" icon={<Save size={15} />} loading={Boolean(busyLabel)}>Save site information</Button>
          </form>
        </Panel>
        <Panel title="Public contact display" subtitle="How support details appear to customers">
          <div className="contact-preview">
            <strong>{siteForm.siteName.trim() || '—'}</strong>
            <span>Need help with an order or account?</span>
            <div><span>Email</span><strong>{siteForm.supportEmail.trim() || '—'}</strong></div>
            <div><span>Phone</span><strong>{siteForm.supportPhone.trim() || '—'}</strong></div>
            <div><span>Hours</span><strong>—</strong></div>
          </div>
          <p className="panel-note">Current saved values are pending BE-163/BE-175 and render '—' until the backend is connected. Edits persist through BE-164.</p>
        </Panel>
      </section>
    </div>
  );
}

export function FaqsPage() {
  const { data, attempt, backend, toast, busyLabel } = useApp();
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', category: 'Buying' });

  const addFaq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.question.trim() || !faqForm.answer.trim()) { toast('Add both a question and an answer.', 'danger'); return; }
    void attempt('Add FAQ', 'BE-166', () => backend.settings.createFaq({
      question: faqForm.question.trim(),
      answer: faqForm.answer.trim(),
      category: faqForm.category,
    }));
  };

  const removeFaq = (id: string) => {
    void attempt('Delete FAQ', 'BE-167', () => backend.settings.deleteFaq(id));
  };

  return (
    <div className="page">
      <PageHeader title="FAQs & support details" subtitle="Help content shown to buyers and vendors." />
      <section className="split-grid">
        <Panel title="FAQ entries" subtitle="Customer help content" flush>
          <div className="faq-list">
            {data.faqs.length > 0 ? (
              data.faqs.map((faq) => (
                <article className="faq-item" key={faq.id}>
                  <div>
                    <Badge tone="neutral">{faq.category}</Badge>
                    <strong>{faq.question}</strong>
                    <p>{faq.answer}</p>
                  </div>
                  <button type="button" className="icon-btn icon-btn-danger" onClick={() => removeFaq(faq.id)} aria-label={`Delete FAQ ${faq.question}`}><Trash2 size={15} /></button>
                </article>
              ))
            ) : (
              <EmptyState
                title="No FAQ entries yet"
                description="FAQ entries load through BE-165 once the backend is connected."
              />
            )}
          </div>
        </Panel>
        <Panel title="Add FAQ" subtitle="New help entry for the customer support hub">
          <form className="stack-form" onSubmit={addFaq}>
            <Field label="Category" htmlFor="faq-cat">
              <Select id="faq-cat" value={faqForm.category} onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}>
                <option>Buying</option><option>Orders</option><option>Vendors</option><option>Delivery</option><option>Payments</option>
              </Select>
            </Field>
            <Field label="Question" htmlFor="faq-q"><TextInput id="faq-q" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} placeholder="e.g. How do I track my delivery?" /></Field>
            <Field label="Answer" htmlFor="faq-a"><TextArea id="faq-a" rows={4} value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} placeholder="Clear, actionable answer" /></Field>
            <Button type="submit" variant="primary" icon={<Plus size={15} />} loading={Boolean(busyLabel)}>Add FAQ</Button>
          </form>
        </Panel>
      </section>
    </div>
  );
}

export function PoliciesPage() {
  const { attempt, backend, busyLabel } = useApp();
  const [terms, setTerms] = useState('');
  const [privacy, setPrivacy] = useState('');

  const savePolicies = (e: React.FormEvent) => {
    e.preventDefault();
    void attempt('Save policies & terms', 'BE-169', () => backend.settings.updatePolicies({ terms: terms.trim(), privacy: privacy.trim() }));
  };

  return (
    <div className="page">
      <PageHeader title="Policies & terms" subtitle="Editable platform legal content." />
      <section className="split-grid">
        <Panel title="Terms of use" subtitle="Displayed to customers">
          <TextArea rows={12} value={terms} onChange={(e) => setTerms(e.target.value)} aria-label="Terms of use" />
          <p className="panel-note">Saved policy content loads through BE-168 once the backend is connected.</p>
        </Panel>
        <Panel title="Privacy policy" subtitle="Displayed to customers">
          <TextArea rows={12} value={privacy} onChange={(e) => setPrivacy(e.target.value)} aria-label="Privacy policy" />
          <div className="row-actions row-actions-start policy-actions">
            <Button variant="primary" icon={<Save size={15} />} onClick={savePolicies} loading={Boolean(busyLabel)}>Save policies & terms</Button>
            <Badge tone="neutral">Pending BE-168</Badge>
          </div>
        </Panel>
      </section>
    </div>
  );
}

export function AdminAccountsPage() {
  const { data, attempt, backend, toast, busyLabel } = useApp();
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', role: 'product_admin' as AdminAccount['role'] });
  const [disableTarget, setDisableTarget] = useState<AdminAccount | null>(null);

  const roleLabel = (role: AdminAccount['role']) => role === 'accountant' ? 'Accountant (Finance Admin alias)' : ROLE_META[role].label;

  const addAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminForm.name.trim() || !adminForm.email.trim()) { toast('Admin name and email are required.', 'danger'); return; }
    const result = await attempt('Create admin account', 'BE-171', () => backend.settings.createAdmin({
      name: adminForm.name.trim(),
      email: adminForm.email.trim().toLowerCase(),
      role: adminForm.role,
    }));
    if (result.ok) {
      setAdminOpen(false);
      setAdminForm({ name: '', email: '', role: 'product_admin' });
    }
  };

  const changeAdminRole = (admin: AdminAccount, role: AdminAccount['role']) => {
    void attempt('Change admin role', 'BE-172', () => backend.settings.updateAdminRole(admin.id, role, admin.role));
  };

  const toggleAdminStatus = () => {
    const target = disableTarget;
    if (!target) return;
    const next: AdminAccount['status'] = target.status === 'active' ? 'disabled' : 'active';
    void attempt('Change admin status', 'BE-173', () => backend.settings.setAdminStatus(target.id, next));
    setDisableTarget(null);
  };

  const resendInvite = (admin: AdminAccount) => {
    if (!admin.email || admin.email === '—') {
      toast('Admin email is required to resend an invite.', 'danger');
      return;
    }
    void attempt('Resend admin invite', 'BE-171', () => backend.settings.resendAdminInvite({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    }));
  };

  return (
    <div className="page">
      <PageHeader
        title="Admin accounts"
        subtitle="Staff accounts with scoped admin access."
        actions={<Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdminOpen(true)}>Add admin</Button>}
      />
      <Panel flush>
        {data.admins.length > 0 ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Admin</th><th>Email</th><th>Role / scope</th><th>Last active</th><th>Status</th><th className="align-right">Action</th></tr></thead>
              <tbody>
                {data.admins.map((admin) => (
                  <tr key={admin.assignmentKey ?? `${admin.id}:${admin.role}`}>
                    <td>
                      <strong>{admin.name}</strong>
                      <span className="muted block mono">{admin.id}</span>
                      {admin.wasInvited && (
                        <span className="muted block">
                          {admin.inviteAccepted ? 'Invite accepted' : 'Invite pending'}
                        </span>
                      )}
                    </td>
                    <td>{admin.email}</td>
                    <td>
                      <Select value={admin.role} onChange={(e) => changeAdminRole(admin, e.target.value as AdminAccount['role'])} aria-label={`Role for ${admin.name}`}>
                        {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLE_META[r].label}</option>)}
                        <option value="accountant">Accountant (Finance Admin alias)</option>
                      </Select>
                      <span className="muted block">{roleLabel(admin.role)}</span>
                    </td>
                    <td>{admin.lastActive}</td>
                    <td><Badge tone={admin.status === 'active' ? 'success' : 'danger'} dot>{admin.status}</Badge></td>
                    <td className="align-right">
                      <div className="row-actions">
                        {admin.inviteAccepted ? (
                          <Badge tone="success">Invite accepted</Badge>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => resendInvite(admin)} loading={Boolean(busyLabel)}>Resend invite</Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => setDisableTarget(admin)}>{admin.status === 'active' ? 'Disable' : 'Enable'}</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No admin accounts yet"
            description="Admin accounts load through BE-170 once the backend is connected."
          />
        )}
      </Panel>

      <Modal
        open={adminOpen}
        title="Add admin account"
        subtitle="Invitation-only access · persists through BE-171"
        onClose={() => setAdminOpen(false)}
        footer={<><Button variant="ghost" onClick={() => setAdminOpen(false)}>Cancel</Button><Button variant="primary" type="submit" form="admin-form" loading={Boolean(busyLabel)}>Add admin</Button></>}
      >
        <form id="admin-form" onSubmit={addAdmin} className="form-grid">
          <Field label="Full name" htmlFor="adm-name"><TextInput id="adm-name" value={adminForm.name} onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })} placeholder="e.g. Tolu Adebayo" /></Field>
          <Field label="Work email" htmlFor="adm-email"><TextInput id="adm-email" type="email" value={adminForm.email} onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })} placeholder="name@sendme.ng" /></Field>
          <Field label="Role / scope" htmlFor="adm-role">
            <Select id="adm-role" value={adminForm.role} onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value as AdminAccount['role'] })}>
              {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLE_META[r].label} — {ROLE_META[r].responsibility}</option>)}
              <option value="accountant">Accountant (Finance Admin alias)</option>
            </Select>
          </Field>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(disableTarget)}
        title={disableTarget?.status === 'active' ? 'Disable admin account?' : 'Enable admin account?'}
        description={disableTarget ? (disableTarget.status === 'active' ? `${disableTarget.name} will lose admin access immediately.` : `${disableTarget.name} will regain admin access with their existing role scope.`) : ''}
        confirmLabel={disableTarget?.status === 'active' ? 'Disable admin' : 'Enable admin'}
        tone={disableTarget?.status === 'active' ? 'danger' : 'primary'}
        onConfirm={toggleAdminStatus}
        onClose={() => setDisableTarget(null)}
      />
    </div>
  );
}

export function PermissionsPage() {
  const sectionAllowed = (role: RoleKey, section: SectionKey) => ROLE_META[role].sections.includes(section);

  return (
    <div className="page">
      <PageHeader title="Role permissions" subtitle="Which workspace each admin role can open." />
      <Panel flush>
        <div className="table-wrap">
          <table className="table permission-table">
            <thead>
              <tr>
                <th>Section</th>
                {ROLE_ORDER.map((role) => <th key={role} className="permission-head">{ROLE_META[role].short}<span>{ROLE_META[role].label}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {ALL_SECTIONS.map((section) => (
                <tr key={section}>
                  <td><strong>{SECTION_META[section].short}</strong></td>
                  {ROLE_ORDER.map((role) => (
                    <td key={role} className="permission-cell">
                      {sectionAllowed(role, section) ? <span className="perm-yes" aria-label="Allowed">✓</span> : <span className="perm-no" aria-label="Not allowed">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel-note panel-note-pad">This matrix is static design configuration (ROLE_META/SECTION_META). Live permission reads are wired to BE-174 and real authorization is enforced server-side in M2. Accountant is an alias/subset of Finance Admin for reporting duties. Chinese Team Manager is scoped to Chinese seller approvals and withdrawal approvals.</p>
      </Panel>
    </div>
  );
}

export function PaymentSettingsPage() {
  const { data, attempt, backend, toast, busyLabel } = useApp();
  const [paymentForm, setPaymentForm] = useState({
    deliveryFee: '',
    minWithdrawal: '',
    escrowWindowHours: '',
    sendmeEnabled: '' as '' | 'enabled' | 'disabled',
  });

  const finSet = data.financeSettings;
  const cat = data.commissionCatalogue;
  const topNodes = cat ? cat.nodes.filter((n) => n.level === 1 && n.active) : [];

  const savePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.deliveryFee.trim() || !paymentForm.minWithdrawal.trim() || !paymentForm.escrowWindowHours.trim() || !paymentForm.sendmeEnabled) {
      toast('Fill every payment setting before saving.', 'danger');
      return;
    }
    void attempt('Save payment & delivery settings', 'BE-176', () => backend.settings.updatePaymentSettings({
      deliveryFee: Math.max(0, Number(paymentForm.deliveryFee) || 0),
      minWithdrawal: Math.max(0, Number(paymentForm.minWithdrawal) || 0),
      escrowWindowHours: Math.max(1, Number(paymentForm.escrowWindowHours) || 1),
      sendmeEnabled: paymentForm.sendmeEnabled === 'enabled',
    }));
  };

  return (
    <div className="page">
      <PageHeader title="Payment & delivery settings" subtitle="Platform-wide defaults for checkout, escrow, finance engine and delivery." />
      <section className="split-grid">
        <Panel title="Configuration" subtitle="Applied to new orders and withdrawals">
          <form className="stack-form" onSubmit={savePayment}>
            <FormRow>
              <Field label="Default delivery fee (₦)" htmlFor="set-fee"><TextInput id="set-fee" type="number" min="0" value={paymentForm.deliveryFee} onChange={(e) => setPaymentForm({ ...paymentForm, deliveryFee: e.target.value })} /></Field>
              <Field label="Minimum withdrawal (₦)" htmlFor="set-min-wd"><TextInput id="set-min-wd" type="number" min="0" value={paymentForm.minWithdrawal} onChange={(e) => setPaymentForm({ ...paymentForm, minWithdrawal: e.target.value })} /></Field>
            </FormRow>
            <FormRow>
              <Field label="Escrow dispute window (hours)" htmlFor="set-escrow"><TextInput id="set-escrow" type="number" min="1" value={paymentForm.escrowWindowHours} onChange={(e) => setPaymentForm({ ...paymentForm, escrowWindowHours: e.target.value })} /></Field>
              <Field label="SendMe delivery" htmlFor="set-sendme">
                <Select id="set-sendme" value={paymentForm.sendmeEnabled} onChange={(e) => setPaymentForm({ ...paymentForm, sendmeEnabled: e.target.value as '' | 'enabled' | 'disabled' })}>
                  <option value="" disabled>Select…</option>
                  <option value="enabled">Enabled</option>
                  <option value="disabled">Disabled</option>
                </Select>
              </Field>
            </FormRow>
            <Button type="submit" variant="primary" icon={<Save size={15} />} loading={Boolean(busyLabel)}>Save payment & delivery settings</Button>
          </form>
        </Panel>
        <Panel title="Finance engine & delivery defaults" subtitle={finSet ? `Engine v${finSet.engineVersion} (live)` : 'Read-only summary of saved defaults'}>
          <dl className="meta-list">
            <div><dt>Finance engine</dt><dd>{finSet ? <Badge tone={finSet.financeEngineEnabled ? 'success' : 'neutral'} dot>{finSet.financeEngineEnabled ? 'enabled' : 'disabled'}</Badge> : '—'}</dd></div>
            <div><dt>VAT rate</dt><dd>{finSet ? `${(finSet.vatBps / 100).toFixed(2)}% (${finSet.vatInclusivePricing ? 'inclusive' : 'exclusive'})` : '—'}</dd></div>
            <div><dt>Goods tax</dt><dd>{finSet ? (finSet.goodsTaxEnabled && finSet.goodsTaxBps != null ? `${(finSet.goodsTaxBps / 100).toFixed(2)}%` : 'disabled') : '—'}</dd></div>
            <div><dt>Affiliate fee</dt><dd>{finSet && finSet.affiliateFeeBps != null ? `${(finSet.affiliateFeeBps / 100).toFixed(2)}%` : '—'}</dd></div>
            <div><dt>Delivery fee</dt><dd>{formatNaira(data.settings?.deliveryFee ?? null)}</dd></div>
            <div><dt>Minimum withdrawal</dt><dd>{formatNaira(data.settings?.minWithdrawal ?? null)}</dd></div>
            <div><dt>Escrow dispute window</dt><dd>{data.settings?.escrowWindowHours != null ? `${data.settings.escrowWindowHours} hours` : '—'}</dd></div>
            <div><dt>SendMe</dt><dd>{data.settings?.sendmeEnabled != null ? <Badge tone={data.settings.sendmeEnabled ? 'success' : 'neutral'} dot>{data.settings.sendmeEnabled ? 'enabled' : 'disabled'}</Badge> : '—'}</dd></div>
          </dl>
          <p className="panel-note">Finance engine settings load from get_orbid_finance_settings() (BE-175). Delivery defaults remain '—' until BE-163 is connected; edits persist through BE-176.</p>
          <Notice tone="warning">No real payment provider, bank credential or money movement is connected.</Notice>
        </Panel>
      </section>

      <Panel
        title="Commission catalogue"
        subtitle={cat ? `Version ${cat.catalogueVersion} · ${cat.nodes.length} nodes (${cat.quarantinedCount} quarantined)` : 'Effective platform commission rates by category node'}
        flush
      >
        {cat && topNodes.length > 0 ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Node</th><th>Category</th><th className="num">E-commerce</th><th className="num">Split Share</th><th className="num">Auction</th></tr></thead>
              <tbody>
                {topNodes.map((node) => {
                  const p = cat.policies[node.id] ?? {};
                  const fmtRate = (m: string) => (p[m] ? `${(p[m].rateBps / 100).toFixed(2)}%` : '—');
                  return (
                    <tr key={node.id}>
                      <td className="mono">{node.id}</td>
                      <td><strong>{node.label}</strong><span className="muted block">{node.sourceTag}</span></td>
                      <td className="num">{fmtRate('E')}</td>
                      <td className="num">{fmtRate('S')}</td>
                      <td className="num">{fmtRate('A')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Commission catalogue not loaded"
            description="Commission nodes and policies load through get_orbid_commission_catalogue() (BE-175) once connected."
          />
        )}
      </Panel>
    </div>
  );
}
