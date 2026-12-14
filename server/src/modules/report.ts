import { Controller, Get, Module, Query, UseGuards } from '@nestjs/common';
import { all, one } from '../common/db';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/auth';
import { aggregateDaily, type LedgerEntry } from '../core/algorithms/report';

interface LedgerRow {
  occurred_at: string; debit_account: string; credit_account: string; amount_idr: number;
}

function period(query: { from?: string; to?: string }) {
  const to = query.to ? Date.parse(query.to) : Date.now();
  const from = query.from ? Date.parse(query.from) : to - 30 * 86_400_000;
  return { from: new Date(from).toISOString(), to: new Date(to).toISOString() };
}

function ledger(from: string, to: string): LedgerEntry[] {
  return all<LedgerRow>('SELECT occurred_at, debit_account, credit_account, amount_idr FROM ledger_entries WHERE occurred_at >= ? AND occurred_at <= ?', [from, to])
    .map((r) => ({ occurredAt: r.occurred_at, debitAccount: r.debit_account as LedgerEntry['debitAccount'], creditAccount: r.credit_account as LedgerEntry['creditAccount'], amountIdr: r.amount_idr }));
}

function totals(from: string, to: string) {
  const days = aggregateDaily(ledger(from, to), from, to);
  return days.reduce((acc, d) => ({
    grossCollectedIdr: acc.grossCollectedIdr + d.grossCollectedIdr,
    commissionIdr: acc.commissionIdr + d.commissionIdr,
    therapistAccruedIdr: acc.therapistAccruedIdr + d.therapistAccruedIdr,
    payoutsIdr: acc.payoutsIdr + d.payoutsIdr,
    refundsIdr: acc.refundsIdr + d.refundsIdr,
    expensesIdr: acc.expensesIdr + d.expensesIdr,
    netCashIdr: acc.netCashIdr + d.netCashIdr,
  }), { grossCollectedIdr: 0, commissionIdr: 0, therapistAccruedIdr: 0, payoutsIdr: 0, refundsIdr: 0, expensesIdr: 0, netCashIdr: 0 });
}

function csvCell(value: string | number): string {
  const text = String(value);
  // Prevent spreadsheet formula injection.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class ReportController {
  @Get('dashboard/summary')
  summary(@Query() query: { from?: string; to?: string }) {
    const { from, to } = period(query);
    const t = totals(from, to);
    const bookings = one<{ count: number }>('SELECT COUNT(*) AS count FROM bookings WHERE created_at >= ? AND created_at <= ?', [from, to]);
    const active = one<{ count: number }>("SELECT COUNT(*) AS count FROM therapists WHERE status = 'ACTIVE'");
    const recent = all('SELECT id, code, customer_id, service_id, therapist_id, status, scheduled_start, price_snapshot FROM bookings ORDER BY scheduled_start DESC LIMIT 8');
    const performance = all(`SELECT t.id, t.display_name AS therapist, t.average_rating AS rating,
      COUNT(e.id) AS bookings, COALESCE(SUM(e.gross_idr),0) AS revenue_idr, COALESCE(SUM(e.commission_idr),0) AS commission_idr
      FROM therapists t LEFT JOIN therapist_earnings e ON e.therapist_id = t.id
      GROUP BY t.id ORDER BY revenue_idr DESC LIMIT 5`);
    return {
      period: { from, to },
      bookings: Number(bookings?.count ?? 0),
      activeTherapists: Number(active?.count ?? 0),
      ...t,
      recentBookings: recent.map((b) => ({ ...b, price: JSON.parse(String(b.price_snapshot)) })),
      topTherapists: performance,
      daily: aggregateDaily(ledger(from, to), from, to),
    };
  }

  @Get('reports/summary')
  reportSummary(@Query() query: { from?: string; to?: string; type?: string }) {
    const { from, to } = period(query);
    const t = totals(from, to);
    const type = query.type ?? 'all';
    const rows = type === 'expenses'
      ? all('SELECT category, description, amount_idr, incurred_at, status FROM expenses ORDER BY incurred_at DESC')
      : type === 'bookings' || type === 'performance'
        ? all('SELECT code, customer_id, service_id, therapist_id, status, scheduled_start, price_snapshot FROM bookings ORDER BY scheduled_start DESC')
        : all('SELECT id, occurred_at, debit_account, credit_account, amount_idr, description FROM ledger_entries ORDER BY occurred_at DESC LIMIT 200');
    return { type, period: { from, to }, totals: t, rows };
  }

  @Get('reports/export')
  exportCsv(@Query() query: { from?: string; to?: string; type?: string }) {
    const { from, to } = period(query);
    const daily = aggregateDaily(ledger(from, to), from, to);
    const header = ['day', 'gross_collected_idr', 'commission_idr', 'therapist_accrued_idr', 'payouts_idr', 'refunds_idr', 'expenses_idr', 'net_cash_idr'];
    const lines = [header.join(','), ...daily.map((d) => [
      d.day, d.grossCollectedIdr, d.commissionIdr, d.therapistAccruedIdr,
      d.payoutsIdr, d.refundsIdr, d.expensesIdr, d.netCashIdr,
    ].map(csvCell).join(','))];
    return lines.join('\r\n');
  }

  @Get('audit-logs')
  auditLogs() { return all('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200'); }
}

@Module({ controllers: [ReportController], providers: [JwtAuthGuard, RolesGuard] })
export class ReportModule {}
