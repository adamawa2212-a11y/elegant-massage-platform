import { describe, it, expect, vi, afterEach } from 'vitest';

const KEYS = [
  'NEXT_PUBLIC_BRAND_NAME', 'NEXT_PUBLIC_BRAND_SHORT_NAME', 'NEXT_PUBLIC_BRAND_TAGLINE',
  'NEXT_PUBLIC_BRAND_LEGAL_NAME', 'NEXT_PUBLIC_BRAND_LOGO_LIGHT', 'NEXT_PUBLIC_BRAND_LOGO_DARK',
  'NEXT_PUBLIC_BRAND_FAVICON', 'NEXT_PUBLIC_BRAND_OG_IMAGE', 'NEXT_PUBLIC_BRAND_SUPPORT_EMAIL',
  'NEXT_PUBLIC_BRAND_SUPPORT_PHONE', 'NEXT_PUBLIC_BRAND_CITY',
] as const;

async function loadBrand() {
  vi.resetModules();
  return import('./brand');
}

afterEach(() => {
  vi.unstubAllEnvs();
  for (const key of KEYS) delete process.env[key];
});

describe('brand configuration', () => {
  it('falls back to Elegant Massage when no env is set', async () => {
    for (const key of KEYS) delete process.env[key];
    const { brand, pageTitle } = await loadBrand();
    expect(brand.name).toBe('Elegant Massage');
    expect(brand.shortName).toBe('Elegant');
    expect(brand.city).toBe('Jakarta');
    expect(pageTitle('Services')).toBe('Services | Elegant Massage');
    expect(pageTitle()).toContain('Elegant Massage');
  });

  it('uses env overrides for a different client name', async () => {
    vi.stubEnv('NEXT_PUBLIC_BRAND_NAME', 'Client Wellness Co');
    vi.stubEnv('NEXT_PUBLIC_BRAND_LEGAL_NAME', 'Client Wellness Co PT');
    vi.stubEnv('NEXT_PUBLIC_BRAND_CITY', 'Bandung');
    const { brand, pageTitle } = await loadBrand();
    expect(brand.name).toBe('Client Wellness Co');
    expect(brand.legalName).toBe('Client Wellness Co PT');
    expect(brand.city).toBe('Bandung');
    expect(pageTitle('Bookings')).toBe('Bookings | Client Wellness Co');
  });

  it('trims whitespace from configured values', async () => {
    vi.stubEnv('NEXT_PUBLIC_BRAND_NAME', '  Elegant Massage  ');
    const { brand } = await loadBrand();
    expect(brand.name).toBe('Elegant Massage');
  });

  it('throws when a brand variable is explicitly empty', async () => {
    vi.stubEnv('NEXT_PUBLIC_BRAND_NAME', '   ');
    await expect(loadBrand()).rejects.toThrow('NEXT_PUBLIC_BRAND_NAME must not be empty');
  });

  it('freezes the config object', async () => {
    const { brand } = await loadBrand();
    expect(Object.isFrozen(brand)).toBe(true);
  });
});
