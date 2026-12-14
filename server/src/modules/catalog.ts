import { Body, Controller, Get, Module, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { all, insert, one, run } from '../common/db';
import { conflict, notFound } from '../common/errors';
import { JwtAuthGuard, newId, Roles, RolesGuard } from '../common/auth';
import { parse } from '../common/validate';

const createServiceSchema = z.object({
  name: z.string().min(2), slug: z.string().regex(/^[a-z0-9-]+$/),
  audience: z.enum(['MEN', 'WOMEN', 'ANY']), durationMinutes: z.number().int().positive(),
  basePriceIdr: z.number().int().nonnegative(), description: z.string().default(''),
  badge: z.string().optional(),
}).strict();

@Controller('services')
export class CatalogController {
  @Get()
  list(@Query('audience') audience?: string) {
    const rows = all<Record<string, unknown>>('SELECT * FROM services WHERE active = 1 ORDER BY sort_order, name');
    return audience && ['MEN', 'WOMEN', 'ANY'].includes(audience)
      ? rows.filter((row) => row.audience === 'ANY' || row.audience === audience)
      : rows;
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    const service = one('SELECT * FROM services WHERE id = ? AND active = 1', [id]);
    if (!service) throw notFound('SERVICE_NOT_FOUND');
    return { ...service, addOns: all('SELECT * FROM service_addons WHERE active = 1') };
  }

  @Get(':id/addons')
  addons(@Param('id') _id: string) {
    return all('SELECT * FROM service_addons WHERE active = 1');
  }
}

@Controller('admin/services')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminCatalogController {
  @Post()
  create(@Body() body: unknown) {
    const input = parse(createServiceSchema, body);
    if (one('SELECT id FROM services WHERE slug = ?', [input.slug])) throw conflict('SLUG_TAKEN', 'Slug already exists');
    const id = newId('svc');
    insert('services', {
      id, name: input.name, slug: input.slug, audience: input.audience,
      duration_minutes: input.durationMinutes, base_price_idr: input.basePriceIdr,
      active: 1, sort_order: 0, description: input.description, badge: input.badge ?? null,
    });
    return one('SELECT * FROM services WHERE id = ?', [id]);
  }

  @Patch(':id/active')
  setActive(@Param('id') id: string, @Body() body: unknown) {
    const input = parse(z.object({ active: z.boolean() }).strict(), body);
    if (!one('SELECT id FROM services WHERE id = ?', [id])) throw notFound('SERVICE_NOT_FOUND');
    run('UPDATE services SET active = ? WHERE id = ?', [input.active ? 1 : 0, id]);
    return one('SELECT * FROM services WHERE id = ?', [id]);
  }
}

@Module({ controllers: [CatalogController, AdminCatalogController], providers: [JwtAuthGuard, RolesGuard] })
export class CatalogModule {}
