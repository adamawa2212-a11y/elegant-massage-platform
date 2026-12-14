const isProd = process.env.NODE_ENV === 'production';

function required(name: string, fallback: string): string {
  const value = process.env[name] ?? fallback;
  if (isProd && value === fallback) throw new Error(`[config] ${name} must be set in production`);
  return value;
}

export const config = {
  isProd,
  port: Number(process.env.API_PORT ?? 4000),
  dbPath: process.env.API_DB_PATH ?? './data/elegant.sqlite',
  jwtSecret: required('API_JWT_SECRET', 'dev-only-jwt-secret-change-me'),
  otpPepper: required('API_OTP_PEPPER', 'dev-only-otp-pepper-change-me'),
  midtransServerKey: process.env.MIDTRANS_SERVER_KEY ?? '',
  midtransSandbox: (process.env.MIDTRANS_SANDBOX ?? 'true') !== 'false',
  corsOrigins: (process.env.API_CORS_ORIGINS ?? 'http://localhost:3000').split(','),
  brandName: process.env.BRAND_NAME ?? 'Elegant Massage',
  brandLegalName: process.env.BRAND_LEGAL_NAME ?? 'Elegant Massage',
} as const;
