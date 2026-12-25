import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useApp } from '../state/store';
import { readSummaryWindow, type ReportPeriod } from '../lib/backend/read-client';
import type { BackendSnapshot } from '../lib/types';
import { Badge, BarChart, Button, EmptyState, PageHeader, Panel, Select, StatCard } from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'sales' | 'products' | 'vendors' | 'customers' | 'carts' | 'revenue';

const PERIOD_LABEL: Record<ReportPeriod, string> = { week: 'This week', month: 'This month', quarter: 'Last 90 days' };

const VIEW_EXPECTATION = {
  sales: 'BE-150',
  products: 'BE-151',
  vendors: 'BE-152',
  customers: 'BE-153',
  carts: 'BE-154',
  revenue: 'BE-155',
} as const;

const VIEW_EMPTY_COPY: Record<View, string> = {
  sales: 'Sales figures load through BE-150 once the backend is connected.',
  products: 'Best-seller and category rankings load through BE-151 once the backend is connected.',
  vendors: 'Top-vendor rankings load through BE-152 once the backend is connected.',
  customers: 'Customer growth data loads through BE-153 once the backend is connected.',
  carts: 'Abandoned cart records load through BE-154 once the backend is connected.',
  revenue: 'Revenue and commission analysis loads through BE-155 once the backend is connected.',
};

