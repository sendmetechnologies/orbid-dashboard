import { Store, Users, Wallet } from 'lucide-react';
import { useApp } from '../state/store';
import { formatCount, formatNaira } from '../lib/format';
import { Badge, BarChart, EmptyState, PageHeader, Panel, StatCard } from '../components/ui';

function sumKeys(counts: Record<string, number> | undefined, keys: string[]): number | null {
  if (!counts) return null;
  return keys.reduce((acc, k) => acc + (counts[k] ?? 0), 0);
}

export function OverviewPage() {
  const { data } = useApp();
  const fin = data.financialSummary;
  const cust = data.customerSummary;
  const sellers = data.sellerPerformance;
  const hasVendorQueue = data.vendors.length > 0;
  const hasVendors = hasVendorQueue || sellers.length > 0;

  const activeVendors = hasVendorQueue
    ? data.vendors.filter((v) => v.status === 'active').length
    : sellers.filter((s) => s.verified).length;
  const pendingVendors = hasVendorQueue
    ? data.vendors.filter((v) => v.status === 'pending').length
    : sellers.filter((s) => !s.verified).length;
  const suspendedVendors = hasVendorQueue
    ? data.vendors.filter((v) => v.status === 'suspended').length
    : null;
  const totalVendorCount = hasVendorQueue
    ? data.vendors.length
    : (sellers.length > 0 ? sellers.length : null);

  const counts = fin?.orderStatusCounts;
  const orderHealthRows = [
    { label: 'Pending', tone: 'warning', count: sumKeys(counts, ['pending', 'awaiting_fulfilment', 'awaiting_payment']) },
    { label: 'Processing', tone: 'info', count: sumKeys(counts, ['processing', 'acknowledged', 'packing']) },
    { label: 'Shipped', tone: 'info', count: sumKeys(counts, ['shipped', 'dispatched', 'in_transit', 'out_for_delivery']) },
    { label: 'Completed', tone: 'success', count: sumKeys(counts, ['delivered', 'completed']) },
    { label: 'Cancelled', tone: 'danger', count: sumKeys(counts, ['cancelled', 'cancellation_requested', 'refunded']) },
  ] as const;
  const orderHealthTotal = orderHealthRows.reduce((acc, r) => acc + (r.count ?? 0), 0);

  const txTracked = fin ? (fin.checkoutPaidCount + fin.checkoutFailedCount + fin.checkoutExpiredCount) : null;

  return (
    <div className="page">
      <PageHeader
        title="Dashboard overview"
        subtitle="Sales, customers, vendors and order health across Orbid."
      />

      <section className="overview-top">
        <Panel
          title="Total sales and revenue"
          subtitle="Last 30 days · order volume and platform commission"
          className="revenue-panel"
          actions={<Badge tone={fin ? 'success' : 'neutral'}>{fin ? 'Live · 30d' : 'Pending backend'}</Badge>}
        >
          <div className="revenue-metrics">
            <div>
              <span className="metric-label">Total sales (GMV)</span>
              <strong className="metric-xl">{formatNaira(fin?.gmv ?? null)}</strong>
              <span className="metric-delta muted">
                {fin ? `${formatCount(fin.orderCount)} orders · ${formatCount(fin.unitsSold)} units` : 'pending backend'}
              </span>
            </div>
            <div>
              <span className="metric-label">Platform revenue</span>
              <strong className="metric-lg">{formatNaira(fin?.commissionEarned ?? null)}</strong>
              <span className="metric-delta muted">
                {fin ? `Net sales: ${formatNaira(fin.netSales)}` : 'pending backend'}
              </span>
            </div>
            <div className="revenue-window">
              <span>Escrow held</span>
              <strong>{formatNaira(fin?.escrowBalance ?? null)}</strong>
            </div>
          </div>
          {data.salesTrend.length > 0 ? (
            <BarChart
              data={data.salesTrend.slice(-10).map((pt) => ({
                label: pt.bucket.slice(5),
                value: pt.gmv,
              }))}
              format={formatNaira}
              ariaLabel="Sales trend over the last 30 days"
            />
          ) : (
            <EmptyState
              title="No sales data yet"
              description={fin ? 'Zero funded orders recorded in the last 30 days.' : 'Sales and revenue load through BE-010 once the backend is connected.'}
            />
          )}
        </Panel>

        <div className="overview-side">
          <Panel title="Registered customers" actions={<Users size={17} aria-hidden="true" />}>
            <div className="side-strong-row">
              <strong className="metric-lg">{formatCount(cust?.totalRegisteredBuyers ?? null)}</strong>
              <Badge tone={cust ? 'success' : 'neutral'}>{cust ? 'Live' : 'pending backend'}</Badge>
            </div>
            {cust ? (
              <div className="inline-metrics">
                <div><span>Verified</span><strong>{formatCount(cust.verifiedBuyers)}</strong></div>
                <div><span>Buying (30d)</span><strong>{formatCount(cust.buyingBuyers)}</strong></div>
                <div><span>Repeat rate</span><strong>{cust.repeatRatePct}%</strong></div>
              </div>
            ) : (
              <EmptyState
                title="No customer metrics yet"
                description="Customer totals and growth load through BE-010 once the backend is connected."
              />
            )}
          </Panel>

          <Panel title="Registered vendors & sellers" actions={<Store size={17} aria-hidden="true" />}>
            <div className="side-strong-row">
              <strong className="metric-lg">{formatCount(totalVendorCount)}</strong>
              <Badge tone={hasVendors ? 'success' : 'neutral'}>{hasVendors ? 'Live' : 'pending backend'}</Badge>
            </div>
            <div className="inline-metrics">
              <div><span>{hasVendorQueue ? 'Active' : 'Verified (30d)'}</span><strong>{formatCount(hasVendors ? activeVendors : null)}</strong></div>
              <div><span>{hasVendorQueue ? 'Pending review' : 'Unverified (30d)'}</span><strong>{formatCount(hasVendors ? pendingVendors : null)}</strong></div>
              <div><span>Suspended</span><strong>{formatCount(suspendedVendors)}</strong></div>
            </div>
            {!hasVendors && (
              <EmptyState
                title="No vendor metrics yet"
                description="Vendor totals and status counts load through BE-010 once the backend is connected."
              />
            )}
          </Panel>
        </div>
      </section>

      <Panel title="Order health" subtitle="Pending, completed and cancelled orders across the marketplace">
        <div className="order-health">
          <div className="order-health-list">
            {orderHealthRows.map((row) => (
              <div className="health-row" key={row.label}>
                <span className={`health-dot health-${row.tone}`} aria-hidden="true" />
                <span>{row.label}</span>
                <strong>{formatCount(row.count)}</strong>
              </div>
            ))}
          </div>
          <div className="order-health-chart">
            {fin && orderHealthTotal > 0 ? (
              <BarChart
                data={orderHealthRows.map((r) => ({ label: r.label, value: r.count ?? 0 }))}
                format={(n) => formatCount(n)}
                ariaLabel="Order health breakdown"
              />
            ) : (
              <EmptyState
                title="No order health data yet"
                description={fin ? 'Zero orders recorded in the last 30 days.' : 'Order-health totals load through BE-010 once the backend is connected.'}
              />
            )}
          </div>
        </div>
      </Panel>

      <div className="stat-row">
        <StatCard
          label="Checkouts tracked"
          value={formatCount(txTracked)}
          detail={fin ? `${fin.checkoutPaidCount} paid · ${fin.checkoutFailedCount} failed` : 'pending backend · BE-010'}
          tone="info"
          icon={<Wallet size={15} />}
        />
        <StatCard
          label="Average order value"
          value={formatNaira(cust?.avgOrderValue ?? null)}
          detail={cust ? `${cust.avgOrdersPerBuyer} orders/buyer · 30d` : 'pending backend · BE-010'}
          tone="accent"
        />
        <StatCard
          label="Payouts completed"
          value={formatNaira(fin?.payoutsCompleted ?? null)}
          detail={fin ? `${formatCount(fin.payoutCount)} payouts · 30d` : 'pending backend · BE-010'}
          tone="success"
        />
      </div>
    </div>
  );
}

