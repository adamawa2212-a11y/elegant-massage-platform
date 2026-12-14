/**
 * White-label brand configuration.
 *
 * Build-time only: values are inlined by Next.js from NEXT_PUBLIC_BRAND_* at
 * compile time. Rebranding a client requires editing .env and rebuilding.
 * Every visible product name must come from this module — see the grep guard
 * in the README for the list of forbidden hardcoded strings.
 */
export interface BrandConfig {
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly legalName: string;
  readonly logoLight: string;
  readonly logoDark: string;
  readonly favicon: string;
  readonly ogImage: string;
  readonly supportEmail: string;
  readonly supportPhone: string;
  readonly city: string;
}

/** Read a public env var. An explicitly empty value is a configuration error. */
function readEnv(key: string, fallback: string): string {
  const value = process.env[key];
  if (value === undefined) return fallback;
  if (value.trim() === '') {
    throw new Error(`[brand] ${key} must not be empty`);
  }
  return value.trim();
}

export const brand: BrandConfig = Object.freeze({
  name: readEnv('NEXT_PUBLIC_BRAND_NAME', 'Elegant Massage'),
  shortName: readEnv('NEXT_PUBLIC_BRAND_SHORT_NAME', 'Elegant'),
  tagline: readEnv('NEXT_PUBLIC_BRAND_TAGLINE', 'Premium home massage, delivered with care'),
  legalName: readEnv('NEXT_PUBLIC_BRAND_LEGAL_NAME', 'Elegant Massage'),
  logoLight: readEnv('NEXT_PUBLIC_BRAND_LOGO_LIGHT', '/brand/logo-light.svg'),
  logoDark: readEnv('NEXT_PUBLIC_BRAND_LOGO_DARK', '/brand/logo-dark.svg'),
  favicon: readEnv('NEXT_PUBLIC_BRAND_FAVICON', '/brand/favicon.svg'),
  ogImage: readEnv('NEXT_PUBLIC_BRAND_OG_IMAGE', '/brand/og-image.svg'),
  supportEmail: readEnv('NEXT_PUBLIC_BRAND_SUPPORT_EMAIL', 'hello@elegantmassage.example'),
  supportPhone: readEnv('NEXT_PUBLIC_BRAND_SUPPORT_PHONE', '+62 800 0000 0000'),
  city: readEnv('NEXT_PUBLIC_BRAND_CITY', 'Jakarta'),
});

/** Document title helper used by every page's generateMetadata / metadata. */
export function pageTitle(title?: string): string {
  return title ? `${title} | ${brand.name}` : `${brand.name} — ${brand.tagline}`;
}
