import { Body, Controller, Get, Module, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { all, insert, one, run, transaction } from '../common/db';
import { config } from '../common/config';
import { badRequest, conflict, notFound, unauthorized } from '../common/errors';
import { JwtAuthGuard, newId, Roles, RolesGuard, type JwtPayload } from '../common/auth';
import { parse } from '../common/validate';
import { planPayoutBatch } from '../core/algorithms/payout';
import { reconcile, type Effect, type PaymentState, type WebhookEvent } from '../core/algorithms/webhook';
import { transition, type BookingStatus } from '../core/algorithms/state-machine';

const webhookSchema = z.object({
  order_id: z.string(), status_code: z.string(), gross_amount: z.string(),
  transaction_status: z.string(), fraud_status: z.enum(['accept', 'challenge', '']).default('accept'),
  signature_key: z.string(),
}).strict();

function postLedger(occurredAt: string, description: string, debit: string, credit: string, amount: number, referenceType: string, referenceId: string) {
  insert('ledger_entries', {
    id: newId('led'), occurred_at: occurredAt, description, debit_account: debit,
    credit_account: credit, amount_idr: amount, reference_type: referenceType,
    reference_id: referenceId, created_at: occurredAt,
  });
}

function applyEffects(paymentId: string, bookingId: string, status: PaymentState, effects: readonly Effect[]): void {
  transaction(() => {
    const at = new Date().toISOString();
    run('UPDATE payments SET status = ?, paid_at = ? WHERE id = ?', [status, status === 'PAID' ? at : null, paymentId]);
    const booking = one<{ id: string; status: BookingStatus; version: number; commission_snapshot: string }>('SELECT id, status, version, commission_snapshot FROM bookings WHERE id = ?', [bookingId]);
    if (!booking) return;

    if (effects.includes('CONFIRM_BOOKING') && booking.status === 'PENDING_PAYMENT') {
      const next = transition({ status: booking.status, version: booking.version }, 'PAYMENT_PAID');
      run('UPDATE bookings SET status = ?, version = ?, updated_at = ? WHERE id = ?', [next.status, next.version, at, bookingId]);
      const snapshot = JSON.parse(booking.commission_snapshot) as { totalIdr: number };
      postLedger(at, 'Payment captured', 'BANK_CASH', 'CUSTOMER_RECEIVABLE', snapshot.totalIdr, 'PAYMENT', paymentId);
    }
    if (effects.includes('CANCEL_BOOKING') && booking.status === 'PENDING_PAYMENT') {
      const next = transition({ status: booking.status, version: booking.version }, 'PAYMENT_EXPIRED');
      run('UPDATE bookings SET status = ?, version = ?, updated_at = ?, cancelled_at = ? WHERE id = ?', [next.status, next.version, at, at, bookingId]);
    }
    if (effects.includes('POST_REFUND')) {
      const payment = one<{ amount_idr: number }>('SELECT amount_idr FROM payments WHERE id = ?', [paymentId]);
      if (payment) postLedger(at, 'Refund issued', 'REFUND_PAYABLE', 'BANK_CASH', payment.amount_idr, 'REFUND', paymentId);
    }
  });
}

@Controller()
export class PaymentController {
  @Post('webhooks/midtrans')
  webhook(@Body() body: unknown) {
    const input = parse(webhookSchema, body);
    const event: WebhookEvent = {
      orderId: input.order_id, statusCode: input.status_code, grossAmount: input.gross_amount,
      transactionStatus: input.transaction_status, fraudStatus: input.fraud_status,
    };
    const payment = one<{ id: string; booking_id: string; status: PaymentState }>('SELECT * FROM payments WHERE provider_order_id = ?', [event.orderId]);
    if (!payment) throw notFound('PAYMENT_NOT_FOUND');
    const decision = reconcile(payment.status, event, config.midtransServerKey, input.signature_key);
    if (decision.action === 'REJECT') throw unauthorized('INVALID_SIGNATURE', 'Webhook signature invalid');
    if (decision.action === 'APPLY' && decision.newStatus) applyEffects(payment.id, payment.booking_id, decision.newStatus, decision.effects);
    return { received: true, action: decision.action, reason: decision.reason };
  }

  @Post('dev/payments/:orderId/settle')
  devSettle(@Param('orderId') orderId: string) {
    if (config.isProd) throw notFound('NOT_FOUND');
    const payment = one<{ id: string; booking_id: string; status: PaymentState; amount_idr: number }>('SELECT * FROM payments WHERE provider_order_id = ?', [orderId]);
    if (!payment) throw notFound('PAYMENT_NOT_FOUND');
    const event: WebhookEvent = {
      orderId, statusCode: '200', grossAmount: String(payment.amount_idr),
      transactionStatus: 'settlement', fraudStatus: 'accept',
    };
    const signature = require('node:crypto').createHmac('sha256', config.midtransServerKey)
      .update(`${orderId}200${payment.amount_idr}${config.midtransServerKey}`).digest('hex') as string;
    const decision = reconcile(payment.status, event, config.midtransServerKey, signature);
    if (decision.action === 'APPLY' && decision.newStatus) applyEffects(payment.id, payment.booking_id, decision.newStatus, decision.effects);
    return { received: true, action: decision.action, reason: decision.reason };
  }
}

@Controller('admin/payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminPaymentController {
  @Get() list() { return all('SELECT * FROM payments ORDER BY created_at DESC'); }
}

@Controller('admin/finance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminFinanceController {
  @Get('ledger') ledger() { return all('SELECT * FROM ledger_entries ORDER BY occurred_at DESC LIMIT 500'); }

  @Get('commission-rules') rules() {
    return all('SELECT * FROM commission_rules ORDER BY effective_from DESC');
  }

  @Post('commission-rules')
  createRule(@Body() body: unknown, @Req() request: { user: JwtPayload }) {
    const input = parse(z.object({
      name: z.string().min(2), fixedFeeIdr: z.number().int().nonnegative(),
      percentBps: z.number().int().min(0).max(10000), effectiveFrom: z.string(),
      therapistId: z.string().nullable().default(null),
    }).strict(), body);
    const id = newId('cr');
    insert('commission_rules', {
      id, name: input.name, fixed_fee_idr: input.fixedFeeIdr, percent_bps: input.percentBps,
      effective_from: input.effectiveFrom, effective_to: null, therapist_id: input.therapistId,
      active: 1, created_by: request.user.sub, created_at: new Date().toISOString(),
    });
    return one('SELECT * FROM commission_rules WHERE id = ?', [id]);
  }

  @Post('expenses')
  createExpense(@Body() body: unknown, @Req() request: { user: JwtPayload }) {
    const input = parse(z.object({
      category: z.string().min(2), amountIdr: z.number().int().positive(),
      description: z.string().min(2), incurredAt: z.string(),
    }).strict(), body);
    const id = newId('exp');
    insert('expenses', {
      id, category: input.category, amount_idr: input.amountIdr, description: input.description,
      incurred_at: input.incurredAt, receipt_url: null, status: 'PENDING', created_by: request.user.sub,
    });
    return one('SELECT * FROM expenses WHERE id = ?', [id]);
  }

  @Patch('expenses/:id/approve')
  approveExpense(@Param('id') id: string) {
    const expense = one<{ id: string; status: string; amount_idr: number; incurred_at: string }>('SELECT * FROM expenses WHERE id = ?', [id]);
    if (!expense) throw notFound('EXPENSE_NOT_FOUND');
    if (expense.status === 'APPROVED') throw conflict('ALREADY_APPROVED', 'Expense already approved');
    transaction(() => {
      run("UPDATE expenses SET status = 'APPROVED' WHERE id = ?", [id]);
      postLedger(new Date().toISOString(), 'Expense approved', 'EXPENSE', 'BANK_CASH', expense.amount_idr, 'EXPENSE', id);
    });
    return one('SELECT * FROM expenses WHERE id = ?', [id]);
  }

  @Get('earnings') earnings() {
    return all(`SELECT e.*, t.display_name AS therapist_name FROM therapist_earnings e
      JOIN therapists t ON t.id = e.therapist_id ORDER BY e.created_at DESC`);
  }

  @Post('payout-batches')
  generateBatch(@Body() body: unknown, @Req() request: { user: JwtPayload }) {
    const input = parse(z.object({ periodStart: z.string(), periodEnd: z.string() }).strict(), body);
    const existing = one('SELECT * FROM payout_batches WHERE period_start = ? AND period_end = ?', [input.periodStart, input.periodEnd]);
    if (existing) return existing;
    const number = `PAY-${input.periodStart.slice(0, 10)}-${input.periodEnd.slice(0, 10)}`;
    const earnings = all<{ id: string; therapist_id: string; booking_id: string; net_payable_idr: number; status: 'ACCRUED' | 'PAYABLE' | 'IN_BATCH' | 'PAID' | 'VOID' }>(
      "SELECT * FROM therapist_earnings WHERE status IN ('ACCRUED','PAYABLE') AND created_at >= ? AND created_at < ?", [input.periodStart, input.periodEnd],
    ).map((e) => ({ id: e.id, therapistId: e.therapist_id, bookingId: e.booking_id, netPayableIdr: e.net_payable_idr, status: e.status }));
    const plan = planPayoutBatch({ periodStart: input.periodStart, periodEnd: input.periodEnd, batchNumber: number, earnings, adjustments: [] });
    const id = newId('batch');
    return transaction(() => {
      insert('payout_batches', {
        id, batch_number: number, period_start: input.periodStart, period_end: input.periodEnd,
        status: 'DRAFT', total_amount_idr: plan.totalIdr, entry_count: plan.items.length,
        created_by: request.user.sub, approved_by: null, approved_at: null, paid_at: null,
        external_ref: null, evidence_url: null, notes: null,
      });
      for (const item of plan.items) {
        insert('payout_batch_items', { batch_id: id, earning_id: item.earningId, therapist_id: item.therapistId, amount_idr: item.amountIdr, status: 'PENDING' });
        run("UPDATE therapist_earnings SET status = 'IN_BATCH', payout_batch_id = ? WHERE id = ?", [id, item.earningId]);
      }
      return one('SELECT * FROM payout_batches WHERE id = ?', [id]);
    });
  }

  @Get('payout-batches') batches() { return all('SELECT * FROM payout_batches ORDER BY period_start DESC'); }

  @Post('payout-batches/:id/approve')
  approve(@Param('id') id: string, @Req() request: { user: JwtPayload }) {
    const batch = one<{ id: string; status: string }>('SELECT id, status FROM payout_batches WHERE id = ?', [id]);
    if (!batch) throw notFound('BATCH_NOT_FOUND');
    if (batch.status !== 'DRAFT') throw conflict('BATCH_NOT_DRAFT', 'Only draft batches can be approved');
    const at = new Date().toISOString();
    transaction(() => {
      run("UPDATE payout_batches SET status = 'APPROVED', approved_by = ?, approved_at = ? WHERE id = ?", [request.user.sub, at, id]);
      run("UPDATE payout_batch_items SET status = 'PENDING' WHERE batch_id = ?", [id]);
    });
    return one('SELECT * FROM payout_batches WHERE id = ?', [id]);
  }

  @Post('payout-batches/:id/mark-paid')
  markPaid(@Param('id') id: string, @Body() body: unknown) {
    const input = parse(z.object({ externalRef: z.string().min(3), evidenceUrl: z.string().optional() }).strict(), body);
    const batch = one<{ id: string; status: string; total_amount_idr: number }>('SELECT * FROM payout_batches WHERE id = ?', [id]);
    if (!batch) throw notFound('BATCH_NOT_FOUND');
    if (batch.status !== 'APPROVED') throw conflict('BATCH_NOT_APPROVED', 'Approve the batch first');
    const at = new Date().toISOString();
    transaction(() => {
      run("UPDATE payout_batches SET status = 'PAID', paid_at = ?, external_ref = ?, evidence_url = ? WHERE id = ?", [at, input.externalRef, input.evidenceUrl ?? null, id]);
      run("UPDATE payout_batch_items SET status = 'TRANSFERRED' WHERE batch_id = ?", [id]);
      run("UPDATE therapist_earnings SET status = 'PAID' WHERE payout_batch_id = ?", [id]);
      postLedger(at, 'Payout transferred', 'THERAPIST_PAYABLE', 'BANK_CASH', batch.total_amount_idr, 'PAYOUT', id);
    });
    return one('SELECT * FROM payout_batches WHERE id = ?', [id]);
  }
}

@Controller('therapist/finance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('THERAPIST')
export class TherapistFinanceController {
  @Get('summary')
  summary(@Req() request: { user: JwtPayload }) {
    const therapist = one<{ id: string; display_name: string; average_rating: number; completed_bookings: number }>(
      'SELECT id, display_name, average_rating, completed_bookings FROM therapists WHERE user_id = ?', [request.user.sub],
    );
    if (!therapist) throw notFound('THERAPIST_NOT_FOUND');
    const earnings = all<{ gross_idr: number; commission_idr: number; net_payable_idr: number }>(
      'SELECT gross_idr, commission_idr, net_payable_idr FROM therapist_earnings WHERE therapist_id = ?', [therapist.id],
    );
    const nextPayout = one<{ total: number }>(
      "SELECT COALESCE(SUM(amount_idr),0) AS total FROM payout_batch_items i JOIN payout_batches b ON b.id = i.batch_id WHERE i.therapist_id = ? AND b.status = 'APPROVED'", [therapist.id],
    );
    const bookings = all('SELECT id, code, service_id, status, scheduled_start FROM bookings WHERE therapist_id = ? ORDER BY scheduled_start DESC LIMIT 5', [therapist.id]);
    return {
      therapist: therapist.display_name,
      rating: therapist.average_rating,
      completedBookings: therapist.completed_bookings,
      grossIdr: earnings.reduce((sum, e) => sum + e.gross_idr, 0),
      commissionIdr: earnings.reduce((sum, e) => sum + e.commission_idr, 0),
      netIdr: earnings.reduce((sum, e) => sum + e.net_payable_idr, 0),
      nextPayoutIdr: Number(nextPayout?.total ?? 0),
      bookings,
    };
  }

  @Get('earnings')
  earnings(@Req() request: { user: JwtPayload }) {
    const therapist = one<{ id: string }>('SELECT id FROM therapists WHERE user_id = ?', [request.user.sub]);
    if (!therapist) throw notFound('THERAPIST_NOT_FOUND');
    return all('SELECT * FROM therapist_earnings WHERE therapist_id = ? ORDER BY created_at DESC', [therapist.id]);
  }

  @Get('payouts')
  payouts(@Req() request: { user: JwtPayload }) {
    const therapist = one<{ id: string }>('SELECT id FROM therapists WHERE user_id = ?', [request.user.sub]);
    if (!therapist) throw notFound('THERAPIST_NOT_FOUND');
    return all(`SELECT b.*, i.amount_idr AS item_amount_idr, i.status AS item_status FROM payout_batch_items i
      JOIN payout_batches b ON b.id = i.batch_id WHERE i.therapist_id = ? ORDER BY b.period_start DESC`, [therapist.id]);
  }
}

@Module({
  controllers: [PaymentController, AdminPaymentController, AdminFinanceController, TherapistFinanceController],
  providers: [JwtAuthGuard, RolesGuard],
})
export class FinanceModule {}