export function PlatformActivityPage() {
  const { data } = useApp();
  const deliv = data.deliverySummary;
  const ret = data.returnRefundSummary;
  const search = data.searchDiscoverySummary;
  const hasSummary = Boolean(deliv || ret || search);

  return (
    <div className="page">
      <PageHeader
        title="Platform activity"
        subtitle="Recent operator activity and 30-day marketplace performance summaries."
        actions={<Badge tone={hasSummary ? 'success' : 'neutral'}>{hasSummary ? 'Live · 30d' : 'Pending backend'}</Badge>}
      />

      {hasSummary && (
        <div className="stat-row">
          <StatCard
            label="Deliveries (30d)"
            value={formatCount(deliv?.totalDeliveries ?? null)}
            detail={deliv ? `${deliv.delivered} delivered · ${deliv.onTimeRatePct}% on time` : 'unavailable'}
            tone="info"
          />
          <StatCard
            label="Returns & disputes"
            value={formatCount(ret ? ret.totalReturns + ret.openDisputes : null)}
            detail={ret ? `${ret.pendingReturns} pending returns · ${ret.openDisputes} open disputes` : 'unavailable'}
            tone="warning"
          />
          <StatCard
            label="Searches (30d)"
            value={formatCount(search?.totalSearches ?? null)}
            detail={search ? `${search.uniqueTerms} unique terms · ${search.zeroResultSharePct}% zero-result` : 'unavailable'}
            tone="accent"
          />
        </div>
      )}

      <Panel title="Activity feed">
        {data.auditLog.length > 0 ? (
          <ol className="activity-feed">
            {data.auditLog.map((entry) => (
              <li key={entry.id}>
                <span className="activity-dot" aria-hidden="true" />
                <div>
                  <p>{entry.text}</p>
                  <time>{entry.at}</time>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            title="No operator audit events yet"
            description="Operator audit events load through BE-011 once admin mutations are recorded."
          />
        )}
      </Panel>
    </div>
  );
}
