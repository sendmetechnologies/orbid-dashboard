import { useMemo, useState } from 'react';
import { ArrowRight, Check, Download, FileText, Landmark, Send, X } from 'lucide-react';
import { useApp } from '../state/store';
import type { PaymentRecord, RefundRecord, WithdrawalRecord } from '../lib/types';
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
  TextArea,
  TextInput,
} from '../components/ui';
import { formatNaira } from '../lib/format';

type View = 'payments' | 'transactions' | 'settlements' | 'withdrawals' | 'refunds' | 'reports';

const REPORT_PERIOD = 'December 2026';

function FinanceView({ view }: { view: View }) {
  const { data, backend, attempt, busyLabel } = useApp();
  const [paymentQuery, setPaymentQuery] = useState('');
  const [txFilter, setTxFilter] = useState<'all' | PaymentRecord['status']>('all');
  const [refundTarget, setRefundTarget] = useState<RefundRecord | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<{ item: WithdrawalRecord; action: 'approve' | 'reject' } | null>(null);
  const [withdrawNote, setWithdrawNote] = useState('');
  const [gross, setGross] = useState('');
  const [commissionPct, setCommissionPct] = useState('');
  const [calcResult, setCalcResult] = useState<{ commission: number; net: number } | null>(null);

  const successful = data.payments.filter((p) => p.status === 'successful');
  const failed = data.payments.filter((p) => p.status === 'failed');
  const pendingSettlements = data.settlements.filter((s) => s.status === 'pending');
  const pendingWithdrawals = data.withdrawals.filter((w) => w.status === 'submitted');
  const forwardedWithdrawals = data.withdrawals.filter((w) => w.status === 'forwarded');
  const approvedRefunds = data.refunds.filter((r) => r.status === 'approved');
  const totalVolume = successful.reduce((sum, p) => sum + p.amount, 0);
  const totalCommission = data.settlements.reduce((sum, s) => sum + s.commission, 0);
  const totalNet = data.settlements.reduce((sum, s) => sum + s.net, 0);

  const paymentsKnown = data.payments.length > 0;
  const settlementsKnown = data.settlements.length > 0;

  const calcGross = Math.max(0, Number(gross) || 0);
  const calcPct = Math.max(0, Math.min(100, Number(commissionPct) || 0));

  const filteredPayments = useMemo(() => data.payments.filter((p) => {
    const q = paymentQuery.trim().toLowerCase();
    return !q || [p.reference, p.customer, p.purpose].some((x) => x.toLowerCase().includes(q));
  }), [data.payments, paymentQuery]);

  const filteredTransactions = data.payments.filter((p) => txFilter === 'all' || p.status === txFilter);

  const processWithdrawal = async (item: WithdrawalRecord) => {
    if (item.isChinese) {
      await attempt('Forward withdrawal to Chinese Team Manager', 'BE-086', () => backend.finance.forwardWithdrawal(item.id));
    } else {
      setWithdrawTarget({ item, action: 'approve' });
      setWithdrawNote('');
    }
  };

  const decideWithdrawal = async () => {
    if (!withdrawTarget) return;
    const { item, action } = withdrawTarget;
    await attempt(
      action === 'approve' ? 'Approve withdrawal' : 'Reject withdrawal',
      'BE-087',
      () => backend.finance.decideWithdrawal(item.id, action === 'approve' ? 'approved' : 'rejected', withdrawNote.trim() || undefined),
    );
    setWithdrawTarget(null);
    setWithdrawNote('');
  };

  const markPaid = async (item: WithdrawalRecord) => {
    await attempt('Mark withdrawal paid', 'BE-088', () => backend.finance.markWithdrawalPaid(item.id));
  };

  const markSettled = async (id: string) => {
    await attempt('Mark settlement settled', 'BE-083', () => backend.finance.markSettled(id));
  };

  const processRefund = async () => {
    if (!refundTarget) return;
    await attempt('Process refund', 'BE-090', () => backend.finance.processRefund(refundTarget.id));
    setRefundTarget(null);
  };

  const calculateCommission = async () => {
    const result = await attempt('Calculate platform commission', 'BE-084', () => backend.finance.calculateCommission({ gross: calcGross, commissionPct: calcPct }));
    if (result.ok) {
      setCalcResult(result.data);
    } else {
      setCalcResult(null);
    }
  };

  const generateReport = async () => {
    await attempt('Generate report', 'BE-091', () => backend.finance.reports(REPORT_PERIOD));
  };

  const exportReport = async () => {
    await attempt('Export financial report', 'BE-156', () => backend.reports.export('finance', REPORT_PERIOD));
  };

  return (
    <div className="page">
      <PageHeader
        title={
          view === 'payments' ? 'Payments'
            : view === 'transactions' ? 'Transactions'
              : view === 'settlements' ? 'Settlements & commissions'
                : view === 'withdrawals' ? 'Withdrawal requests'
                  : view === 'refunds' ? 'Refunds'
                    : 'Financial reports'
        }
        subtitle={
          view === 'payments' ? 'Incoming payments recorded against orders and wallets.'
            : view === 'transactions' ? 'Successful, failed and pending transaction history.'
              : view === 'settlements' ? 'Vendor settlement calculations and platform commission.'
                : view === 'withdrawals' ? 'Process vendor withdrawal requests, including the Chinese Team Manager handoff.'
                  : view === 'refunds' ? 'Approved refunds ready to process.'
                    : 'Period reports for finance review.'
        }
      />

      {view === 'payments' && (
        <Panel flush>
          <div className="table-toolbar">
            <SearchBar value={paymentQuery} onChange={setPaymentQuery} placeholder="Search reference, customer or purpose" />
            <Badge tone="neutral">{filteredPayments.length} recorded</Badge>
          </div>
          {filteredPayments.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Reference</th><th>Customer</th><th>Purpose</th><th className="num">Amount</th><th>Provider</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td><strong className="mono">{payment.reference}</strong></td>
                      <td>{payment.customer}</td>
                      <td>{payment.purpose}</td>
                      <td className="num">{formatNaira(payment.amount)}</td>
                      <td>{payment.provider}</td>
                      <td><Badge tone={payment.status === 'successful' ? 'success' : payment.status === 'failed' ? 'danger' : 'warning'} dot>{payment.status}</Badge></td>
                      <td>{payment.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : paymentsKnown ? (
            <EmptyState title="No payments match" description="Adjust the search." />
          ) : (
            <EmptyState title="Payments not available yet" description="BE-080 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
        </Panel>
      )}

      {view === 'transactions' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Successful and failed transaction history across payment purposes.</span>
            <div className="toolbar-right">
              <Select value={txFilter} onChange={(e) => setTxFilter(e.target.value as typeof txFilter)} aria-label="Filter transaction status">
                <option value="all">All transactions</option>
                <option value="successful">Successful</option>
                <option value="failed">Failed</option>
                <option value="pending">Pending</option>
              </Select>
              <Badge tone="neutral">{filteredTransactions.length} shown</Badge>
            </div>
          </div>
          {filteredTransactions.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Transaction</th><th>Customer</th><th>Type</th><th className="num">Amount</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td><strong className="mono">{tx.reference}</strong></td>
                      <td>{tx.customer}</td>
                      <td>{tx.purpose.startsWith('Wallet') ? 'Wallet funding' : 'Order payment'}</td>
                      <td className="num">{formatNaira(tx.amount)}</td>
                      <td><Badge tone={tx.status === 'successful' ? 'success' : tx.status === 'failed' ? 'danger' : 'warning'} dot>{tx.status}</Badge></td>
                      <td>{tx.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : paymentsKnown ? (
            <EmptyState title="No transactions match" description="Adjust the status filter." />
          ) : (
            <EmptyState title="Transactions not available yet" description="BE-081 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
          <div className="tx-foot tx-foot-pad">
            <StatCard label="Success rate" value={paymentsKnown ? `${((successful.length / Math.max(1, data.payments.length)) * 100).toFixed(1)}%` : '—'} detail={paymentsKnown ? `${failed.length} failed` : 'Pending backend — BE-081'} tone="success" />
            <StatCard label="Failed volume" value={paymentsKnown ? formatNaira(failed.reduce((s, p) => s + p.amount, 0)) : '—'} detail={paymentsKnown ? 'Flagged for provider follow-up' : 'Pending backend — BE-081'} tone="danger" />
            <StatCard label="Pending settlement" value={settlementsKnown ? formatNaira(pendingSettlements.reduce((s, p) => s + p.net, 0)) : '—'} detail={settlementsKnown ? 'Vendor net awaiting settlement' : 'Pending backend — BE-082'} tone="info" />
          </div>
        </Panel>
      )}

      {view === 'settlements' && (
        <section className="split-grid">
          <Panel title="Vendor settlements" subtitle="Gross, commission and net per order" flush>
            {data.settlements.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Vendor</th><th>Order</th><th className="num">Gross</th><th className="num">Fee</th><th className="num">Net</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                  <tbody>
                    {data.settlements.map((settlement) => (
                      <tr key={settlement.id}>
                        <td><strong>{settlement.vendor}</strong><span className="muted block">{settlement.date}</span></td>
                        <td className="mono">{settlement.orderRef}</td>
                        <td className="num">{formatNaira(settlement.gross)}</td>
                        <td className="num">{settlement.commissionPct}% · {formatNaira(settlement.commission)}</td>
                        <td className="num"><strong>{formatNaira(settlement.net)}</strong></td>
                        <td><Badge tone={settlement.status === 'settled' ? 'success' : 'warning'} dot>{settlement.status}</Badge></td>
                        <td>{settlement.status === 'pending' ? <Button variant="primary" size="sm" onClick={() => markSettled(settlement.id)}>Mark settled</Button> : <span className="muted">Completed</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="Settlements not available yet" description="BE-082 (see docs/BACKEND_EXPECTATIONS.md)" />
            )}
          </Panel>

          <Panel title="Commission calculator" subtitle="Calculate platform fee and vendor net before settlement">
            <div className="stack-form">
              <FormRow>
                <Field label="Gross order amount (₦)" htmlFor="calc-gross">
                  <TextInput id="calc-gross" type="number" min="0" value={gross} onChange={(e) => setGross(e.target.value)} />
                </Field>
                <Field label="Commission (%)" htmlFor="calc-pct">
                  <TextInput id="calc-pct" type="number" min="0" max="100" value={commissionPct} onChange={(e) => setCommissionPct(e.target.value)} />
                </Field>
              </FormRow>
              <div className="calc-result">
                <div><span>Platform commission</span><strong>{calcResult ? formatNaira(calcResult.commission) : '—'}</strong></div>
                <div><span>Vendor net payout</span><strong>{calcResult ? formatNaira(calcResult.net) : '—'}</strong></div>
              </div>
              <div className="row-actions row-actions-start">
                <Button variant="primary" onClick={calculateCommission}>Calculate commission</Button>
              </div>
              <p className="panel-note">Results are calculated by the backend — BE-084 (see docs/BACKEND_EXPECTATIONS.md). Vendor-specific commission rates are set in Vendor management.</p>
            </div>
          </Panel>
        </section>
      )}

      {view === 'withdrawals' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Process vendor withdrawal requests. Chinese vendor requests are forwarded to the Chinese Team Manager for approval.</span>
            <Badge tone="warning">{data.withdrawals.length ? `${pendingWithdrawals.length + forwardedWithdrawals.length} in flight` : 'Pending backend — BE-085'}</Badge>
          </div>
          {data.withdrawals.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Withdrawal</th><th>Vendor</th><th className="num">Amount</th><th>Destination</th><th>Status</th><th>Approval path</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.withdrawals.map((withdrawal) => (
                    <tr key={withdrawal.id}>
                      <td><strong className="mono">{withdrawal.reference}</strong><span className="muted block">{withdrawal.requestedAt}</span></td>
                      <td><strong>{withdrawal.vendor}</strong>{withdrawal.isChinese && <Badge tone="info">Chinese seller</Badge>}</td>
                      <td className="num">{formatNaira(withdrawal.amount)}</td>
                      <td>{withdrawal.bank}</td>
                      <td><Badge tone={withdrawal.status === 'approved' || withdrawal.status === 'paid' ? 'success' : withdrawal.status === 'rejected' ? 'danger' : withdrawal.status === 'forwarded' ? 'info' : 'warning'} dot>{withdrawal.status}</Badge></td>
                      <td className="cell-wrap">
                        {withdrawal.isChinese ? (
                          <span className="path-note">
                            <Send size={13} aria-hidden="true" />
                            {withdrawal.status === 'submitted' && 'Operations must process & forward'}
                            {withdrawal.status === 'forwarded' && `Forwarded by ${withdrawal.decidedBy ?? 'Finance Admin'} · awaiting Chinese Team Manager`}
                            {withdrawal.status === 'approved' && `Approved by ${withdrawal.decidedBy ?? 'Chinese Team Manager'}`}
                            {withdrawal.status === 'paid' && 'Paid'}
                            {withdrawal.status === 'rejected' && `Rejected${withdrawal.note ? `: ${withdrawal.note}` : ''}`}
                          </span>
                        ) : (
                          <span className="path-note">{withdrawal.status === 'submitted' ? 'Finance Admin review' : `Decided by ${withdrawal.decidedBy ?? 'Finance Admin'}`}</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {withdrawal.status === 'submitted' && withdrawal.isChinese && (
                            <Button variant="primary" size="sm" icon={<ArrowRight size={14} />} onClick={() => processWithdrawal(withdrawal)}>
                              Process &amp; forward
                            </Button>
                          )}
                          {withdrawal.status === 'submitted' && !withdrawal.isChinese && (
                            <>
                              <Button variant="primary" size="sm" icon={<Check size={14} />} onClick={() => processWithdrawal(withdrawal)}>
                                Approve
                              </Button>
                              <Button variant="danger" size="sm" icon={<X size={14} />} onClick={() => { setWithdrawTarget({ item: withdrawal, action: 'reject' }); setWithdrawNote(''); }}>
                                Reject
                              </Button>
                            </>
                          )}
                          {withdrawal.status === 'forwarded' && !withdrawal.isChinese && (
                            <span className="muted">Awaiting manager</span>
                          )}
                          {withdrawal.status === 'approved' && (
                            <Button variant="secondary" size="sm" onClick={() => markPaid(withdrawal)}>Mark paid</Button>
                          )}
                          {withdrawal.status === 'forwarded' && withdrawal.isChinese && <span className="muted">Manager decision required</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Withdrawals not available yet" description="BE-085 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
          <p className="panel-note panel-note-pad"><Landmark size={13} aria-hidden="true" /> Chinese seller withdrawals: operations processes and forwards, then the Chinese Team Manager approves on the Chinese withdrawal approvals page.</p>
        </Panel>
      )}

      {view === 'refunds' && (
        <Panel flush>
          <div className="table-toolbar">
            <span className="toolbar-copy">Approved refunds ready to process.</span>
            <Badge tone="warning">{data.refunds.length ? `${approvedRefunds.length} awaiting processing` : 'Pending backend — BE-089'}</Badge>
          </div>
          {data.refunds.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Refund</th><th>Order</th><th>Customer</th><th className="num">Amount</th><th>Reason</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.refunds.map((refund) => (
                    <tr key={refund.id}>
                      <td><strong className="mono">{refund.reference}</strong><span className="muted block">{refund.date}</span></td>
                      <td className="mono">{refund.orderRef}</td>
                      <td>{refund.customer}</td>
                      <td className="num">{formatNaira(refund.amount)}</td>
                      <td>{refund.reason}</td>
                      <td><Badge tone={refund.status === 'processed' ? 'success' : 'warning'} dot>{refund.status}</Badge></td>
                      <td>{refund.status === 'approved' ? <Button variant="primary" size="sm" onClick={() => setRefundTarget(refund)}>Process refund</Button> : <span className="muted">Processed</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Refunds not available yet" description="BE-089 (see docs/BACKEND_EXPECTATIONS.md)" />
          )}
        </Panel>
      )}

      {view === 'reports' && (
        <section className="split-grid">
          <Panel title="Financial report builder" subtitle="Period report for finance review (30d)">
            <div className="report-summary">
              <div><span>Period</span><strong>{data.financialSummary ? 'Last 30 days (live)' : REPORT_PERIOD}</strong></div>
              <div><span>Gross volume</span><strong>{formatNaira(data.financialSummary?.gmv ?? (paymentsKnown ? totalVolume : null))}</strong></div>
              <div><span>Commission earned</span><strong>{formatNaira(data.financialSummary?.commissionEarned ?? (settlementsKnown ? totalCommission : null))}</strong></div>
              <div><span>Vendor net</span><strong>{formatNaira(data.financialSummary?.sellerEarningsSettled ?? (settlementsKnown ? totalNet : null))}</strong></div>
              <div><span>Failed transactions</span><strong>{data.financialSummary ? data.financialSummary.checkoutFailedCount : (paymentsKnown ? failed.length : '—')}</strong></div>
              <div><span>Pending settlements</span><strong>{data.financialSummary ? data.financialSummary.pendingSettlements : (settlementsKnown ? pendingSettlements.length : '—')}</strong></div>
            </div>
            {!data.financialSummary && (
              <p className="panel-note">Report figures pending backend connection — BE-091 (see docs/BACKEND_EXPECTATIONS.md).</p>
            )}
            <div className="row-actions row-actions-start">
              <Button variant="primary" icon={<Download size={15} />} onClick={exportReport}>Export financial report</Button>
              <Button variant="secondary" icon={<FileText size={15} />} onClick={generateReport}>Generate report</Button>
            </div>
          </Panel>
          <Panel title="Recent export log" subtitle="Backend exports appear here" flush>
            {data.reportExportLog.length > 0 ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Report</th><th>Period</th><th>Format</th><th>Exported</th></tr></thead>
                  <tbody>
                    {data.reportExportLog.map((entry, idx) => (
                      <tr key={`${entry.reportName}-${entry.createdAt}-${idx}`}>
                        <td><strong>{entry.reportName}</strong></td>
                        <td>{entry.periodLabel}</td>
                        <td><Badge tone="neutral">{entry.format}</Badge></td>
                        <td className="muted">{entry.createdAt.slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No exports recorded yet"
                description={data.financialSummary ? 'Zero report exports logged for your account.' : 'BE-091 (see docs/BACKEND_EXPECTATIONS.md)'}
              />
            )}
          </Panel>
        </section>
      )}

      <ConfirmModal
        open={Boolean(refundTarget)}
        title="Process approved refund?"
        description={refundTarget ? `${refundTarget.reference} will return ${formatNaira(refundTarget.amount)} to ${refundTarget.customer}. Refund execution is routed through the backend — BE-090 (see docs/BACKEND_EXPECTATIONS.md).` : ''}
        confirmLabel="Process refund"
        tone="primary"
        onConfirm={processRefund}
        onClose={() => setRefundTarget(null)}
      />

      <Modal
        open={Boolean(withdrawTarget)}
        title={withdrawTarget?.action === 'approve' ? 'Approve withdrawal' : 'Reject withdrawal'}
        subtitle={withdrawTarget ? `${withdrawTarget.item.reference} · ${withdrawTarget.item.vendor} · ${formatNaira(withdrawTarget.item.amount)}` : ''}
        onClose={() => setWithdrawTarget(null)}
        footer={<><Button variant="ghost" onClick={() => setWithdrawTarget(null)}>Cancel</Button><Button variant={withdrawTarget?.action === 'approve' ? 'primary' : 'danger'} onClick={decideWithdrawal} loading={Boolean(busyLabel)}>{withdrawTarget?.action === 'approve' ? 'Approve withdrawal' : 'Reject withdrawal'}</Button></>}
      >
        <Field label="Decision note (optional)" htmlFor="withdraw-note">
          <TextArea id="withdraw-note" rows={3} value={withdrawNote} onChange={(e) => setWithdrawNote(e.target.value)} placeholder="Add a note for the vendor and audit trail" />
        </Field>
        <p className="panel-note">Standard vendor withdrawals are decided by Finance Admin. Chinese vendor withdrawals must be forwarded to the Chinese Team Manager for approval.</p>
      </Modal>
    </div>
  );
}

export function PaymentsPage() {
  return <FinanceView view="payments" />;
}

export function TransactionsPage() {
  return <FinanceView view="transactions" />;
}

export function SettlementsPage() {
  return <FinanceView view="settlements" />;
}

export function WithdrawalsPage() {
  return <FinanceView view="withdrawals" />;
}

export function RefundsPage() {
  return <FinanceView view="refunds" />;
}

export function FinanceReportsPage() {
  return <FinanceView view="reports" />;
}
