import { useMemo, useState } from 'react';
import { Check, ClipboardList, RefreshCw, Truck, UserPlus } from 'lucide-react';
import { useApp } from '../state/store';
import { navigateWithParams, useHashParam } from '../lib/hash';
import type { DeliveryRecord, DeliveryStatus } from '../lib/types';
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
  Select,
  StatCard,
  TextInput,
} from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'deliveries' | 'failed' | 'charges' | 'complaints';

const STATUS_TONE: Record<DeliveryStatus, 'info' | 'success' | 'danger' | 'warning'> = {
  assigned: 'warning', in_transit: 'info', delivered: 'success', failed: 'danger',
};

const COURIERS = ['SendMe Express', 'SendMe Rider', 'GIG Logistics', 'DHL Nigeria', 'Red Star Logistics', 'Custom courier'];

function LogisticsView({ view }: { view: View }) {
  const { data, backend, attempt, toast } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DeliveryStatus>('all');
  const [assignTarget, setAssignTarget] = useState<DeliveryRecord | null>(null);
  const [assignForm, setAssignForm] = useState({ courier: 'SendMe Express', courierPhone: '', plate: '', fee: '', eta: '' });
  const [fee, setFee] = useState('');
  const [sendmeEnabled, setSendmeEnabled] = useState(data.settings?.sendmeEnabled ?? false);

  const filtered = useMemo(() => data.deliveries.filter((d) => {
    const q = query.trim().toLowerCase();
    const matches = !q || [d.reference, d.orderRef, d.customer, d.vendor, d.courier].some((x) => x.toLowerCase().includes(q));
    return matches && (statusFilter === 'all' || d.status === statusFilter);
  }), [data.deliveries, query, statusFilter]);

  const assigned = data.deliveries.filter((d) => d.status === 'assigned');
  const inTransit = data.deliveries.filter((d) => d.status === 'in_transit');
  const delivered = data.deliveries.filter((d) => d.status === 'delivered');
  const failed = data.deliveries.filter((d) => d.status === 'failed');
  const openComplaints = data.deliveryComplaints.filter((c) => c.status === 'open');

  const deliveriesKnown = data.deliveries.length > 0;

  const openAssign = (delivery: DeliveryRecord) => {
    setAssignTarget(delivery);
    setAssignForm({
      courier: delivery.courier === 'Unassigned' ? 'SendMe Express' : delivery.courier,
      courierPhone: delivery.courierPhone === '—' ? '' : delivery.courierPhone,
      plate: delivery.plate === '—' ? '' : delivery.plate,
      fee: delivery.fee ? String(delivery.fee) : '',
      eta: delivery.eta === '—' ? '' : delivery.eta,
    });
  };

  const saveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget) return;
    if (!assignForm.courier.trim() || !assignForm.courierPhone.trim()) {
      toast('Courier or logistics company and phone are required.', 'danger');
      return;
    }
    await attempt('Assign courier', 'BE-102', () => backend.logistics.assignCourier(assignTarget.reference, {
      courier: assignForm.courier.trim(),
      courierPhone: assignForm.courierPhone.trim(),
      plate: assignForm.plate.trim(),
      fee: Math.max(0, Number(assignForm.fee) || 0),
      eta: assignForm.eta.trim(),
    }));
    setAssignTarget(null);
  };

  const updateDeliveryStatus = async (delivery: DeliveryRecord, status: DeliveryStatus) => {
    await attempt('Update delivery status', 'BE-103', () => backend.logistics.updateStatus(delivery.reference, status));
  };

  const retryDelivery = async (delivery: DeliveryRecord) => {
    await attempt('Retry delivery', 'BE-104', () => backend.logistics.retryDelivery(delivery.reference));
  };

  const resolveComplaint = async (id: string) => {
    await attempt('Resolve delivery complaint', 'BE-108', () => backend.logistics.resolveDeliveryComplaint(id));
  };

  const saveDeliverySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFee = Number(fee);
    if (fee.trim() === '' || Number.isNaN(parsedFee) || parsedFee < 0) {
      toast('Enter a valid delivery fee before saving.', 'danger');
      return;
    }
    await attempt('Update delivery charges', 'BE-106', () => backend.logistics.updateDeliveryCharges({ deliveryFee: parsedFee, sendmeEnabled }));
  };

  return (
    <div className="page">
      <PageHeader
        title={
          view === 'deliveries' ? 'Deliveries'
            : view === 'failed' ? 'Failed deliveries'
              : view === 'charges' ? 'Delivery charges'
                : 'Delivery complaints'
        }
        subtitle={
          view === 'deliveries' ? 'Assign couriers and monitor ongoing shipments.'
            : view === 'failed' ? 'Retry or review failed delivery attempts.'
              : view === 'charges' ? 'Manage platform delivery fees and SendMe configuration.'
                : 'Handle complaints raised about deliveries.'
        }
      />

      {view === 'deliveries' && (
        <>
          <div className="stat-row">
            <StatCard label="Assigned, awaiting pick-up" value={deliveriesKnown ? formatCount(assigned.length) : '—'} detail="Courier confirmed, pickup pending" tone="warning" icon={<Truck size={15} />} />
            <StatCard label="In transit" value={deliveriesKnown ? formatCount(inTransit.length) : '—'} detail="Ongoing deliveries" tone="info" />
            <StatCard label="Delivered" value={deliveriesKnown ? formatCount(delivered.length) : '—'} detail="Confirmed successful deliveries" tone="success" />
            <StatCard label="Failed deliveries" value={deliveriesKnown ? formatCount(failed.length) : '—'} detail={deliveriesKnown ? `${openComplaints.length} open delivery complaints` : 'Counts pending backend — BE-100'} tone="danger" />
          </div>

          <Panel flush>
            <div className="table-toolbar">
              <SearchBar value={query} onChange={setQuery} placeholder="Search shipment, order, customer or courier" />
              <div className="toolbar-right">
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} aria-label="Filter delivery status">
                  <option value="all">All statuses</option>
                  <option value="assigned">Assigned</option>
                  <option value="in_transit">In transit</option>
                  <option value="delivered">Delivered</option>
                  <option value="failed">Failed</option>
                </Select>
                <Badge tone="neutral">{filtered.length} shown</Badge>
              </div>
            </div>
            {filtered.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Shipment</th><th>Order</th><th>Customer</th><th>Vendor</th><th>Courier / contact</th><th>Status</th><th className="num">Fee</th><th>ETA</th><th className="align-right">Actions</th></tr></thead>
                  <tbody>
                    {filtered.map((delivery) => (
                      <tr key={delivery.id}>
                        <td><strong className="mono">{delivery.reference}</strong></td>
                        <td className="mono">{delivery.orderRef}</td>
                        <td>{delivery.customer}</td>
                        <td>{delivery.vendor}</td>
                        <td>
                          {delivery.courier === 'Unassigned' ? <span className="muted">Unassigned</span> : <><strong>{delivery.courier}</strong><span className="muted block">{delivery.courierPhone} · {delivery.plate}</span></>}
                        </td>
                        <td><Badge tone={STATUS_TONE[delivery.status]} dot>{delivery.status.replace('_', ' ')}</Badge></td>
                        <td className="num">{formatNaira(delivery.fee)}</td>
                        <td>{delivery.eta}</td>
                        <td>
                          <div className="row-actions">
                            <button type="button" className="icon-btn" onClick={() => navigateWithParams('shipment-tracking', { ref: delivery.reference })} aria-label={`Track ${delivery.reference}`} title="Track delivery"><ClipboardList size={15} /></button>
                            {delivery.status !== 'delivered' && (
                              <button type="button" className="icon-btn" onClick={() => openAssign(delivery)} aria-label={`Assign courier for ${delivery.reference}`} title="Assign courier"><UserPlus size={15} /></button>
                            )}
                            {delivery.status === 'assigned' && <Button variant="secondary" size="sm" onClick={() => updateDeliveryStatus(delivery, 'in_transit')}>Start transit</Button>}
                            {delivery.status === 'in_transit' && <Button variant="primary" size="sm" icon={<Check size={14} />} onClick={() => updateDeliveryStatus(delivery, 'delivered')}>Confirm delivered</Button>}
                            {delivery.status === 'failed' && <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => retryDelivery(delivery)}>Retry</Button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : deliveriesKnown ? (
              <EmptyState title="No deliveries match" description="Try a different search or status filter." />
            ) : (
              <EmptyState title="Deliveries not available yet" description="BE-100 (see docs/BACKEND_EXPECTATIONS.md)" />
            )}
          </Panel>
        </>
      )}

      {view === 'failed' && (
        <div className="stack">
          {failed.length ? failed.map((delivery) => (
            <Panel key={delivery.id} title={`${delivery.reference} · ${delivery.orderRef}`} subtitle={`${delivery.customer} · ${delivery.vendor} · ${delivery.courier}`} actions={<Badge tone="danger" dot>Failed</Badge>}>
              <div className="failed-body">
                <p className="complaint-detail">{delivery.issue ?? 'Delivery failed for an unspecified reason.'}</p>
                <dl className="meta-list">
                  <div><dt>Courier</dt><dd>{delivery.courier} · {delivery.courierPhone}</dd></div>
                  <div><dt>Plate</dt><dd>{delivery.plate}</dd></div>
                  <div><dt>Fee</dt><dd>{formatNaira(delivery.fee)}</dd></div>
                  <div><dt>ETA</dt><dd>{delivery.eta}</dd></div>
                </dl>
                <div className="row-actions">
                  <Button variant="primary" icon={<RefreshCw size={15} />} onClick={() => retryDelivery(delivery)}>Retry delivery</Button>
                  <Button variant="ghost" onClick={() => navigateWithParams('shipment-tracking', { ref: delivery.reference })}>View shipment</Button>
                </div>
              </div>
            </Panel>
          )) : (
            <Panel>
              {deliveriesKnown ? (
                <EmptyState title="No failed deliveries" description="Shipments with a reported issue will appear here." />
              ) : (
                <EmptyState title="Failed deliveries not available yet" description="BE-100 (see docs/BACKEND_EXPECTATIONS.md)" />
              )}
            </Panel>
          )}
        </div>
      )}

      {view === 'charges' && (
        <section className="split-grid">
          <Panel title="Delivery charges" subtitle="Platform delivery fee and SendMe configuration">
            <form className="stack-form" onSubmit={saveDeliverySettings}>
              <FormRow>
                <Field label="Default delivery fee (₦)" htmlFor="fee-input">
                  <TextInput id="fee-input" type="number" min="0" value={fee} onChange={(e) => setFee(e.target.value)} />
                </Field>
                <Field label="SendMe delivery" htmlFor="sendme-toggle">
                  <Select id="sendme-toggle" value={sendmeEnabled ? 'enabled' : 'disabled'} onChange={(e) => setSendmeEnabled(e.target.value === 'enabled')}>
                    <option value="enabled">Enabled for serviceable routes</option>
                    <option value="disabled">Disabled</option>
                  </Select>
                </Field>
              </FormRow>
              <div className="row-actions row-actions-start">
                <Button type="submit" variant="primary">Save delivery charges</Button>
                <Badge tone="neutral">Saves through BE-106</Badge>
              </div>
            </form>
            <h3 className="subhead subhead-spaced">Current values</h3>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Setting</th><th className="num">Current value</th></tr></thead>
                <tbody>
                  <tr><td>Default delivery fee</td><td className="num">{formatNaira(data.settings?.deliveryFee ?? null)}</td></tr>
                  <tr><td>SendMe delivery</td><td className="num">{data.settings?.sendmeEnabled == null ? '—' : data.settings.sendmeEnabled ? 'Enabled' : 'Disabled'}</td></tr>
                </tbody>
              </table>
            </div>
            <p className="panel-note">Current values are pending BE-105 (see docs/BACKEND_EXPECTATIONS.md).</p>
          </Panel>
          <Panel title="Courier performance" subtitle="Delivery quality indicators">
            <ul className="simple-list">
              <li><span>SendMe Express · on-time rate</span><strong>—</strong></li>
              <li><span>SendMe Rider · on-time rate</span><strong>—</strong></li>
              <li><span>GIG Logistics · on-time rate</span><strong>—</strong></li>
              <li><span>Average delivery fee</span><strong>{deliveriesKnown ? formatNaira(data.deliveries.reduce((s, d) => s + d.fee, 0) / data.deliveries.length) : '—'}</strong></li>
              <li><span>Failed delivery rate</span><strong>{deliveriesKnown ? `${((failed.length / data.deliveries.length) * 100).toFixed(1)}%` : '—'}</strong></li>
            </ul>
            <p className="panel-note">On-time rates and delivery metrics are pending BE-100 (see docs/BACKEND_EXPECTATIONS.md).</p>
          </Panel>
        </section>
      )}

      {view === 'complaints' && (
        <div className="stack">
          {data.deliveryComplaints.length ? data.deliveryComplaints.map((complaint) => (
            <Panel key={complaint.id} title={complaint.orderRef} subtitle={`${complaint.customer} · ${complaint.date}`} actions={<Badge tone={complaint.status === 'resolved' ? 'success' : 'warning'} dot>{complaint.status}</Badge>}>
              <p className="complaint-detail">{complaint.detail}</p>
              <div className="complaint-foot">
                <span className="muted">Delivery complaints are logged against the shipment.</span>
                {complaint.status === 'open' && <Button variant="primary" icon={<Check size={15} />} onClick={() => resolveComplaint(complaint.id)}>Resolve complaint</Button>}
              </div>
            </Panel>
          )) : (
            <Panel>
              <EmptyState title="Delivery complaints not available yet" description="BE-107 (see docs/BACKEND_EXPECTATIONS.md)" />
            </Panel>
          )}
        </div>
      )}

      <Modal
        open={Boolean(assignTarget)}
        title={assignTarget ? `Assign courier · ${assignTarget.reference}` : 'Assign courier'}
        subtitle={assignTarget ? `${assignTarget.orderRef} · ${assignTarget.customer} · ${assignTarget.vendor}` : ''}
        onClose={() => setAssignTarget(null)}
        footer={<><Button variant="ghost" onClick={() => setAssignTarget(null)}>Cancel</Button><Button variant="primary" type="submit" form="assign-form">Save assignment</Button></>}
      >
        <form id="assign-form" onSubmit={saveAssignment} className="form-grid">
          <Field label="Courier or logistics company" htmlFor="assign-courier">
            <Select id="assign-courier" value={assignForm.courier} onChange={(e) => setAssignForm({ ...assignForm, courier: e.target.value })}>
              {COURIERS.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          <FormRow>
            <Field label="Courier phone" htmlFor="assign-phone"><TextInput id="assign-phone" value={assignForm.courierPhone} onChange={(e) => setAssignForm({ ...assignForm, courierPhone: e.target.value })} /></Field>
            <Field label="Vehicle plate" htmlFor="assign-plate"><TextInput id="assign-plate" value={assignForm.plate} onChange={(e) => setAssignForm({ ...assignForm, plate: e.target.value })} /></Field>
          </FormRow>
          <FormRow>
            <Field label="Delivery fee (₦)" htmlFor="assign-fee"><TextInput id="assign-fee" type="number" min="0" value={assignForm.fee} onChange={(e) => setAssignForm({ ...assignForm, fee: e.target.value })} /></Field>
            <Field label="ETA" htmlFor="assign-eta"><TextInput id="assign-eta" value={assignForm.eta} onChange={(e) => setAssignForm({ ...assignForm, eta: e.target.value })} /></Field>
          </FormRow>
        </form>
      </Modal>
    </div>
  );
}

export function DeliveriesPage() {
  return <LogisticsView view="deliveries" />;
}

export function FailedDeliveriesPage() {
  return <LogisticsView view="failed" />;
}

export function DeliveryChargesPage() {
  return <LogisticsView view="charges" />;
}

export function DeliveryComplaintsPage() {
  return <LogisticsView view="complaints" />;
}

export function ShipmentTrackingPage() {
  const { data, backend, attempt } = useApp();
  const selectedRef = useHashParam('ref');
  const selected = data.deliveries.find((d) => d.reference === selectedRef);

  const updateDeliveryStatus = async (delivery: DeliveryRecord, status: DeliveryStatus) => {
    await attempt('Update delivery status', 'BE-103', () => backend.logistics.updateStatus(delivery.reference, status));
  };

  const retryDelivery = async (delivery: DeliveryRecord) => {
    await attempt('Retry delivery', 'BE-104', () => backend.logistics.retryDelivery(delivery.reference));
  };

  if (!selected) {
    return (
      <div className="page">
        <PageHeader title="Shipment tracking" subtitle="Choose a shipment to see courier assignment, status and tracking path." />
        <Panel flush>
          {selectedRef ? (
            <EmptyState title="Shipment not found" description="Shipment not available yet — BE-101 (see docs/BACKEND_EXPECTATIONS.md)" />
          ) : (
            <EmptyState title="Shipments not available yet" description="BE-100 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
        </Panel>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title={`Shipment ${selected.reference}`}
        subtitle={`${selected.orderRef} · ${selected.customer} · ${selected.vendor}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigateWithParams('shipment-tracking', {})}>All shipments</Button>
            {selected.status === 'assigned' && <Button variant="primary" onClick={() => updateDeliveryStatus(selected, 'in_transit')}>Start transit</Button>}
            {selected.status === 'in_transit' && <Button variant="primary" icon={<Check size={15} />} onClick={() => updateDeliveryStatus(selected, 'delivered')}>Confirm delivered</Button>}
            {selected.status === 'failed' && <Button variant="primary" icon={<RefreshCw size={15} />} onClick={() => retryDelivery(selected)}>Retry delivery</Button>}
          </>
        }
      />
      <section className="split-grid">
        <Panel title="Courier assignment" subtitle="Provider and tracking details">
          <dl className="meta-list">
            <div><dt>Courier</dt><dd>{selected.courier}</dd></div>
            <div><dt>Phone</dt><dd>{selected.courierPhone}</dd></div>
            <div><dt>Plate</dt><dd>{selected.plate}</dd></div>
            <div><dt>Delivery fee</dt><dd>{formatNaira(selected.fee)}</dd></div>
            <div><dt>ETA</dt><dd>{selected.eta}</dd></div>
            <div><dt>Vendor</dt><dd>{selected.vendor}</dd></div>
            <div><dt>Order</dt><dd className="mono">{selected.orderRef}</dd></div>
          </dl>
          {selected.issue && <p className="panel-note">Issue: {selected.issue}</p>}
        </Panel>
        <Panel title="Tracking path" subtitle="Current delivery status">
          <div className="detail-card">
            <span className="metric-label">Delivery status</span>
            <div className="detail-tags"><Badge tone={STATUS_TONE[selected.status]} dot>{selected.status.replace('_', ' ')}</Badge></div>
            <strong className="metric-lg">{selected.eta}</strong>
          </div>
          <div className="flow-steps">
            {(['assigned', 'in_transit', 'delivered'] as DeliveryStatus[]).map((step) => {
              const path = ['assigned', 'in_transit', 'delivered'];
              const done = selected.status !== 'failed' && path.indexOf(selected.status) >= path.indexOf(step);
              return <span key={step} className={`flow-step ${done ? 'flow-step-done' : ''}`}>{done ? <Check size={12} aria-hidden="true" /> : null}{step.replace('_', ' ')}</span>;
            })}
          </div>
        </Panel>
      </section>
    </div>
  );
}
