/** Typed placeholder data for the UI shell. Replace with API calls in later phases. */

export interface Service {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly audience: 'MEN' | 'WOMEN' | 'ANY';
  readonly durationMinutes: number;
  readonly priceIdr: number;
  readonly description: string;
  readonly badge?: string;
}

export interface Therapist {
  readonly id: string;
  readonly name: string;
  readonly gender: 'M' | 'F';
  readonly specialty: readonly string[];
  readonly rating: number;
  readonly reviews: number;
  readonly experienceYears: number;
  readonly priceIdr: number;
  readonly bio: string;
  readonly availableToday: boolean;
  readonly nextSlot: string;
  readonly badge?: string;
}

export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface BookingRow {
  readonly id: string;
  readonly code: string;
  readonly customer: string;
  readonly service: string;
  readonly therapist: string;
  readonly scheduledAt: string;
  readonly status: BookingStatus;
  readonly amountIdr: number;
}

export type PayoutStatus = 'DRAFT' | 'APPROVED' | 'PAID';

export interface PayoutRow {
  readonly id: string;
  readonly batch: string;
  readonly therapist: string;
  readonly period: string;
  readonly amountIdr: number;
  readonly status: PayoutStatus;
  readonly method: string;
}

export interface ExpenseRow {
  readonly id: string;
  readonly category: string;
  readonly description: string;
  readonly incurredAt: string;
  readonly amountIdr: number;
  readonly status: 'PENDING' | 'APPROVED';
}

export interface PerformanceRow {
  readonly id: string;
  readonly therapist: string;
  readonly bookings: number;
  readonly revenueIdr: number;
  readonly commissionIdr: number;
  readonly rating: number;
  readonly completionRate: number;
}

export const services: readonly Service[] = [
  { id: 's1', name: 'Signature Aromatherapy', slug: 'signature-aromatherapy', audience: 'ANY', durationMinutes: 90, priceIdr: 285000, description: 'Slow, flowing strokes with warm botanical oils to reset the nervous system.', badge: 'Bestseller' },
  { id: 's2', name: 'Deep Tissue Recovery', slug: 'deep-tissue-recovery', audience: 'ANY', durationMinutes: 60, priceIdr: 245000, description: 'Targeted pressure for chronic tension, postures and athletic recovery.' },
  { id: 's3', name: 'Gentle Flow for Women', slug: 'gentle-flow-women', audience: 'WOMEN', durationMinutes: 75, priceIdr: 265000, description: 'A soft, restorative rhythm designed for rest and emotional balance.', badge: 'Popular' },
  { id: 's4', name: 'Executive Reset', slug: 'executive-reset', audience: 'MEN', durationMinutes: 60, priceIdr: 255000, description: 'A focused head, neck and shoulder session for busy schedules.' },
  { id: 's5', name: 'Hot Stone Ritual', slug: 'hot-stone-ritual', audience: 'ANY', durationMinutes: 120, priceIdr: 395000, description: 'Warm basalt stones paired with long strokes for deep release.' },
  { id: 's6', name: 'Prenatal Comfort', slug: 'prenatal-comfort', audience: 'WOMEN', durationMinutes: 60, priceIdr: 275000, description: 'Safe, gentle positioning and touch for expectant mothers.' },
];

export const therapists: readonly Therapist[] = [
  { id: 't1', name: 'Ayu Larasati', gender: 'F', specialty: ['Aromatherapy', 'Prenatal', 'Hot Stone'], rating: 4.9, reviews: 128, experienceYears: 7, priceIdr: 285000, bio: 'A calm, intuitive therapist known for restorative aromatherapy and careful prenatal care.', availableToday: true, nextSlot: '2026-06-14T02:00:00Z', badge: 'Top Rated' },
  { id: 't2', name: 'Rizky Pratama', gender: 'M', specialty: ['Deep Tissue', 'Sports Recovery', 'Executive'], rating: 4.8, reviews: 96, experienceYears: 9, priceIdr: 245000, bio: 'Specialises in deep pressure work and post-training recovery for active clients.', availableToday: true, nextSlot: '2026-06-14T05:00:00Z', badge: 'Expert' },
  { id: 't3', name: 'Nadia Putri', gender: 'F', specialty: ['Gentle Flow', 'Aromatherapy'], rating: 4.9, reviews: 74, experienceYears: 5, priceIdr: 265000, bio: 'Gentle, attentive touch with a focus on rest and emotional wellbeing.', availableToday: false, nextSlot: '2026-06-15T03:00:00Z' },
  { id: 't4', name: 'Bagas Wicaksono', gender: 'M', specialty: ['Deep Tissue', 'Hot Stone', 'Executive'], rating: 4.7, reviews: 61, experienceYears: 6, priceIdr: 255000, bio: 'Structured, precise pressure work with a grounding, quiet presence.', availableToday: true, nextSlot: '2026-06-14T06:00:00Z' },
  { id: 't5', name: 'Sekar Ayu', gender: 'F', specialty: ['Prenatal', 'Gentle Flow', 'Hot Stone'], rating: 5.0, reviews: 43, experienceYears: 8, priceIdr: 295000, bio: 'Prenatal specialist with a warm, reassuring approach and meticulous technique.', availableToday: true, nextSlot: '2026-06-14T07:00:00Z', badge: 'Top Rated' },
  { id: 't6', name: 'Dimas Setiawan', gender: 'M', specialty: ['Sports Recovery', 'Aromatherapy'], rating: 4.6, reviews: 52, experienceYears: 4, priceIdr: 235000, bio: 'Restorative sessions blending lighter pressure with aromatic oils.', availableToday: false, nextSlot: '2026-06-16T04:00:00Z' },
];

