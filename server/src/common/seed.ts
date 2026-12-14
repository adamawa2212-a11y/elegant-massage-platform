import { insert, one, run, transaction } from './db';
import { hashPassword } from './auth';
import { quote } from '../core/algorithms/commission';

const now = new Date().toISOString();

function seedUser(id: string, fields: Record<string, unknown>) {
  if (one('SELECT id FROM users WHERE id = ?', [id])) return;
  insert('users', { id, status: 'ACTIVE', created_at: now, last_login_at: null, ...fields });
}

export function seed(): void {
  transaction(() => {
    seedUser('user-admin', {
      phone: null, email: 'admin@elegant.local', name: 'Admin User',
      password_hash: hashPassword('admin123'), roles: JSON.stringify(['ADMIN']),
    });
    seedUser('user-customer', {
      phone: '081234567890', email: 'kirana@example.com', name: 'Kirana Dewi',
      password_hash: null, roles: JSON.stringify(['CUSTOMER']),
    });

    const therapistSeed = [
      { id: 't1', name: 'Ayu Larasati', gender: 'F', bank: 'BCA', account: '8821', years: 7, rating: 4.9, completed: 42 },
      { id: 't2', name: 'Rizky Pratama', gender: 'M', bank: 'Mandiri', account: '3410', years: 9, rating: 4.8, completed: 38 },
      { id: 't3', name: 'Nadia Putri', gender: 'F', bank: 'BRI', account: '7712', years: 5, rating: 4.9, completed: 29 },
      { id: 't4', name: 'Bagas Wicaksono', gender: 'M', bank: 'BNI', account: '2290', years: 6, rating: 4.7, completed: 24 },
    ];
    for (const t of therapistSeed) {
      seedUser(`user-${t.id}`, {
        phone: null, email: `${t.id}@elegant.local`, name: t.name,
        password_hash: hashPassword('therapist123'), roles: JSON.stringify(['THERAPIST']),
      });
      if (!one('SELECT id FROM therapists WHERE id = ?', [t.id])) {
        insert('therapists', {
          id: t.id, user_id: `user-${t.id}`, display_name: t.name, gender: t.gender,
          bio: `${t.name} is a vetted partner therapist specialising in restorative home massage.`,
          photo_urls: '[]',
          skill_tags: JSON.stringify(['Aromatherapy', 'Deep Tissue']),
          service_ids: JSON.stringify(['s1', 's2', 's3']),
          years_experience: t.years, status: 'ACTIVE', average_rating: t.rating,
          completed_bookings: t.completed, bank_name: t.bank,
          bank_account_number: `**** **** ${t.account}`, bank_account_holder: t.name.toUpperCase(),
          custom_commission_rule_id: null, joined_at: now,
        });
      }
      for (let day = 1; day <= 5; day++) {
        const id = `sched-${t.id}-${day}`;
        if (!one('SELECT id FROM schedule_rules WHERE id = ?', [id])) {
          insert('schedule_rules', {
            id, therapist_id: t.id, day_of_week: day, start_time: '09:00', end_time: '18:00',
            slot_minutes: 60, buffer_minutes: 30, effective_from: '2026-01-01', effective_to: null,
          });
        }
      }
    }

    const services = [
      ['s1', 'Signature Aromatherapy', 'signature-aromatherapy', 'ANY', 90, 285000, 'Slow, flowing strokes with warm botanical oils.', 'Bestseller'],
      ['s2', 'Deep Tissue Recovery', 'deep-tissue-recovery', 'ANY', 60, 245000, 'Targeted pressure for chronic tension and recovery.', null],
      ['s3', 'Gentle Flow for Women', 'gentle-flow-women', 'WOMEN', 75, 265000, 'A soft, restorative rhythm for rest and balance.', 'Popular'],
      ['s4', 'Executive Reset', 'executive-reset', 'MEN', 60, 255000, 'A focused head, neck and shoulder session.', null],
      ['s5', 'Hot Stone Ritual', 'hot-stone-ritual', 'ANY', 120, 395000, 'Warm basalt stones with long strokes.', null],
      ['s6', 'Prenatal Comfort', 'prenatal-comfort', 'WOMEN', 60, 275000, 'Safe, gentle touch for expectant mothers.', null],
    ] as const;
    for (const [id, name, slug, audience, duration, price, description, badge] of services) {
      if (!one('SELECT id FROM services WHERE id = ?', [id])) {
        insert('services', { id, name, slug, audience, duration_minutes: duration, base_price_idr: price, active: 1, sort_order: 0, description, badge });
      }
    }
    for (const [id, name, price] of [['a1', 'Hot oil upgrade', 25000], ['a2', 'Extended foot work', 35000]] as const) {
      if (!one('SELECT id FROM service_addons WHERE id = ?', [id])) insert('service_addons', { id, name, price_idr: price, active: 1 });
    }
    if (!one("SELECT id FROM commission_rules WHERE id = 'cr-global'")) {
      insert('commission_rules', {
        id: 'cr-global', name: 'Global standard', fixed_fee_idr: 15000, percent_bps: 1500,
        effective_from: '2026-01-01T00:00:00Z', effective_to: null, therapist_id: null,
        active: 1, created_by: 'user-admin', created_at: now,
      });
    }

    // Sample completed history so the dashboard and reports have real data.
    const samples = [
      ['bk-seed-1', 'EM-260613-A1B2', 's1', 't1', '2026-06-13T02:00:00Z'],
      ['bk-seed-2', 'EM-260613-C3D4', 's2', 't2', '2026-06-13T05:00:00Z'],
      ['bk-seed-3', 'EM-260612-E5F6', 's3', 't3', '2026-06-12T03:00:00Z'],
      ['bk-seed-4', 'EM-260611-G7H8', 's5', 't1', '2026-06-11T06:00:00Z'],
      ['bk-seed-5', 'EM-260610-I9J0', 's4', 't4', '2026-06-10T04:00:00Z'],
    ] as const;
    for (const [id, code, serviceId, therapistId, start] of samples) {
      if (one('SELECT id FROM bookings WHERE id = ?', [id])) continue;
      const service = one<{ base_price_idr: number }>('SELECT base_price_idr FROM services WHERE id = ?', [serviceId])!;
      const at = new Date(start).toISOString();
      const q = quote({
        basePriceIdr: service.base_price_idr, addOnPricesIdr: [], therapistId, at,
        rules: [{ id: 'cr-global', therapistId: null, fixedFeeIdr: 15000, percentBps: 1500, effectiveFrom: '2026-01-01T00:00:00Z', effectiveTo: null }],
      });
      const scheduledStart = Date.parse(start);
      const duration = one<{ duration_minutes: number }>('SELECT duration_minutes FROM services WHERE id = ?', [serviceId])!.duration_minutes;
      insert('bookings', {
        id, code, customer_id: 'user-customer', therapist_id: therapistId, service_id: serviceId,
        add_on_ids: '[]', scheduled_start: scheduledStart, scheduled_end: scheduledStart + duration * 60_000,
        service_area: JSON.stringify({ address: 'Jl. Melati 12', city: 'Jakarta', latitude: -6.2, longitude: 106.8 }),
        status: 'COMPLETED', price_snapshot: JSON.stringify(q), commission_snapshot: JSON.stringify(q),
        customer_note: null, version: 6, created_at: at, updated_at: at, cancelled_at: null, cancellation_reason: null,
      });
      const paymentId = `pay-${id}`;
      insert('payments', {
        id: paymentId, booking_id: id, provider_order_id: `ORD-${code}`, amount_idr: q.totalIdr,
        status: 'PAID', method: 'qris', paid_at: at, expired_at: null, callback_payload: null, created_at: at,
      });
      const ledgerId = `led-${id}`;
      insert('ledger_entries', {
        id: ledgerId, occurred_at: at, description: 'Payment captured',
        debit_account: 'BANK_CASH', credit_account: 'CUSTOMER_RECEIVABLE', amount_idr: q.totalIdr,
        reference_type: 'PAYMENT', reference_id: paymentId, created_at: at,
      });
      insert('ledger_entries', {
        id: `${ledgerId}-c`, occurred_at: at, description: 'Commission recognised',
        debit_account: 'CUSTOMER_RECEIVABLE', credit_account: 'PLATFORM_COMMISSION', amount_idr: q.commissionTotalIdr,
        reference_type: 'BOOKING', reference_id: id, created_at: at,
      });
      insert('ledger_entries', {
        id: `${ledgerId}-n`, occurred_at: at, description: 'Therapist net accrued',
        debit_account: 'CUSTOMER_RECEIVABLE', credit_account: 'THERAPIST_PAYABLE', amount_idr: q.therapistNetIdr,
        reference_type: 'BOOKING', reference_id: id, created_at: at,
      });
      insert('therapist_earnings', {
        id: `earn-${id}`, therapist_id: therapistId, booking_id: id,
        gross_idr: q.totalIdr, fixed_fee_idr: q.fixedFeeIdr, percent_amount_idr: q.percentAmountIdr,
        commission_idr: q.commissionTotalIdr, net_payable_idr: q.therapistNetIdr,
        status: 'PAYABLE', payout_batch_id: null, created_at: at,
      });
    }

    if (!one("SELECT id FROM expenses WHERE id = 'exp-seed-1'")) {
      insert('expenses', {
        id: 'exp-seed-1', category: 'Marketing', amount_idr: 1_250_000,
        description: 'Social campaign', incurred_at: '2026-06-12T00:00:00Z', receipt_url: null,
        status: 'APPROVED', created_by: 'user-admin',
      });
    }
    run('DELETE FROM idempotency_keys WHERE created_at < ?', [Date.now() - 86_400_000]);
  });
}
