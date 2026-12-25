import { useMemo, useState } from 'react';
import { Check, EyeOff, Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../state/store';
import type { ReportedVendor, ReviewRecord } from '../lib/types';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Panel,
  SearchBar,
  StatCard,
  StarRating,
  TextArea,
} from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'reviews' | 'reported' | 'satisfaction';

function TrustView({ view }: { view: View }) {
  const { data, backend, attempt, toast } = useApp();
  const [query, setQuery] = useState('');
  const [reportTarget, setReportTarget] = useState<ReportedVendor | null>(null);
  const [findings, setFindings] = useState('');

  const filteredReviews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.reviews.filter((r) => !q || [r.product, r.customer, r.vendor, r.body].some((x) => x.toLowerCase().includes(q)));
  }, [data.reviews, query]);
  const flagged = data.reviews.filter((r) => r.status === 'flagged');

  const toggleReview = async (review: ReviewRecord) => {
    const visible = review.status === 'hidden';
    await attempt('Set review visibility', 'BE-141', () => backend.trust.setReviewVisibility(review.id, visible));
  };

  const investigateReport = (report: ReportedVendor) => {
    setReportTarget(report);
    setFindings(report.findings ?? '');
  };

  const resolveReport = async () => {
    if (!reportTarget) return;
    if (!findings.trim()) { toast('Add investigation findings before resolving.', 'danger'); return; }
    const target = reportTarget;
    const result = await attempt('Resolve reported vendor', 'BE-143', () => backend.trust.resolveReport(target.id, findings.trim()));
    if (result.ok) {
      setReportTarget(null);
      setFindings('');
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={view === 'reviews' ? 'Customer reviews' : view === 'reported' ? 'Reported vendors' : 'Customer satisfaction'}
        subtitle={
          view === 'reviews' ? 'Moderate customer reviews and ratings across the marketplace.'
            : view === 'reported' ? 'Investigate reported vendors and record findings.'
              : 'Ratings distribution and support experience signals.'
        }
      />

      {view === 'reviews' && (
        <>
          <div className="stat-row">
            <StatCard label="Average rating" value="—" detail="Pending backend (BE-140)" tone="accent" />
            <StatCard label="Flagged reviews" value="—" detail="Awaiting moderation · pending backend (BE-140)" tone="warning" />
            <StatCard label="Hidden reviews" value="—" detail="Removed from storefront · pending backend (BE-140)" tone="danger" />
            <StatCard label="Published reviews" value="—" detail="Visible on product pages · pending backend (BE-140)" tone="success" />
          </div>

          <Panel flush>
            <div className="table-toolbar">
              <SearchBar value={query} onChange={setQuery} placeholder="Search review, customer or product" />
              <Badge tone="warning">{flagged.length ? formatCount(flagged.length) : '—'} flagged</Badge>
            </div>
            {filteredReviews.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Product</th><th>Customer</th><th>Rating</th><th>Review</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                  <tbody>
                    {filteredReviews.map((review) => (
                      <tr key={review.id}>
                        <td><strong>{review.product}</strong><span className="muted block">{review.vendor} · {review.date}</span></td>
                        <td>{review.customer}</td>
                        <td><StarRating rating={review.rating} /></td>
                        <td className="cell-wrap">{review.body}</td>
                        <td><Badge tone={review.status === 'published' ? 'success' : review.status === 'flagged' ? 'warning' : 'neutral'} dot>{review.status}</Badge></td>
                        <td>
                          <Button variant="ghost" size="sm" icon={<EyeOff size={14} />} onClick={() => toggleReview(review)}>{review.status === 'hidden' ? 'Restore' : 'Remove'}</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No reviews loaded" description="Customer reviews and moderation state arrive via BE-140 (trust.reviews) — pending backend connection. Reviews matching your search appear here." />}
          </Panel>
        </>
      )}

      {view === 'reported' && (
        <div className="stack">
          {data.reportedVendors.map((report) => (
            <Panel key={report.id} title={report.vendor} subtitle={`Reported by ${report.reporter} · ${report.date} · ${report.reason}`} actions={<Badge tone={report.status === 'resolved' ? 'success' : report.status === 'investigating' ? 'warning' : 'danger'} dot>{report.status}</Badge>}>
              <p className="complaint-detail">{report.detail}</p>
              {report.findings && <div className="reply-box"><strong>Investigation findings</strong><p>{report.findings}</p></div>}
              <div className="complaint-foot">
                <span className="muted">Reported vendor investigations are linked to vendor complaints and review reports.</span>
                {report.status !== 'resolved' && <Button variant="primary" icon={<ShieldAlert size={15} />} onClick={() => investigateReport(report)}>Record findings</Button>}
              </div>
            </Panel>
          ))}
          {!data.reportedVendors.length && <Panel><EmptyState title="No reported vendors loaded" description="Reports raised against vendors arrive via BE-142 (trust.reportedVendors) — pending backend connection." /></Panel>}
        </div>
      )}

      {view === 'satisfaction' && (
        <section className="split-grid">
          <Panel title="Customer satisfaction" subtitle="Ratings distribution and support experience">
            <div className="satisfaction-top">
              <div className="satisfaction-score">
                <strong>—</strong>
                <span>Rating distribution pending backend (BE-144)</span>
              </div>
              <div className="rating-bars">
                {[5, 4, 3, 2, 1].map((stars) => (
                  <div className="rating-row" key={stars}>
                    <span>{stars} star</span>
                    <div className="rating-track" />
                    <strong>—</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="inline-metrics">
              <div><span>Reviews published</span><strong>—</strong></div>
              <div><span>Negative reviews (1–2★)</span><strong>—</strong></div>
              <div><span>Tickets resolved</span><strong>—</strong></div>
            </div>
            <div className="notice notice-info"><Search size={14} aria-hidden="true" /> Satisfaction metrics arrive via BE-144 (trust.satisfaction) — pending backend connection.</div>
          </Panel>
          <Panel title="Satisfaction watch" subtitle="Signals that need attention">
            <ul className="simple-list">
              <li><span>Flagged reviews awaiting moderation</span><strong>{formatCount(null)}</strong></li>
              <li><span>Open complaints older than 24 hours</span><strong>{formatCount(null)}</strong></li>
              <li><span>Open disputes affecting escrow</span><strong>{formatCount(null)}</strong></li>
              <li><span>Vendors under investigation</span><strong>{formatCount(null)}</strong></li>
              <li><span>Average order value in disputes</span><strong>{formatNaira(null)}</strong></li>
            </ul>
            <div className="notice notice-warning"><Search size={14} aria-hidden="true" /> Supporting queues arrive via BE-140, BE-142, BE-065 and BE-078 — pending backend connection.</div>
          </Panel>
        </section>
      )}

      <Modal
        open={Boolean(reportTarget)}
        title={reportTarget ? `Investigation findings · ${reportTarget.vendor}` : 'Investigation findings'}
        subtitle={reportTarget ? `${reportTarget.reason} · reported by ${reportTarget.reporter}` : ''}
        onClose={() => setReportTarget(null)}
        footer={<><Button variant="ghost" onClick={() => setReportTarget(null)}>Cancel</Button><Button variant="primary" icon={<Check size={15} />} onClick={resolveReport}>Resolve report</Button></>}
      >
        {reportTarget && <p className="confirm-copy">{reportTarget.detail}</p>}
        <Field label="Findings and outcome" htmlFor="report-findings"><TextArea id="report-findings" rows={4} value={findings} onChange={(e) => setFindings(e.target.value)} placeholder="What did the investigation find and what happens next?" /></Field>
      </Modal>
    </div>
  );
}

export function ReviewsPage() {
  return <TrustView view="reviews" />;
}

export function ReportedVendorsPage() {
  return <TrustView view="reported" />;
}

export function SatisfactionPage() {
  return <TrustView view="satisfaction" />;
}
