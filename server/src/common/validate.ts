import type { ZodType } from 'zod';
import { badRequest } from './errors';

/** Strict boundary validation: unknown keys are rejected by the caller's Zod schema. */
export function parse<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw badRequest('VALIDATION_ERROR', 'Invalid request', { issues: result.error.issues });
  }
  return result.data;
}
