import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
export const db = new DatabaseSync(config.dbPath);

db.exec(`
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, phone TEXT UNIQUE, email TEXT UNIQUE,
  password_hash TEXT, roles TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'ACTIVE',
  name TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, last_login_at TEXT
);
CREATE TABLE IF NOT EXISTS otp_challenges (
  id TEXT PRIMARY KEY, phone TEXT NOT NULL, code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
  consumed_at INTEGER, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_challenges(phone, created_at DESC);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  audience TEXT NOT NULL, duration_minutes INTEGER NOT NULL, base_price_idr INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT '', badge TEXT
);
CREATE TABLE IF NOT EXISTS service_addons (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, price_idr INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS therapists (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id),
  display_name TEXT NOT NULL, gender TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '',
  photo_urls TEXT NOT NULL DEFAULT '[]', skill_tags TEXT NOT NULL DEFAULT '[]',
  service_ids TEXT NOT NULL DEFAULT '[]', years_experience INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE', average_rating REAL NOT NULL DEFAULT 0,
  completed_bookings INTEGER NOT NULL DEFAULT 0,
  bank_name TEXT NOT NULL DEFAULT '', bank_account_number TEXT NOT NULL DEFAULT '',
  bank_account_holder TEXT NOT NULL DEFAULT '', custom_commission_rule_id TEXT,
  joined_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedule_rules (
  id TEXT PRIMARY KEY, therapist_id TEXT NOT NULL REFERENCES therapists(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL,
  slot_minutes INTEGER NOT NULL, buffer_minutes INTEGER NOT NULL DEFAULT 0,
  effective_from TEXT NOT NULL, effective_to TEXT
);
CREATE TABLE IF NOT EXISTS time_off (
  id TEXT PRIMARY KEY, therapist_id TEXT NOT NULL REFERENCES therapists(id) ON DELETE CASCADE,
  starts_at TEXT NOT NULL, ends_at TEXT NOT NULL, reason TEXT
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL REFERENCES users(id), therapist_id TEXT REFERENCES therapists(id),
  service_id TEXT NOT NULL REFERENCES services(id), add_on_ids TEXT NOT NULL DEFAULT '[]',
  scheduled_start INTEGER NOT NULL, scheduled_end INTEGER NOT NULL,
  service_area TEXT NOT NULL, status TEXT NOT NULL,
  price_snapshot TEXT NOT NULL, commission_snapshot TEXT NOT NULL,
  customer_note TEXT, version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  cancelled_at TEXT, cancellation_reason TEXT
);
CREATE INDEX IF NOT EXISTS idx_booking_therapist_time ON bookings(therapist_id, scheduled_start, scheduled_end);
CREATE INDEX IF NOT EXISTS idx_booking_customer ON bookings(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, booking_id TEXT NOT NULL REFERENCES bookings(id),
  provider_order_id TEXT NOT NULL UNIQUE, amount_idr INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', method TEXT, paid_at TEXT, expired_at TEXT,
  callback_payload TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_payment_booking ON payments(booking_id);
CREATE TABLE IF NOT EXISTS refunds (
  id TEXT PRIMARY KEY, payment_id TEXT NOT NULL REFERENCES payments(id),
  amount_idr INTEGER NOT NULL, reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING',
  provider_refund_id TEXT, created_by TEXT NOT NULL, created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS commission_rules (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, fixed_fee_idr INTEGER NOT NULL DEFAULT 0,
  percent_bps INTEGER NOT NULL, effective_from TEXT NOT NULL, effective_to TEXT,
  therapist_id TEXT, active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY, occurred_at TEXT NOT NULL, description TEXT NOT NULL,
  debit_account TEXT NOT NULL, credit_account TEXT NOT NULL, amount_idr INTEGER NOT NULL,
  reference_type TEXT NOT NULL, reference_id TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_ref ON ledger_entries(reference_type, reference_id);

CREATE TABLE IF NOT EXISTS therapist_earnings (
  id TEXT PRIMARY KEY, therapist_id TEXT NOT NULL REFERENCES therapists(id),
  booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
  gross_idr INTEGER NOT NULL, fixed_fee_idr INTEGER NOT NULL, percent_amount_idr INTEGER NOT NULL,
  commission_idr INTEGER NOT NULL, net_payable_idr INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACCRUED', payout_batch_id TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_earning_therapist ON therapist_earnings(therapist_id, status);

CREATE TABLE IF NOT EXISTS payout_batches (
  id TEXT PRIMARY KEY, batch_number TEXT NOT NULL UNIQUE,
  period_start TEXT NOT NULL, period_end TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', total_amount_idr INTEGER NOT NULL DEFAULT 0,
  entry_count INTEGER NOT NULL DEFAULT 0, created_by TEXT NOT NULL,
  approved_by TEXT, approved_at TEXT, paid_at TEXT, external_ref TEXT, evidence_url TEXT, notes TEXT,
  UNIQUE(period_start, period_end)
);
CREATE TABLE IF NOT EXISTS payout_batch_items (
  batch_id TEXT NOT NULL REFERENCES payout_batches(id) ON DELETE CASCADE,
  earning_id TEXT NOT NULL UNIQUE REFERENCES therapist_earnings(id),
  therapist_id TEXT NOT NULL, amount_idr INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING',
  PRIMARY KEY(batch_id, earning_id)
);
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY, category TEXT NOT NULL, amount_idr INTEGER NOT NULL,
  description TEXT NOT NULL, incurred_at TEXT NOT NULL, receipt_url TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING', created_by TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS report_jobs (
  id TEXT PRIMARY KEY, type TEXT NOT NULL, from_at TEXT NOT NULL, to_at TEXT NOT NULL,
  parameters TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'QUEUED',
  file_url TEXT, expires_at TEXT, requested_by TEXT NOT NULL, error TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY, booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
  customer_id TEXT NOT NULL, therapist_id TEXT NOT NULL,
  rating INTEGER NOT NULL, comment TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY, actor_id TEXT NOT NULL, actor_role TEXT NOT NULL, action TEXT NOT NULL,
  entity TEXT NOT NULL, entity_id TEXT NOT NULL, before TEXT, after TEXT,
  ip TEXT, user_agent TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity, entity_id, created_at DESC);
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY, response TEXT NOT NULL, created_at TEXT NOT NULL
);
`);

export function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | undefined {
  return db.prepare(sql).get(...(params as never[])) as T | undefined;
}
export function all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  return db.prepare(sql).all(...(params as never[])) as T[];
}
export function run(sql: string, params: unknown[] = []): { changes: number } {
  const result = db.prepare(sql).run(...(params as never[]));
  return { changes: Number(result.changes) };
}
export function transaction<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const value = fn();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function insert(table: string, row: Record<string, unknown>): void {
  const keys = Object.keys(row);
  const placeholders = keys.map(() => '?').join(',');
  run(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`, keys.map((k) => row[k] as never));
}
