import { Body, Controller, Get, Module, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { all, insert, one, run, transaction } from '../common/db';
import { badRequest, conflict, notFound, unauthorized } from '../common/errors';
import { JwtAuthGuard, newId, Roles, RolesGuard, type JwtPayload } from '../common/auth';
import { parse } from '../common/validate';
import { quote } from '../core/algorithms/commission';
import {
  transition, IllegalTransitionError, StaleVersionError, type BookingEvent, type BookingStatus,
} from '../core/algorithms/state-machine';

interface BookingRow {
  id: string; code: string; customer_id: string; therapist_id: string | null; service_id: string;
  add_on_ids: string; scheduled_start: number; scheduled_end: number; service_area: string;
  status: BookingStatus; price_snapshot: string; commission_snapshot: string;
  customer_note: string | null; version: number; created_at: string; updated_at: string;
}

const quoteSchema = z.object({
  serviceId: z.string(), addOnIds: z.array(z.string()).default([]),
  therapistId: z.string().nullable().default(null), scheduledStart: z.string().datetime(),
}).strict();

const createSchema = quoteSchema.extend({
  address: z.string().min(5), city: z.string().min(2),
  latitude: z.number(), longitude: z.number(),
  note: z.string().optional(), idempotencyKey: z.string().min(8),
});

function activeRules(therapistId: string | null) {
  return all<{ id: string; therapist_id: string | null; fixed_fee_idr: number; percent_bps: number; effective_from: string; effective_to: string | null }>(
    'SELECT * FROM commission_rules WHERE active = 1',
  ).filter((r) => r.therapist_id === null || r.therapist_id === therapistId).map((r) => ({
    id: r.id, therapistId: r.therapist_id, fixedFeeIdr: r.fixed_fee_idr, percentBps: r.percent_bps,
    effectiveFrom: r.effective_from, effectiveTo: r.effective_to,
  }));
}

function priceFor(serviceId: string, addOnIds: string[], therapistId: string | null, at: string) {
  const service = one<{ base_price_idr: number; duration_minutes: number }>('SELECT * FROM services WHERE id = ? AND active = 1', [serviceId]);
  if (!service) throw badRequest('SERVICE_UNAVAILABLE', 'Service not found or inactive');
  const addOns = addOnIds.map((id) => {
    const row = one<{ price_idr: number }>('SELECT price_idr FROM service_addons WHERE id = ? AND active = 1', [id]);
    if (!row) throw badRequest('ADDON_NOT_FOUND', `Add-on ${id} not available`);
    return row.price_idr;
  });
  return { service, result: quote({ basePriceIdr: service.base_price_idr, addOnPricesIdr: addOns, therapistId: therapistId ?? '', at, rules: activeRules(therapistId) }) };
}

function assertNoOverlap(therapistId: string, start: number, end: number, excludeId?: string) {
  const overlapping = one<{ id: string }>(
    `SELECT id FROM bookings WHERE therapist_id = ? AND status NOT IN ('CANCELLED','NO_SHOW','REFUNDED')
     AND scheduled_start < ? AND scheduled_end > ? AND id != ? LIMIT 1`, [therapistId, end, start, excludeId ?? ''],
  );
  if (overlapping) throw conflict('SLOT_TAKEN', 'This therapist is already booked for that time');
}

function applyEvent(booking: BookingRow, event: BookingEvent): BookingRow {
  let next;
  try {
    next = transition({ status: booking.status, version: booking.version }, event);
  } catch (error) {
    if (error instanceof IllegalTransitionError) throw conflict('ILLEGAL_TRANSITION', `Cannot ${event} a ${booking.status} booking`);
    if (error instanceof StaleVersionError) throw conflict('VERSION_CONFLICT', 'Booking was modified by another request');
    throw error;
  }
  const updated = new Date().toISOString();
  const result = run('UPDATE bookings SET status = ?, version = ?, updated_at = ? WHERE id = ? AND version = ?', [next.status, next.version, updated, booking.id, booking.version]);
  if (result.changes === 0) throw conflict('VERSION_CONFLICT', 'Booking was modified by another request');
  return { ...booking, status: next.status, version: next.version, updated_at: updated };
}

function postLedger(occurredAt: string, description: string, debit: string, credit: string, amount: number, referenceType: string, referenceId: string) {
  insert('ledger_entries', {
    id: newId('led'), occurred_at: occurredAt, description, debit_account: debit,
    credit_account: credit, amount_idr: amount, reference_type: referenceType,
    reference_id: referenceId, created_at: occurredAt,
  });
}

function accrueEarnings(booking: BookingRow) {
  if (!booking.therapist_id) throw conflict('NO_THERAPIST', 'Assign a therapist before completing');
  const snapshot = JSON.parse(booking.commission_snapshot) as { commissionTotalIdr: number; therapistNetIdr: number; fixedFeeIdr: number; percentAmountIdr: number };
  const price = JSON.parse(booking.price_snapshot) as { totalIdr: number };
  if (one('SELECT id FROM therapist_earnings WHERE booking_id = ?', [booking.id])) return;
  insert('therapist_earnings', {
    id: newId('earn'), therapist_id: booking.therapist_id, booking_id: booking.id,
    gross_idr: price.totalIdr, fixed_fee_idr: snapshot.fixedFeeIdr,
    percent_amount_idr: snapshot.percentAmountIdr, commission_idr: snapshot.commissionTotalIdr,
    net_payable_idr: snapshot.therapistNetIdr, status: 'ACCRUED', payout_batch_id: null,
    created_at: new Date().toISOString(),
  });
  run('UPDATE therapists SET completed_bookings = completed_bookings + 1 WHERE id = ?', [booking.therapist_id]);
}

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingController {
  @Post('quote')
  quote(@Body() body: unknown) {
    const input = parse(quoteSchema, body);
    const { result, service } = priceFor(input.serviceId, input.addOnIds, input.therapistId, input.scheduledStart);
    return { ...result, durationMinutes: service.duration_minutes, scheduledEnd: new Date(Date.parse(input.scheduledStart) + service.duration_minutes * 60_000).toISOString() };
  }

  @Post()
  create(@Body() body: unknown, @Req() request: { user: JwtPayload }) {
    const input = parse(createSchema, body);
    const cached = one<{ response: string }>('SELECT response FROM idempotency_keys WHERE key = ?', [input.idempotencyKey]);
    if (cached) return JSON.parse(cached.response);
    const { result, service } = priceFor(input.serviceId, input.addOnIds, input.therapistId, input.scheduledStart);
    const start = Date.parse(input.scheduledStart);
    const end = start + service.duration_minutes * 60_000;
    if (input.therapistId) assertNoOverlap(input.therapistId, start, end);

    const response = transaction(() => {
      const id = newId('bk');
      const code = `EM-${new Date(start).toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const at = new Date().toISOString();
      insert('bookings', {
        id, code, customer_id: request.user.sub, therapist_id: input.therapistId, service_id: input.serviceId,
        add_on_ids: JSON.stringify(input.addOnIds), scheduled_start: start, scheduled_end: end,
        service_area: JSON.stringify({ address: input.address, city: input.city, latitude: input.latitude, longitude: input.longitude }),
        status: 'PENDING_PAYMENT', price_snapshot: JSON.stringify(result), commission_snapshot: JSON.stringify(result),
        customer_note: input.note ?? null, version: 1, created_at: at, updated_at: at, cancelled_at: null, cancellation_reason: null,
      });
      const paymentId = newId('pay');
      const orderId = `ORD-${code}`;
      insert('payments', {
        id: paymentId, booking_id: id, provider_order_id: orderId, amount_idr: result.totalIdr,
        status: 'PENDING', method: null, paid_at: null, expired_at: new Date(Date.now() + 15 * 60_000).toISOString(),
        callback_payload: null, created_at: at,
      });
      return { bookingId: id, code, status: 'PENDING_PAYMENT', price: result, payment: { id: paymentId, providerOrderId: orderId, amountIdr: result.totalIdr, snapToken: `${configSandboxPrefix()}-${orderId}` } };
    });
    insert('idempotency_keys', { key: input.idempotencyKey, response: JSON.stringify(response), created_at: Date.now() });
    return response;
  }

  @Get()
  list(@Req() request: { user: JwtPayload }) {
    const isAdmin = request.user.roles.includes('ADMIN') || request.user.roles.includes('OPERATOR');
    return isAdmin
      ? all('SELECT * FROM bookings ORDER BY scheduled_start DESC')
      : all('SELECT * FROM bookings WHERE customer_id = ? ORDER BY scheduled_start DESC', [request.user.sub]);
  }

  @Get(':code')
  detail(@Param('code') code: string, @Req() request: { user: JwtPayload }) {
    const row = one<BookingRow>('SELECT * FROM bookings WHERE code = ?', [code]);
    if (!row) throw notFound('BOOKING_NOT_FOUND');
    const isStaff = request.user.roles.some((r) => ['ADMIN', 'OPERATOR', 'THERAPIST'].includes(r));
    if (!isStaff && row.customer_id !== request.user.sub) throw unauthorized('NOT_OWNER', 'Not your booking');
    const payment = one('SELECT * FROM payments WHERE booking_id = ?', [row.id]);
    return { ...row, payment };
  }

  @Post(':code/cancel')
  cancel(@Param('code') code: string, @Req() request: { user: JwtPayload }) {
    const row = one<BookingRow>('SELECT * FROM bookings WHERE code = ?', [code]);
    if (!row) throw notFound('BOOKING_NOT_FOUND');
    if (!request.user.roles.includes('ADMIN') && row.customer_id !== request.user.sub) throw unauthorized('NOT_OWNER');
    const updated = applyEvent(row, 'CANCEL');
    run('UPDATE bookings SET cancelled_at = ?, cancellation_reason = ? WHERE id = ?', [new Date().toISOString(), 'Cancelled by customer', row.id]);
    return { id: updated.id, status: updated.status };
  }

  @Post(':code/review')
  review(@Param('code') code: string, @Body() body: unknown, @Req() request: { user: JwtPayload }) {
    const input = parse(z.object({ rating: z.number().int().min(1).max(5), comment: z.string().optional() }).strict(), body);
    const row = one<BookingRow>('SELECT * FROM bookings WHERE code = ?', [code]);
    if (!row || row.customer_id !== request.user.sub) throw unauthorized('NOT_OWNER');
    if (row.status !== 'COMPLETED') throw conflict('BOOKING_NOT_COMPLETED', 'Only completed sessions can be reviewed');
    if (one('SELECT id FROM reviews WHERE booking_id = ?', [row.id])) throw conflict('ALREADY_REVIEWED', 'You already reviewed this session');
    const id = newId('rev');
    insert('reviews', { id, booking_id: row.id, customer_id: row.customer_id, therapist_id: row.therapist_id, rating: input.rating, comment: input.comment ?? null, created_at: new Date().toISOString() });
    const avg = one<{ avg: number }>('SELECT AVG(rating) AS avg FROM reviews WHERE therapist_id = ?', [row.therapist_id]);
    run('UPDATE therapists SET average_rating = ? WHERE id = ?', [Number(Number(avg?.avg ?? 0).toFixed(1)), row.therapist_id]);
    return one('SELECT * FROM reviews WHERE id = ?', [id]);
  }
}

function configSandboxPrefix(): string {
  return process.env.MIDTRANS_SANDBOX === 'false' ? 'snap' : 'snap-sandbox';
}

@Controller('admin/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'OPERATOR')
export class AdminBookingController {
  @Get()
  list(@Query('status') status?: string) {
    return status
      ? all('SELECT * FROM bookings WHERE status = ? ORDER BY scheduled_start DESC', [status])
      : all('SELECT * FROM bookings ORDER BY scheduled_start DESC');
  }

  @Post(':id/assign')
  assign(@Param('id') id: string, @Body() body: unknown) {
    const { therapistId } = parse(z.object({ therapistId: z.string() }).strict(), body);
    const row = one<BookingRow>('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!row) throw notFound('BOOKING_NOT_FOUND');
    if (!one('SELECT id FROM therapists WHERE id = ? AND status = ?', [therapistId, 'ACTIVE'])) throw badRequest('THERAPIST_UNAVAILABLE', 'Therapist not active');
    assertNoOverlap(therapistId, row.scheduled_start, row.scheduled_end, row.id);
    const updated = applyEvent(row, 'ASSIGN');
    run('UPDATE bookings SET therapist_id = ? WHERE id = ?', [therapistId, id]);
    return { id, status: updated.status, therapistId };
  }

  @Post(':id/start')
  start(@Param('id') id: string) { return this.event(id, 'START'); }

  @Post(':id/complete')
  complete(@Param('id') id: string) { return this.event(id, 'COMPLETE'); }

  @Post(':id/no-show')
  noShow(@Param('id') id: string) { return this.event(id, 'NO_SHOW'); }

  private event(id: string, event: BookingEvent) {
    const row = one<BookingRow>('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!row) throw notFound('BOOKING_NOT_FOUND');
    const updated = applyEvent(row, event);
    if (event === 'COMPLETE') {
      const snapshot = JSON.parse(row.commission_snapshot) as { totalIdr: number; commissionTotalIdr: number; therapistNetIdr: number };
      transaction(() => {
        postLedger(new Date().toISOString(), 'Commission recognised', 'CUSTOMER_RECEIVABLE', 'PLATFORM_COMMISSION', snapshot.commissionTotalIdr, 'BOOKING', id);
        postLedger(new Date().toISOString(), 'Therapist net accrued', 'CUSTOMER_RECEIVABLE', 'THERAPIST_PAYABLE', snapshot.therapistNetIdr, 'BOOKING', id);
        accrueEarnings(updated);
      });
    }
    return { id, status: updated.status, version: updated.version };
  }
}

@Module({ controllers: [BookingController, AdminBookingController], providers: [JwtAuthGuard, RolesGuard] })
export class BookingModule {}
