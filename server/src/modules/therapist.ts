import { Body, Controller, Get, Module, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { all, insert, one, run } from '../common/db';
import { notFound } from '../common/errors';
import { JwtAuthGuard, newId, Roles, RolesGuard } from '../common/auth';
import { parse } from '../common/validate';
import { computeAvailability } from '../core/algorithms/availability';

type TherapistRow = {
  id: string; display_name: string; gender: string; bio: string; photo_urls: string;
  skill_tags: string; service_ids: string; years_experience: number; status: string;
  average_rating: number; completed_bookings: number; joined_at: string;
  bank_name?: string; bank_account_number?: string; bank_account_holder?: string;
};

function publicTherapist(row: TherapistRow) {
  const { bank_name: _b, bank_account_number: _a, bank_account_holder: _h, ...safe } = row;
  return {
    ...safe,
    photoUrls: JSON.parse(safe.photo_urls) as string[],
    specialties: JSON.parse(safe.skill_tags) as string[],
    serviceIds: JSON.parse(safe.service_ids) as string[],
  };
}

@Controller('therapists')
export class TherapistController {
  @Get()
  list(@Query('gender') gender?: string, @Query('specialty') specialty?: string, @Query('q') q?: string) {
    const rows = all<TherapistRow>("SELECT * FROM therapists WHERE status = 'ACTIVE'");
    return rows.filter((row) => {
      const tags = JSON.parse(row.skill_tags) as string[];
      return (!gender || row.gender === gender)
        && (!specialty || tags.includes(specialty))
        && (!q || `${row.display_name} ${tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()));
    }).map(publicTherapist);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    const row = one<TherapistRow>('SELECT * FROM therapists WHERE id = ? AND status = ?', [id, 'ACTIVE']);
    if (!row) throw notFound('THERAPIST_NOT_FOUND');
    return publicTherapist(row);
  }

  @Get(':id/availability')
  availability(@Param('id') id: string, @Query('from') from?: string, @Query('to') to?: string, @Query('duration') duration?: string) {
    this.detail(id);
    const now = new Date();
    const windowFrom = from ?? now.toISOString();
    const windowTo = to ?? new Date(now.getTime() + 7 * 86_400_000).toISOString();
    const rules = all<{ day_of_week: number; start_time: string; end_time: string; slot_minutes: number; buffer_minutes: number; effective_from: string; effective_to: string | null }>(
      'SELECT * FROM schedule_rules WHERE therapist_id = ?', [id],
    ).map((r) => ({
      dayOfWeek: r.day_of_week, startTime: r.start_time, endTime: r.end_time,
      slotMinutes: r.slot_minutes, bufferMinutes: r.buffer_minutes,
      effectiveFrom: r.effective_from, effectiveTo: r.effective_to,
    }));
    const timeOff = all<{ starts_at: string; ends_at: string }>('SELECT starts_at, ends_at FROM time_off WHERE therapist_id = ?', [id])
      .map((t) => ({ startsAt: t.starts_at, endsAt: t.ends_at }));
    const bookings = all<{ scheduled_start: number; scheduled_end: number }>(
      "SELECT scheduled_start, scheduled_end FROM bookings WHERE therapist_id = ? AND status NOT IN ('CANCELLED','NO_SHOW','REFUNDED')", [id],
    ).map((b) => ({ scheduledStart: new Date(b.scheduled_start).toISOString(), scheduledEnd: new Date(b.scheduled_end).toISOString() }));

    return computeAvailability({
      from: windowFrom, to: windowTo, now: now.toISOString(), leadTimeMinutes: 60,
      serviceDurationMinutes: Number(duration ?? 60), rules, timeOff, bookings,
    });
  }

  @Get(':id/reviews')
  reviews(@Param('id') id: string) {
    return all('SELECT id, rating, comment, created_at FROM reviews WHERE therapist_id = ? ORDER BY created_at DESC', [id]);
  }
}

@Controller('admin/therapists')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminTherapistController {
  @Get()
  list() {
    return all('SELECT * FROM therapists ORDER BY display_name');
  }

  @Get(':id/performance')
  performance(@Param('id') id: string) {
    const row = one('SELECT average_rating, completed_bookings FROM therapists WHERE id = ?', [id]);
    if (!row) throw notFound('THERAPIST_NOT_FOUND');
    const revenue = one<{ total: number }>("SELECT COALESCE(SUM(gross_idr),0) AS total FROM therapist_earnings WHERE therapist_id = ? AND status != 'VOID'", [id]);
    const commission = one<{ total: number }>("SELECT COALESCE(SUM(commission_idr),0) AS total FROM therapist_earnings WHERE therapist_id = ? AND status != 'VOID'", [id]);
    return { therapistId: id, rating: row.average_rating, completedBookings: row.completed_bookings, revenueIdr: Number(revenue?.total ?? 0), commissionIdr: Number(commission?.total ?? 0) };
  }

  @Patch(':id/status')
  status(@Param('id') id: string, @Body() body: unknown) {
    const input = parse(z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']) }).strict(), body);
    if (!one('SELECT id FROM therapists WHERE id = ?', [id])) throw notFound('THERAPIST_NOT_FOUND');
    run('UPDATE therapists SET status = ? WHERE id = ?', [input.status, id]);
    return one('SELECT id, display_name, status FROM therapists WHERE id = ?', [id]);
  }

  @Post(':id/schedules')
  addSchedule(@Param('id') id: string, @Body() body: unknown) {
    if (!one('SELECT id FROM therapists WHERE id = ?', [id])) throw notFound('THERAPIST_NOT_FOUND');
    const input = parse(z.object({
      dayOfWeek: z.number().int().min(0).max(6), startTime: z.string().regex(/^\d{2}:\d{2}$/),
      endTime: z.string().regex(/^\d{2}:\d{2}$/), slotMinutes: z.number().int().positive(),
      bufferMinutes: z.number().int().nonnegative().default(0),
      effectiveFrom: z.string(), effectiveTo: z.string().nullable().default(null),
    }).strict(), body);
    const scheduleId = newId('sched');
    insert('schedule_rules', {
      id: scheduleId, therapist_id: id, day_of_week: input.dayOfWeek, start_time: input.startTime,
      end_time: input.endTime, slot_minutes: input.slotMinutes, buffer_minutes: input.bufferMinutes,
      effective_from: input.effectiveFrom, effective_to: input.effectiveTo,
    });
    return one('SELECT * FROM schedule_rules WHERE id = ?', [scheduleId]);
  }
}

@Module({ controllers: [TherapistController, AdminTherapistController], providers: [JwtAuthGuard, RolesGuard] })
export class TherapistModule {}
