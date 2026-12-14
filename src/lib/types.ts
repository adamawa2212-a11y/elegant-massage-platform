export interface ApiService {
  id: string; name: string; slug: string; audience: 'MEN' | 'WOMEN' | 'ANY';
  duration_minutes: number; base_price_idr: number; description: string; badge?: string | null;
}
export interface ApiTherapist {
  id: string; display_name: string; gender: 'M' | 'F'; bio: string;
  photoUrls: string[]; specialties: string[]; serviceIds: string[];
  years_experience: number; average_rating: number; completed_bookings: number; status: string;
}
export interface ApiSlot { start: string; end: string }
export interface ApiReview { id: string; rating: number; comment: string | null; created_at: string }
export interface PriceSnapshot {
  totalIdr: number; baseIdr: number; addOnsIdr: number;
  commissionTotalIdr: number; therapistNetIdr: number; percentBps: number; fixedFeeIdr: number;
}
export interface ApiBooking {
  id: string; code: string; customer_id: string; therapist_id: string | null; service_id: string;
  status: string; scheduled_start: number; scheduled_end: number;
  price_snapshot: string | PriceSnapshot; commission_snapshot: string | PriceSnapshot;
  customer_note: string | null; payment?: ApiPayment;
}
export interface ApiPayment {
  id: string; booking_id: string; provider_order_id: string; amount_idr: number; status: string;
}
export interface ApiQuote extends PriceSnapshot { durationMinutes: number; scheduledEnd: string }
export interface DashboardSummary {
  period: { from: string; to: string };
  bookings: number; activeTherapists: number;
  grossCollectedIdr: number; commissionIdr: number; therapistAccruedIdr: number;
  payoutsIdr: number; refundsIdr: number; expensesIdr: number; netCashIdr: number;
  recentBookings: ApiBooking[];
  topTherapists: Array<{ id: string; therapist: string; rating: number; bookings: number; revenue_idr: number; commission_idr: number }>;
  daily: Array<{ day: string; grossCollectedIdr: number; commissionIdr: number; netCashIdr: number }>;
}
export interface PayoutBatch {
  id: string; batch_number: string; period_start: string; period_end: string;
  status: 'DRAFT' | 'APPROVED' | 'PAID'; total_amount_idr: number; entry_count: number;
  approved_at: string | null; paid_at: string | null; external_ref: string | null;
}
export interface Earning {
  id: string; therapist_id: string; booking_id: string; gross_idr: number;
  commission_idr: number; net_payable_idr: number; status: string; created_at: string;
}