export const bookings: readonly BookingRow[] = [
  { id: 'b1', code: 'EM-260614-A1B2', customer: 'Kirana Dewi', service: 'Signature Aromatherapy', therapist: 'Ayu Larasati', scheduledAt: '2026-06-14T09:00:00Z', status: 'IN_PROGRESS', amountIdr: 285000 },
  { id: 'b2', code: 'EM-260614-C3D4', customer: 'Andi Saputra', service: 'Deep Tissue Recovery', therapist: 'Rizky Pratama', scheduledAt: '2026-06-14T10:30:00Z', status: 'CONFIRMED', amountIdr: 245000 },
  { id: 'b3', code: 'EM-260614-E5F6', customer: 'Maya Sari', service: 'Gentle Flow for Women', therapist: 'Nadia Putri', scheduledAt: '2026-06-14T12:00:00Z', status: 'ASSIGNED', amountIdr: 265000 },
  { id: 'b4', code: 'EM-260613-G7H8', customer: 'Rangga Putra', service: 'Executive Reset', therapist: 'Bagas Wicaksono', scheduledAt: '2026-06-13T04:00:00Z', status: 'COMPLETED', amountIdr: 255000 },
  { id: 'b5', code: 'EM-260613-I9J0', customer: 'Lina Kartika', service: 'Hot Stone Ritual', therapist: 'Sekar Ayu', scheduledAt: '2026-06-13T06:00:00Z', status: 'COMPLETED', amountIdr: 395000 },
  { id: 'b6', code: 'EM-260612-K1L2', customer: 'Fajar Ramadhan', service: 'Signature Aromatherapy', therapist: 'Dimas Setiawan', scheduledAt: '2026-06-12T03:00:00Z', status: 'CANCELLED', amountIdr: 285000 },
];

export const payouts: readonly PayoutRow[] = [
  { id: 'p1', batch: 'PAY-2026-W23', therapist: 'Ayu Larasati', period: '8–14 Jun 2026', amountIdr: 1284000, status: 'APPROVED', method: 'BCA · ****8821' },
  { id: 'p2', batch: 'PAY-2026-W23', therapist: 'Rizky Pratama', period: '8–14 Jun 2026', amountIdr: 1102500, status: 'APPROVED', method: 'Mandiri · ****3410' },
  { id: 'p3', batch: 'PAY-2026-W23', therapist: 'Nadia Putri', period: '8–14 Jun 2026', amountIdr: 954000, status: 'PAID', method: 'BRI · ****7712' },
  { id: 'p4', batch: 'PAY-2026-W22', therapist: 'Bagas Wicaksono', period: '1–7 Jun 2026', amountIdr: 1485000, status: 'PAID', method: 'BNI · ****2290' },
  { id: 'p5', batch: 'PAY-2026-W22', therapist: 'Sekar Ayu', period: '1–7 Jun 2026', amountIdr: 1320000, status: 'PAID', method: 'BCA · ****5567' },
];

export const expenses: readonly ExpenseRow[] = [
  { id: 'e1', category: 'Marketing', description: 'Social campaign — June', incurredAt: '2026-06-12T00:00:00Z', amountIdr: 1250000, status: 'APPROVED' },
  { id: 'e2', category: 'Transport', description: 'Therapist travel reimbursement', incurredAt: '2026-06-11T00:00:00Z', amountIdr: 340000, status: 'APPROVED' },
  { id: 'e3', category: 'Supplies', description: 'Oils and linens restock', incurredAt: '2026-06-10T00:00:00Z', amountIdr: 875000, status: 'PENDING' },
];

export const performance: readonly PerformanceRow[] = [
  { id: 't1', therapist: 'Ayu Larasati', bookings: 42, revenueIdr: 11970000, commissionIdr: 3591000, rating: 4.9, completionRate: 98 },
  { id: 't2', therapist: 'Rizky Pratama', bookings: 38, revenueIdr: 9310000, commissionIdr: 2793000, rating: 4.8, completionRate: 97 },
  { id: 't5', therapist: 'Sekar Ayu', bookings: 31, revenueIdr: 9145000, commissionIdr: 2743500, rating: 5.0, completionRate: 100 },
  { id: 't3', therapist: 'Nadia Putri', bookings: 29, revenueIdr: 7685000, commissionIdr: 2305500, rating: 4.9, completionRate: 96 },
  { id: 't4', therapist: 'Bagas Wicaksono', bookings: 24, revenueIdr: 6120000, commissionIdr: 1836000, rating: 4.7, completionRate: 95 },
];

export const dashboardStats = {
  bookingsToday: 12,
  bookingsDelta: '+8.3%',
  revenueIdr: 48750000,
  revenueDelta: '+12.6%',
  commissionIdr: 14625000,
  commissionDelta: '+12.6%',
  expensesIdr: 2465000,
  expensesDelta: '-3.1%',
  activeTherapists: 18,
} as const;
