import { describe, it, expect } from 'vitest';
import { cn, formatDate, formatIdr, formatTime } from './utils';

describe('cn', () => {
  it('merges conditional classes and removes conflicting Tailwind utilities', () => {
    expect(cn('p-2', false && 'p-4', 'text-sm', 'text-lg')).toBe('p-2 text-lg');
  });
});

describe('formatIdr', () => {
  it('formats integer rupiah for id-ID', () => {
    expect(formatIdr(150000)).toContain('150.000');
  });

  it('rejects non-integer and unsafe amounts', () => {
    expect(() => formatIdr(1.5)).toThrow(RangeError);
    expect(() => formatIdr(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });
});

describe('Jakarta formatters', () => {
  const iso = '2026-06-14T02:00:00Z'; // 09:00 WIB

  it('formats a Jakarta date', () => {
    expect(formatDate(iso)).toContain('2026');
  });

  it('formats a Jakarta wall-clock time', () => {
    expect(formatTime(iso)).toContain('09');
  });
});
