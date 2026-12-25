import { useMemo, useState } from 'react';
import { MessageSquare, UserCheck } from 'lucide-react';
import { useApp } from '../state/store';
import { navigateWithParams, useHashParam } from '../lib/hash';
import type { CustomerRecord, SupportTicket } from '../lib/types';
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  SearchBar,
  StatCard,
  TextArea,
  TextInput,
} from '../components/ui';
import { formatNaira } from '../lib/format';

type View = 'directory' | 'support' | 'activity';

function CustomersView({ view }: { view: View }) {
  const { data, backend, attempt, toast } = useApp();
  const [query, setQuery] = useState('');
  const [suspendTarget, setSuspendTarget] = useState<CustomerRecord | null>(null);
  const [ticketTarget, setTicketTarget] = useState<SupportTicket | null>(null);
  const [ticketReply, setTicketReply] = useState('');

  const filtered = useMemo(() => data.customers.filter((c) => {
    const q = query.trim().toLowerCase();
    return !q || [c.name, c.email, c.phone, c.id, c.state].some((x) => x.toLowerCase().includes(q));
  }), [data.customers, query]);

  const active = data.customers.filter((c) => c.status === 'active').length;
  const suspended = data.customers.filter((c) => c.status === 'suspended').length;
  const openTickets = data.supportTickets.filter((t) => t.status !== 'resolved').length;
  const hasCustomers = data.customers.length > 0;
  const hasTickets = data.supportTickets.length > 0;
  const activityRows = data.customers.flatMap((customer) => customer.activities.map((activity, index) => ({
    key: `${customer.id}-${index}`,
    customer,
    activity,
  })));

  const toggleSuspend = () => {
    if (!suspendTarget) return;
    const reactivating = suspendTarget.status === 'suspended';
    void attempt(
      reactivating ? 'Reactivate customer' : 'Suspend customer',
      reactivating ? 'BE-064' : 'BE-063',
      () => (reactivating ? backend.customers.reactivate(suspendTarget.id) : backend.customers.suspend(suspendTarget.id)),
    );
  };

  const updateTicketStatus = (ticket: SupportTicket, status: SupportTicket['status'], response?: string) => {
    if (response !== undefined) {
      void attempt('Respond to ticket', 'BE-067', () => backend.customers.respondSupport(ticket.id, response));
    } else {
      void attempt('Update ticket status', 'BE-068', () => backend.customers.setSupportStatus(ticket.id, status));
    }
    setTicketTarget(null);
    setTicketReply('');
  };

  return (
    <div className="page">
      <PageHeader
        title={view === 'directory' ? 'Customer directory' : view === 'support' ? 'Customer support' : 'Customer activity'}
        subtitle={
          view === 'directory'
            ? 'Registered customers, account status and quick account actions.'
            : view === 'support'
              ? 'Customer support tickets and complaint responses.'
              : 'Recent customer activity and purchase history signals.'
        }
      />

      {view === 'directory' && (
        <>
          <div className="stat-row">
            <StatCard label="Active customers" value={hasCustomers ? active.toLocaleString() : '—'} detail={hasCustomers ? `${data.customers.length} records loaded` : 'Pending backend — BE-060'} tone="success" />
            <StatCard label="Suspended accounts" value={hasCustomers ? suspended.toLocaleString() : '—'} detail={hasCustomers ? 'Blocked from buying and disputes' : 'Pending backend — BE-060'} tone="danger" />
            <StatCard label="Open support tickets" value={hasTickets ? openTickets.toLocaleString() : '—'} detail={hasTickets ? `${data.supportTickets.length} tickets total` : 'Pending backend — BE-065'} tone="warning" />
            <StatCard label="Average lifetime spend" value={formatNaira(hasCustomers ? data.customers.reduce((s, c) => s + c.spend, 0) / data.customers.length : null)} detail={hasCustomers ? 'Across loaded customers' : 'Pending backend — BE-061'} tone="accent" />
          </div>

          <Panel flush>
            <div className="table-toolbar">
              <SearchBar value={query} onChange={setQuery} placeholder="Search customer, email or ID" />
              <Badge tone="neutral">{filtered.length} shown</Badge>
            </div>
            {filtered.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Customer</th><th>Contact</th><th>State</th><th className="num">Orders</th><th className="num">Lifetime spend</th><th>Last active</th><th>Status</th><th className="align-right">Actions</th></tr>
                  </thead>
                  <tbody>
                    {filtered.map((customer) => (
                      <tr key={customer.id}>
                        <td>
                          <div className="person-cell">
                            <Avatar name={customer.name} tone={customer.status === 'active' ? 'blue' : 'neutral'} />
                            <div><strong>{customer.name}</strong><span className="mono muted">{customer.id}</span></div>
                          </div>
                        </td>
                        <td>{customer.email}<span className="muted block">{customer.phone}</span></td>
                        <td>{customer.state}</td>
                        <td className="num">{customer.orders}</td>
                        <td className="num">{formatNaira(customer.spend)}</td>
                        <td>{customer.lastActive}</td>
                        <td><Badge tone={customer.status === 'active' ? 'success' : 'danger'} dot>{customer.status}</Badge></td>
                        <td>
                          <div className="row-actions">
                            <Button variant="ghost" size="sm" onClick={() => navigateWithParams('customer-profiles', { id: customer.id })}>Open profile</Button>
                            <Button variant={customer.status === 'suspended' ? 'secondary' : 'ghost'} size="sm" onClick={() => setSuspendTarget(customer)}>
                              {customer.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No customers match" description={hasCustomers ? 'Change the search term to see customer records.' : 'No customer records yet — the directory loads through BE-060 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected.'} />}
          </Panel>
        </>
      )}

      {view === 'support' && (
        <div className="stack">
          {hasTickets ? data.supportTickets.map((ticket) => (
            <Panel
              key={ticket.id}
              title={`${ticket.reason}`}
              subtitle={`${ticket.reference} · ${ticket.customer} · ${ticket.email} · ${ticket.date}`}
              actions={<Badge tone={ticket.status === 'resolved' ? 'success' : ticket.status === 'in_progress' ? 'info' : 'warning'} dot>{ticket.status.replace('_', ' ')}</Badge>}
            >
              <p className="complaint-detail">{ticket.detail}</p>
              {ticket.response && (
                <div className="reply-box"><strong>Support response</strong><p>{ticket.response}</p></div>
              )}
              <div className="complaint-foot">
                <span className="muted">Assist the customer or resolve the ticket.</span>
                <div className="row-actions">
                  {ticket.status !== 'resolved' && (
                    <Button variant="primary" icon={<MessageSquare size={15} />} onClick={() => { setTicketTarget(ticket); setTicketReply(ticket.response ?? ''); }}>Respond & resolve</Button>
                  )}
                  {ticket.status === 'open' && (
                    <Button variant="secondary" onClick={() => updateTicketStatus(ticket, 'in_progress')}>Start work</Button>
                  )}
                </div>
              </div>
            </Panel>
          )) : (
            <Panel><EmptyState title="No support tickets yet" description="Customer support tickets load through BE-065 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected; responses route to BE-067 and status changes to BE-068." /></Panel>
          )}
        </div>
      )}

      {view === 'activity' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Recent customer actions and purchase history signals.</span>
            <Badge tone="neutral">{activityRows.length ? `${activityRows.length} events` : '—'}</Badge>
          </div>
          {activityRows.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Customer</th><th>Activity</th><th>Date</th></tr></thead>
                <tbody>
                  {activityRows.map(({ key, customer, activity }) => (
                    <tr key={key}>
                      <td><strong>{customer.name}</strong><span className="muted block mono">{customer.id}</span></td>
                      <td>{activity.action}</td>
                      <td>{activity.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No customer activity yet" description="Customer activity loads through BE-062 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected." />
          )}
        </Panel>
      )}

      <Modal
        open={Boolean(ticketTarget)}
        title={ticketTarget ? `Respond to ${ticketTarget.reference}` : 'Respond to ticket'}
        subtitle={ticketTarget ? `${ticketTarget.customer} · ${ticketTarget.reason}` : ''}
        onClose={() => setTicketTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTicketTarget(null)}>Cancel</Button>
            <Button variant="primary" onClick={() => { if (ticketTarget) updateTicketStatus(ticketTarget, 'resolved', ticketReply.trim()); }}>Send & resolve</Button>
          </>
        }
      >
        <p className="confirm-copy">{ticketTarget?.detail}</p>
        <Field label="Response to customer" htmlFor="ticket-reply">
          <TextArea id="ticket-reply" rows={4} value={ticketReply} onChange={(e) => setTicketReply(e.target.value)} placeholder="Write the response the customer will see" />
        </Field>
      </Modal>

      <ConfirmModal
        open={Boolean(suspendTarget)}
        title={suspendTarget?.status === 'suspended' ? 'Reactivate customer account?' : 'Suspend customer account?'}
        description={suspendTarget ? (suspendTarget.status === 'suspended' ? `${suspendTarget.name} will regain buying and dispute access.` : `${suspendTarget.name} will be blocked from protected actions until reactivated.`) : ''}
        confirmLabel={suspendTarget?.status === 'suspended' ? 'Reactivate account' : 'Suspend account'}
        tone={suspendTarget?.status === 'suspended' ? 'primary' : 'danger'}
        onConfirm={toggleSuspend}
        onClose={() => setSuspendTarget(null)}
      />
    </div>
  );
}

export function CustomerDirectoryPage() {
  return <CustomersView view="directory" />;
}

export function CustomerSupportPage() {
  return <CustomersView view="support" />;
}

export function CustomerActivityPage() {
  return <CustomersView view="activity" />;
}

export function CustomerProfilesPage() {
  const { data, backend, attempt, toast } = useApp();
  const selectedId = useHashParam('id');
  const [assistOpen, setAssistOpen] = useState(false);
  const [assistSubject, setAssistSubject] = useState('');
  const [assistDetail, setAssistDetail] = useState('');
  const [suspendTarget, setSuspendTarget] = useState<CustomerRecord | null>(null);
  const selected = data.customers.find((c) => c.id === selectedId);

  const submitAssist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!assistSubject.trim() || assistDetail.trim().length < 6) {
      toast('Add an issue summary and a little more detail.', 'danger');
      return;
    }
    await attempt('Open support ticket', 'BE-066', () => backend.customers.createSupportTicket({
      customer: selected.name,
      email: selected.email,
      reason: assistSubject.trim(),
      detail: assistDetail.trim(),
    }));
    setAssistOpen(false);
    setAssistSubject('');
    setAssistDetail('');
  };

  const toggleSuspend = () => {
    if (!suspendTarget) return;
    const reactivating = suspendTarget.status === 'suspended';
    void attempt(
      reactivating ? 'Reactivate customer' : 'Suspend customer',
      reactivating ? 'BE-064' : 'BE-063',
      () => (reactivating ? backend.customers.reactivate(suspendTarget.id) : backend.customers.suspend(suspendTarget.id)),
    );
    setSuspendTarget(null);
  };

  if (!selected) {
    return (
      <div className="page">
        <PageHeader title="Customer profiles" subtitle="Choose a customer to open their account profile, activity and purchase history." />
        <Panel flush>
          <EmptyState
            title="No customer records yet"
            description={`No customer records yet — BE-060/BE-061 (see docs/BACKEND_EXPECTATIONS.md)${selectedId ? `. The record requested by ?id=${selectedId} is unavailable pending BE-061.` : ' once the backend is connected.'}`}
          />
        </Panel>
      </div>
    );
  }

  const customerOrders = data.orders.filter((o) => o.customer === selected.name);

  return (
    <div className="page">
      <PageHeader
        title={selected.name}
        subtitle={`${selected.id} · joined ${selected.joined} · ${selected.state}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigateWithParams('customer-profiles', {})}>All profiles</Button>
            <Button variant="secondary" onClick={() => setSuspendTarget(selected)}>{selected.status === 'suspended' ? 'Reactivate account' : 'Suspend account'}</Button>
            <Button variant="primary" icon={<UserCheck size={15} />} onClick={() => setAssistOpen((v) => !v)}>Assist with account issue</Button>
          </>
        }
      />

      <section className="split-grid">
        <Panel title="Account information" subtitle="Profile, status and account value">
          <dl className="meta-list">
            <div><dt>Email</dt><dd>{selected.email}</dd></div>
            <div><dt>Phone</dt><dd>{selected.phone}</dd></div>
            <div><dt>Status</dt><dd><Badge tone={selected.status === 'active' ? 'success' : 'danger'} dot>{selected.status}</Badge></dd></div>
            <div><dt>Wallet balance</dt><dd>{formatNaira(selected.walletBalance)}</dd></div>
            <div><dt>Lifetime spend</dt><dd>{formatNaira(selected.spend)}</dd></div>
            <div><dt>Orders</dt><dd>{selected.orders}</dd></div>
            <div><dt>Last active</dt><dd>{selected.lastActive}</dd></div>
          </dl>
          {assistOpen && (
            <form className="assist-form" onSubmit={submitAssist}>
              <h3 className="subhead">Assist with account issue</h3>
              <Field label="Issue type" htmlFor="assist-reason"><TextInput id="assist-reason" value={assistSubject} onChange={(e) => setAssistSubject(e.target.value)} placeholder="e.g. Account or verification" /></Field>
              <Field label="Details" htmlFor="assist-detail"><TextArea id="assist-detail" rows={3} value={assistDetail} onChange={(e) => setAssistDetail(e.target.value)} placeholder="What did the customer report?" /></Field>
              <Button type="submit" variant="primary" icon={<UserCheck size={15} />}>Open support ticket</Button>
            </form>
          )}
        </Panel>

        <Panel title="Purchase history" subtitle="Orders placed by this customer">
          <div className="mini-orders">
            {customerOrders.map((order) => (
              <div className="mini-order" key={order.id}>
                <div><strong className="mono">{order.reference}</strong><span className="muted">{order.vendor} · {order.channel}</span></div>
                <div className="mini-order-right"><strong>{formatNaira(order.total)}</strong><Badge tone={order.fulfilment === 'delivered' ? 'success' : order.fulfilment === 'cancelled' ? 'danger' : 'info'}>{order.fulfilment}</Badge></div>
              </div>
            ))}
            {!customerOrders.length && <p className="panel-note">No orders to show — purchase history loads through BE-061/BE-070 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected.</p>}
          </div>

          <h3 className="subhead subhead-spaced">Recent activity</h3>
          {selected.activities.length ? (
            <ol className="activity-feed compact">
              {selected.activities.map((activity, i) => (
                <li key={i}><span className="activity-dot" aria-hidden="true" /><div><p>{activity.action}</p><time>{activity.date}</time></div></li>
              ))}
            </ol>
          ) : (
            <p className="panel-note">No recent activity yet — customer activity loads through BE-062 (see docs/BACKEND_EXPECTATIONS.md) once the backend is connected.</p>
          )}
        </Panel>
      </section>

      <ConfirmModal
        open={Boolean(suspendTarget)}
        title={suspendTarget?.status === 'suspended' ? 'Reactivate customer account?' : 'Suspend customer account?'}
        description={suspendTarget ? (suspendTarget.status === 'suspended' ? `${suspendTarget.name} will regain buying and dispute access.` : `${suspendTarget.name} will be blocked from protected actions until reactivated.`) : ''}
        confirmLabel={suspendTarget?.status === 'suspended' ? 'Reactivate account' : 'Suspend account'}
        tone={suspendTarget?.status === 'suspended' ? 'primary' : 'danger'}
        onConfirm={toggleSuspend}
        onClose={() => setSuspendTarget(null)}
      />
    </div>
  );
}