function ReportsView({ view }: { view: View }) {
  const { data, attempt, backend, liveAuth } = useApp();
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [periodPatch, setPeriodPatch] = useState<Partial<BackendSnapshot> | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (period === 'month') {
      setPeriodPatch(null);
      return;
    }
    if (!liveAuth) return;
    let cancelled = false;
    setLoading(true);
    readSummaryWindow(period).then((res) => {
      if (cancelled) return;
      setPeriodPatch(res);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [period, liveAuth]);

  const fin = periodPatch?.financialSummary !== undefined ? periodPatch.financialSummary : data.financialSummary;
  const cust = periodPatch?.customerSummary !== undefined ? periodPatch.customerSummary : data.customerSummary;
  const trend = periodPatch?.salesTrend !== undefined ? periodPatch.salesTrend : data.salesTrend;
  const sellers = periodPatch?.sellerPerformance !== undefined ? periodPatch.sellerPerformance : data.sellerPerformance;
  const categories = periodPatch?.categoryPerformance !== undefined ? periodPatch.categoryPerformance : data.categoryPerformance;
  const recon = periodPatch?.paymentReconciliation !== undefined ? periodPatch.paymentReconciliation : data.paymentReconciliation;

  const sortedSellers = [...sellers].sort((a, b) => b.gmv - a.gmv);
  const peakBucket = trend.length > 0
    ? [...trend].sort((a, b) => b.gmv - a.gmv)[0]
    : null;
  const avgBucket = trend.length > 0
    ? trend.reduce((sum, pt) => sum + pt.gmv, 0) / trend.length
    : null;

  const exportReport = async () => {
    await attempt('Export report', 'BE-156', () => backend.reports.export(view, period));
  };

  return (
    <div className="page">
      <PageHeader
        title={
          view === 'sales' ? 'Sales report'
            : view === 'products' ? 'Best-selling products'
              : view === 'vendors' ? 'Top-performing vendors'
                : view === 'customers' ? 'Customer growth'
                  : view === 'carts' ? 'Abandoned carts'
                    : 'Revenue & commissions'
        }
        subtitle={
          view === 'sales' ? 'Order volume and completed sales for the selected period.'
            : view === 'products' ? 'Category and product performance ranked by sales.'
              : view === 'vendors' ? 'Vendors ranked by total sales.'
                : view === 'customers' ? 'Registered customer growth over time.'
                  : view === 'carts' ? 'Customers who added items but did not complete payment.'
                    : 'Platform revenue mix and commission analysis.'
        }
        actions={
          <>
            {loading && <Badge tone="info">Loading…</Badge>}
            <Select value={period} onChange={(e) => setPeriod(e.target.value as ReportPeriod)} aria-label="Report period">
              <option value="week">{PERIOD_LABEL.week}</option>
              <option value="month">{PERIOD_LABEL.month}</option>
              <option value="quarter">{PERIOD_LABEL.quarter}</option>
            </Select>
            <Button variant="primary" icon={<Download size={15} />} onClick={exportReport}>Export CSV</Button>
          </>
        }
      />

      {view === 'sales' && (
        <>
          <div className="stat-row">
            <StatCard label="Gross merchandise value" value={formatNaira(fin?.gmv ?? null)} detail={fin ? `${PERIOD_LABEL[period]} · live` : 'pending backend'} tone="accent" />
            <StatCard label="Tracked orders" value={formatCount(fin?.orderCount ?? null)} detail={fin ? `${formatCount(fin.unitsSold)} units sold` : 'pending backend'} tone="info" />
            <StatCard label="Average order value" value={formatNaira(cust?.avgOrderValue ?? null)} detail={cust ? `${cust.avgOrdersPerBuyer} orders/buyer` : 'pending backend'} tone="success" />
            <StatCard label="Net sales" value={formatNaira(fin?.netSales ?? null)} detail={fin ? `Refunded: ${formatNaira(fin.refundedValue)}` : 'pending backend'} tone="warning" />
          </div>
          <section className="split-grid">
            <Panel title="Sales trend" subtitle={`${PERIOD_LABEL[period]} order volume`}>
              {trend.length > 0 ? (
                <BarChart
                  data={trend.slice(-12).map((pt) => ({ label: pt.bucket.slice(5), value: pt.gmv }))}
                  format={formatNaira}
                  ariaLabel="Sales trend"
                />
              ) : (
                <EmptyState
                  title="No sales data yet"
                  description={fin ? 'Zero funded orders recorded in this period.' : VIEW_EMPTY_COPY.sales}
                />
              )}
            </Panel>
            <Panel title="Report controls" subtitle="Export and generate reports">
              <div className="report-summary">
                <div><span>Total completed sales</span><strong>{formatNaira(fin?.netSales ?? null)}</strong></div>
                <div><span>Peak period</span><strong>{peakBucket ? `${peakBucket.bucket} (${formatNaira(peakBucket.gmv)})` : '—'}</strong></div>
                <div><span>Average per period</span><strong>{formatNaira(avgBucket)}</strong></div>
              </div>
              <div className="row-actions row-actions-start">
                <Button
                  variant="secondary"
                  icon={<FileSpreadsheet size={15} />}
                  onClick={() => void attempt('Generate report', VIEW_EXPECTATION.sales, () => backend.reports.sales(period))}
                >
                  Generate report
                </Button>
                <Button variant="primary" icon={<Download size={15} />} onClick={exportReport}>Download sales CSV</Button>
              </div>
            </Panel>
          </section>
        </>
      )}

      {view === 'products' && (
        <Panel title="Category & product performance" subtitle={`Ranked by GMV in ${PERIOD_LABEL[period].toLowerCase()}`} flush>
          {categories.length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Category</th><th className="num">Orders</th><th className="num">Units sold</th><th className="num">GMV</th><th className="num">Refunded</th></tr></thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.category}>
                      <td><strong>{cat.category}</strong></td>
                      <td className="num">{formatCount(cat.orderCount)}</td>
                      <td className="num">{formatCount(cat.unitsSold)}</td>
                      <td className="num">{formatNaira(cat.gmv)}</td>
                      <td className="num">{formatNaira(cat.refunded)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No best-seller data yet"
              description={fin ? 'Zero product or category sales recorded in this period.' : VIEW_EMPTY_COPY.products}
            />
          )}
        </Panel>
      )}

      {view === 'vendors' && (
        <Panel title="Top-performing vendors" subtitle={`Ranked by total sales in ${PERIOD_LABEL[period].toLowerCase()}`} flush>
          {sortedSellers.length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Seller</th><th>KYC</th><th className="num">Live products</th><th className="num">Orders</th><th className="num">GMV</th><th className="num">Commission</th><th className="num">Earnings</th></tr></thead>
                <tbody>
                  {sortedSellers.map((s) => (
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
            <EmptyState title="No vendor performance data yet" description={VIEW_EMPTY_COPY.vendors} />
          )}
        </Panel>
      )}

      {view === 'customers' && (
        <section className="split-grid">
          <Panel title="Customer growth" subtitle={`Buyer metrics for ${PERIOD_LABEL[period].toLowerCase()}`}>
            {cust ? (
              <div className="report-summary">
                <div><span>Total registered buyers</span><strong>{formatCount(cust.totalRegisteredBuyers)}</strong></div>
                <div><span>Verified buyers</span><strong>{formatCount(cust.verifiedBuyers)}</strong></div>
                <div><span>Active buyers in period</span><strong>{formatCount(cust.buyingBuyers)}</strong></div>
                <div><span>New buyers</span><strong>{formatCount(cust.newBuyers)}</strong></div>
                <div><span>Returning buyers</span><strong>{formatCount(cust.returningBuyers)}</strong></div>
              </div>
            ) : (
              <EmptyState title="No customer growth data yet" description={VIEW_EMPTY_COPY.customers} />
            )}
          </Panel>
          <Panel title="Buyer retention & value" subtitle="Repeat rate and order frequency">
            {cust ? (
              <div className="report-summary">
                <div><span>Repeat purchase rate</span><strong>{cust.repeatRatePct}%</strong></div>
                <div><span>Average orders per buyer</span><strong>{cust.avgOrdersPerBuyer}</strong></div>
                <div><span>Average order value</span><strong>{formatNaira(cust.avgOrderValue)}</strong></div>
                <div><span>Active auction watchers</span><strong>{formatCount(cust.activeAuctionWatchers)}</strong></div>
              </div>
            ) : (
              <EmptyState title="No signup data yet" description={VIEW_EMPTY_COPY.customers} />
            )}
          </Panel>
        </section>
      )}

      {view === 'carts' && (
        <Panel>
          <EmptyState title="No abandoned carts yet" description={VIEW_EMPTY_COPY.carts} />
          <div className="tx-foot tx-foot-pad">
            <StatCard label="Abandoned cart value" value={formatNaira(null)} detail="pending backend · BE-154" tone="warning" />
            <StatCard label="Expired checkouts" value={formatCount(fin?.checkoutExpiredCount ?? null)} detail={fin ? `${PERIOD_LABEL[period]} · live` : 'pending backend'} tone="accent" />
            <StatCard label="Failed checkouts" value={formatCount(fin?.checkoutFailedCount ?? null)} detail={fin ? `${PERIOD_LABEL[period]} · live` : 'pending backend'} tone="info" />
          </div>
        </Panel>
      )}

      {view === 'revenue' && (
        <section className="split-grid">
          <Panel title="Revenue mix" subtitle={`Platform revenue in ${PERIOD_LABEL[period].toLowerCase()}`}>
            {fin ? (
              <div className="report-summary">
                <div><span>Gross merchandise value</span><strong>{formatNaira(fin.gmv)}</strong></div>
                <div><span>Net sales</span><strong>{formatNaira(fin.netSales)}</strong></div>
                <div><span>Commission earned</span><strong>{formatNaira(fin.commissionEarned)}</strong></div>
                <div><span>Seller earnings settled</span><strong>{formatNaira(fin.sellerEarningsSettled)}</strong></div>
                <div><span>Escrow balance</span><strong>{formatNaira(fin.escrowBalance)}</strong></div>
                <div><span>Pending commission estimate</span><strong>{formatNaira(fin.pendingCommissionEstimate)}</strong></div>
              </div>
            ) : (
              <EmptyState title="No revenue data yet" description={VIEW_EMPTY_COPY.revenue} />
            )}
          </Panel>
          <Panel title="Payment reconciliation & categories" subtitle="Integrity flags and category commission base">
            {recon.length > 0 ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Flag</th><th>Reference</th><th>Severity</th></tr></thead>
                  <tbody>
                    {recon.map((f, idx) => (
                      <tr key={`${f.flag}-${f.reference}-${idx}`}>
                        <td><strong>{f.flag}</strong><span className="muted block">{f.detail}</span></td>
                        <td className="mono">{f.reference}</td>
                        <td><Badge tone={f.severity === 'critical' ? 'danger' : 'warning'}>{f.severity}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : fin ? (
              <EmptyState title="No reconciliation flags" description="All checked orders, checkouts, and escrow records reconciled cleanly in this period." />
            ) : (
              <EmptyState title="No commission data yet" description={VIEW_EMPTY_COPY.revenue} />
            )}
          </Panel>
        </section>
      )}
    </div>
  );
}

export function SalesReportPage() {
  return <ReportsView view="sales" />;
}

export function ProductPerformancePage() {
  return <ReportsView view="products" />;
}

export function VendorPerformancePage() {
  return <ReportsView view="vendors" />;
}

export function CustomerGrowthPage() {
  return <ReportsView view="customers" />;
}

export function AbandonedCartsPage() {
  return <ReportsView view="carts" />;
}

export function RevenueCommissionsPage() {
  return <ReportsView view="revenue" />;
}
