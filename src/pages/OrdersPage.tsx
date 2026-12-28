import { useMemo, useState } from 'react';
import { Ban, Check, Eye, PackageCheck, Truck } from 'lucide-react';
import { useApp } from '../state/store';
import { navigateWithParams, useHashParam } from '../lib/hash';
import type { DisputeRecord, OrderRecord, OrderStatus, ReturnRecord } from '../lib/types';
import {
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  SearchBar,
  Select,
  StatCard,
  TextArea,
  TextInput,
} from '../components/ui';
import { formatNaira } from '../lib/format';

type View = 'orders' | 'queue' | 'returns' | 'disputes';

const STATUS_TONE: Record<OrderStatus, 'warning' | 'info' | 'success' | 'danger'> = {
  pending: 'warning', processing: 'info', shipped: 'info', delivered: 'success', cancelled: 'danger',
};

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'processing', processing: 'shipped', shipped: 'delivered',
};

function OrdersView({ view }: { view: View }) {
  const { data, backend, attempt, toast, busyLabel } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [cancelTarget, setCancelTarget] = useState<OrderRecord | null>(null);
  const [returnTarget, setReturnTarget] = useState<ReturnRecord | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<DisputeRecord | null>(null);
  const [resolution, setResolution] = useState('');

  const filtered = useMemo(() => data.orders.filter((o) => {
    const q = query.trim().toLowerCase();
    const matches = !q || [o.reference, o.customer, o.vendor, o.id].some((x) => x.toLowerCase().includes(q));
    return matches && (statusFilter === 'all' || o.fulfilment === statusFilter);
  }), [data.orders, query, statusFilter]);

  const pending = data.orders.filter((o) => o.fulfilment === 'pending');
  const processing = data.orders.filter((o) => o.fulfilment === 'processing');
  const shipped = data.orders.filter((o) => o.fulfilment === 'shipped');
  const delivered = data.orders.filter((o) => o.fulfilment === 'delivered');
  const openReturns = data.returns.filter((r) => r.status === 'requested' || r.status === 'approved');
  const openDisputes = data.disputes.filter((d) => d.status === 'open');

  const ordersKnown = data.orders.length > 0;
  const exceptionsKnown = data.returns.length > 0 || data.disputes.length > 0;

  const advanceOrder = async (order: OrderRecord) => {
    const next = NEXT_STATUS[order.fulfilment];
    if (!next) return;
    if (order.fulfilment === 'pending') {
      await attempt('Confirm & process', 'BE-072', () => backend.orders.confirm(order.id));
    } else {
      await attempt('Update order status', 'BE-073', () => backend.orders.updateStatus(order.id, next));
    }
  };

  const cancelOrder = async () => {
    if (!cancelTarget) return;
    await attempt('Cancel order', 'BE-074', () => backend.orders.cancel(cancelTarget.id, 'admin cancellation'));
    setCancelTarget(null);
  };

  const approveReturn = async (ret: ReturnRecord) => {
    await attempt('Approve return', 'BE-076', () => backend.orders.decideReturn(ret.id, 'approved'));
  };

  const rejectReturn = async (ret: ReturnRecord) => {
    await attempt('Reject return', 'BE-077', () => backend.orders.decideReturn(ret.id, 'rejected'));
  };

  const resolveDispute = async () => {
    if (!disputeTarget) return;
    if (resolution.trim().length < 4) {
      toast('Add a resolution summary before resolving.', 'danger');
      return;
    }
    await attempt('Resolve dispute', 'BE-079', () => backend.orders.resolveDispute(disputeTarget.id, resolution.trim()));
    setDisputeTarget(null);
    setResolution('');
  };

  return (
    <div className="page">
      <PageHeader
        title={view === 'orders' ? 'All orders' : view === 'queue' ? 'Order queue' : view === 'returns' ? 'Returns & refunds' : 'Order disputes'}
        subtitle={
          view === 'orders'
            ? 'Every marketplace order with fulfilment and payment state.'
            : view === 'queue'
              ? 'Pending orders awaiting confirmation and processing.'
              : view === 'returns'
                ? 'Approve returns and queue refunds for Finance processing.'
                : 'Resolve buyer ↔ seller disputes with a written outcome.'
        }
      />

      {view === 'orders' && (
        <>
          <div className="stat-row">
            <StatCard label="Pending orders" value={ordersKnown ? pending.length.toLocaleString() : '—'} detail="Awaiting confirmation or payment" tone="warning" />
            <StatCard label="Processing" value={ordersKnown ? processing.length.toLocaleString() : '—'} detail="In fulfilment right now" tone="info" />
            <StatCard label="Shipped / delivered" value={ordersKnown ? (shipped.length + delivered.length).toLocaleString() : '—'} detail={ordersKnown ? `${shipped.length} in transit · ${delivered.length} delivered` : 'Counts pending backend — BE-070'} tone="success" />
            <StatCard label="Exceptions" value={exceptionsKnown ? (openReturns.length + openDisputes.length).toLocaleString() : '—'} detail={exceptionsKnown ? `${openReturns.length} returns · ${openDisputes.length} open disputes` : 'Counts pending backend — BE-075 / BE-078'} tone="danger" />
          </div>

          <Panel flush>
            <div className="table-toolbar">
              <SearchBar value={query} onChange={setQuery} placeholder="Search order, customer or vendor" />
              <div className="toolbar-right">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} aria-label="Filter order status">
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </Select>
                <Badge tone="neutral">{filtered.length} shown</Badge>
              </div>
            </div>
            {filtered.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Order</th><th>Customer</th><th>Vendor</th><th>Channel</th><th className="num">Total</th><th>Payment</th><th>Fulfilment</th><th className="align-right">Actions</th></tr></thead>
                  <tbody>
                    {filtered.map((order) => (
                      <tr key={order.id}>
                        <td><strong className="mono">{order.reference}</strong><span className="muted block">{order.date} · {order.items} item{order.items === 1 ? '' : 's'}</span></td>
                        <td>{order.customer}</td>
                        <td>{order.vendor}</td>
                        <td>{order.channel}</td>
                        <td className="num">{formatNaira(order.total)}</td>
                        <td><Badge tone={order.payment === 'paid' ? 'success' : order.payment === 'pending' ? 'warning' : order.payment === 'refunded' ? 'danger' : 'info'}>{order.payment}</Badge></td>
                        <td><Badge tone={STATUS_TONE[order.fulfilment]} dot>{order.fulfilment}</Badge></td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className="icon-btn" onClick={() => navigateWithParams('order-detail', { id: order.id })} aria-label={`View ${order.reference}`} title="Open order detail"><Eye size={15} /></button>
                            {NEXT_STATUS[order.fulfilment] && (
                              <Button variant="secondary" size="sm" onClick={() => advanceOrder(order)}>
                                {order.fulfilment === 'pending' ? 'Process' : order.fulfilment === 'processing' ? 'Ship' : 'Deliver'}
                              </Button>
                            )}
                            {order.fulfilment !== 'cancelled' && order.fulfilment !== 'delivered' && (
                              <button type="button" className="icon-btn icon-btn-danger" onClick={() => setCancelTarget(order)} aria-label={`Cancel ${order.reference}`} title="Cancel order"><Ban size={15} /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : ordersKnown ? (
              <EmptyState title="No orders match" description="Adjust the search or status filter." />
            ) : (
              <EmptyState title="Orders not available yet" description="BE-070 (see docs/BACKEND_EXPECTATIONS.md)" />
            )}
          </Panel>
        </>
      )}

      {view === 'queue' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Confirm pending orders and move them into fulfilment.</span>
            <Badge tone="warning">{ordersKnown ? `${pending.length} pending · ${processing.length} processing` : 'Counts pending backend — BE-070'}</Badge>
          </div>
          <div className="queue-grid">
            {[...pending, ...processing].map((order) => (
              <article className="queue-item" key={order.id}>
                <div className="queue-top">
                  <strong className="mono">{order.reference}</strong>
                  <Badge tone={STATUS_TONE[order.fulfilment]} dot>{order.fulfilment}</Badge>
                </div>
                <div className="queue-meta">
                  <span>{order.customer}</span>
                  <span>{order.vendor}</span>
                  <span>{order.date}</span>
                </div>
                <div className="queue-foot">
                  <strong>{formatNaira(order.total)}</strong>
                  <div className="row-actions">
                    <Button variant="ghost" size="sm" onClick={() => navigateWithParams('order-detail', { id: order.id })}>Details</Button>
                    <Button variant="primary" size="sm" icon={<PackageCheck size={15} />} onClick={() => advanceOrder(order)}>
                      {order.fulfilment === 'pending' ? 'Confirm & process' : order.fulfilment === 'processing' ? 'Mark shipped' : 'Mark delivered'}
                    </Button>
                  </div>
                </div>
              </article>
            ))}
            {!pending.length && !processing.length && (
              ordersKnown
                ? <EmptyState title="No pending orders" description="New orders waiting for confirmation will appear here." />
                : <EmptyState title="Orders not available yet" description="BE-070 (see docs/BACKEND_EXPECTATIONS.md)" />
            )}
          </div>
        </Panel>
      )}

      {view === 'returns' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Approve returns and queue refunds for Finance processing.</span>
            <Badge tone="warning">{data.returns.length ? `${data.returns.filter((r) => r.status === 'requested').length} awaiting decision` : 'Pending backend — BE-075'}</Badge>
          </div>
          {data.returns.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Return</th><th>Order</th><th>Customer</th><th>Vendor</th><th>Reason</th><th className="num">Amount</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.returns.map((ret) => (
                    <tr key={ret.id}>
                      <td><strong className="mono">{ret.reference}</strong><span className="muted block">{ret.date}</span></td>
                      <td className="mono">{ret.orderRef}</td>
                      <td>{ret.customer}</td>
                      <td>{ret.vendor}</td>
                      <td>{ret.reason}</td>
                      <td className="num">{formatNaira(ret.amount)}</td>
                      <td><Badge tone={ret.status === 'refunded' ? 'success' : ret.status === 'approved' ? 'info' : ret.status === 'rejected' ? 'danger' : 'warning'} dot>{ret.status}</Badge></td>
                      <td>
                        <div className="row-actions">
                          {ret.status === 'requested' && <Button variant="primary" size="sm" onClick={() => approveReturn(ret)}>Approve return</Button>}
                          {ret.status === 'requested' && <Button variant="ghost" size="sm" onClick={() => rejectReturn(ret)}>Reject</Button>}
                          {ret.status === 'approved' && <span className="muted">Refund queued in Finance</span>}
                          {ret.status === 'refunded' && <span className="muted">Refunded</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Returns not available yet" description="BE-075 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
          <p className="panel-note panel-note-pad">Approving a return requests the backend to queue a refund for Finance (BE-076). Refund execution is handled on the Finance page (BE-090).</p>
        </Panel>
      )}

      {view === 'disputes' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Resolve buyer ↔ seller disputes with a written outcome.</span>
            <Badge tone="danger">{openDisputes.length ? `${openDisputes.length} open` : 'Pending backend — BE-078'}</Badge>
          </div>
          {data.disputes.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Dispute</th><th>Order</th><th>Buyer</th><th>Vendor</th><th>Reason</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.disputes.map((dispute) => (
                    <tr key={dispute.id}>
                      <td><strong className="mono">{dispute.reference}</strong><span className="muted block">{dispute.date}</span></td>
                      <td className="mono">{dispute.orderRef}</td>
                      <td>{dispute.buyer}</td>
                      <td>{dispute.vendor}</td>
                      <td>{dispute.reason}<span className="muted block">{dispute.detail}</span></td>
                      <td><Badge tone={dispute.status === 'resolved' ? 'success' : 'danger'} dot>{dispute.status}</Badge></td>
                      <td>
                        {dispute.status === 'open' ? (
                          <Button variant="primary" size="sm" onClick={() => { setDisputeTarget(dispute); setResolution(''); }}>Resolve</Button>
                        ) : (
                          <span className="muted">{dispute.resolution}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Disputes not available yet" description="BE-078 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
        </Panel>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        description={cancelTarget ? `${cancelTarget.reference} for ${cancelTarget.customer} will be cancelled. Cancellation is recorded through the backend — BE-074 (see docs/BACKEND_EXPECTATIONS.md).` : ''}
        confirmLabel="Cancel order"
        onConfirm={cancelOrder}
        onClose={() => setCancelTarget(null)}
      />

      <Modal
        open={Boolean(disputeTarget)}
        title={disputeTarget ? `Resolve ${disputeTarget.reference}` : 'Resolve dispute'}
        subtitle={disputeTarget ? `${disputeTarget.orderRef} · ${disputeTarget.buyer} vs ${disputeTarget.vendor}` : ''}
        onClose={() => setDisputeTarget(null)}
        footer={<><Button variant="ghost" onClick={() => setDisputeTarget(null)}>Cancel</Button><Button variant="primary" onClick={resolveDispute} loading={Boolean(busyLabel)}>Resolve dispute</Button></>}
      >
        {disputeTarget && (
          <>
            <div className="reply-box"><strong>{disputeTarget.reason}</strong><p>{disputeTarget.detail}</p></div>
            <Field label="Resolution outcome" htmlFor="resolution-note">
              <TextArea id="resolution-note" rows={3} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Explain the decision and what happens to the order or refund" />
            </Field>
          </>
        )}
      </Modal>

      {returnTarget && (
        <Modal open onClose={() => setReturnTarget(null)} title={`Return ${returnTarget.reference}`}>
          <p className="confirm-copy">Return decisions are recorded in the Returns & refunds page and refund execution belongs to Finance.</p>
          <Button variant="primary" onClick={() => setReturnTarget(null)}>Got it</Button>
        </Modal>
      )}
    </div>
  );
}

export function OrdersPage() {
  return <OrdersView view="orders" />;
}

export function OrderQueuePage() {
  return <OrdersView view="queue" />;
}

export function ReturnsPage() {
  return <OrdersView view="returns" />;
}

export function OrderDisputesPage() {
  return <OrdersView view="disputes" />;
}

export function OrderDetailPage() {
  const { data, backend, attempt } = useApp();
  const selectedId = useHashParam('id');
  const [cancelTarget, setCancelTarget] = useState<OrderRecord | null>(null);
  const order = data.orders.find((o) => o.id === selectedId);

  const advanceOrder = async (target: OrderRecord) => {
    const next = NEXT_STATUS[target.fulfilment];
    if (!next) return;
    if (target.fulfilment === 'pending') {
      await attempt('Confirm & process', 'BE-072', () => backend.orders.confirm(target.id));
    } else {
      await attempt('Update order status', 'BE-073', () => backend.orders.updateStatus(target.id, next));
    }
  };

  const cancelOrder = async () => {
    if (!cancelTarget) return;
    await attempt('Cancel order', 'BE-074', () => backend.orders.cancel(cancelTarget.id, 'admin cancellation'));
    setCancelTarget(null);
  };

  if (!order) {
    return (
      <div className="page">
        <PageHeader title="Order detail" subtitle="Choose an order to see its full detail and fulfilment path." />
        <Panel flush>
          {selectedId ? (
            <EmptyState title="Order not found" description="Order not available yet — BE-071 (see docs/BACKEND_EXPECTATIONS.md)" />
          ) : (
            <EmptyState title="Orders not available yet" description="BE-070 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
        </Panel>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={order.reference}
        subtitle={`${order.customer} · ${order.vendor} · ${order.date}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigateWithParams('order-detail', {})}>All orders</Button>
            {order.fulfilment !== 'cancelled' && order.fulfilment !== 'delivered' && (
              <Button variant="danger" onClick={() => setCancelTarget(order)}>Cancel order</Button>
            )}
            {NEXT_STATUS[order.fulfilment] && (
              <Button variant="primary" onClick={() => advanceOrder(order)}>
                {order.fulfilment === 'pending' ? 'Confirm & process' : order.fulfilment === 'processing' ? 'Mark shipped' : 'Mark delivered'}
              </Button>
            )}
          </>
        }
      />

      <section className="split-grid">
        <Panel title="Order summary" subtitle="Payment and fulfilment state">
          <div className="detail-card">
            <span className="metric-label">Order total</span>
            <strong className="metric-lg">{formatNaira(order.total)}</strong>
            <div className="detail-tags"><Badge tone={STATUS_TONE[order.fulfilment]} dot>{order.fulfilment}</Badge><Badge tone={order.payment === 'paid' ? 'success' : 'info'}>{order.payment}</Badge></div>
          </div>
          <dl className="meta-list">
            <div><dt>Channel</dt><dd>{order.channel}</dd></div>
            <div><dt>Items</dt><dd>{order.items}</dd></div>
            <div><dt>Customer</dt><dd>{order.customer}</dd></div>
            <div><dt>Vendor</dt><dd>{order.vendor}</dd></div>
            <div><dt>Courier</dt><dd>{order.courier ?? 'Not assigned yet'}</dd></div>
            <div><dt>Tracking</dt><dd className="mono">{order.tracking ?? '—'}</dd></div>
          </dl>
        </Panel>

        <Panel title="Fulfilment path" subtitle="Status transitions for this order">
          <div className="flow-steps">
            {(['pending', 'processing', 'shipped', 'delivered'] as OrderStatus[]).map((step) => {
              const orderPath = ['pending', 'processing', 'shipped', 'delivered'];
              const currentIndex = orderPath.indexOf(order.fulfilment);
              const stepIndex = orderPath.indexOf(step);
              const done = currentIndex >= stepIndex && order.fulfilment !== 'cancelled';
              return <span key={step} className={`flow-step ${done ? 'flow-step-done' : ''}`}>{done ? <Check size={12} aria-hidden="true" /> : null}{step}</span>;
            })}
          </div>
          {order.fulfilment !== 'cancelled' && order.fulfilment !== 'delivered' && (
            <p className="panel-note"><Truck size={13} aria-hidden="true" /> Status changes are recorded through the backend — BE-072 / BE-073 (see docs/BACKEND_EXPECTATIONS.md).</p>
          )}
        </Panel>
      </section>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        description={cancelTarget ? `${cancelTarget.reference} for ${cancelTarget.customer} will be cancelled. Cancellation is recorded through the backend — BE-074 (see docs/BACKEND_EXPECTATIONS.md).` : ''}
        confirmLabel="Cancel order"
        onConfirm={cancelOrder}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
