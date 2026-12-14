import type { Metadata, Viewport } from 'next';
import { brand } from '@/config/brand';
import { AuthProvider } from '@/components/providers/auth-provider';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s | ${brand.name}`,
  },
  description: brand.tagline,
  applicationName: brand.name,
  icons: { icon: brand.favicon, shortcut: brand.favicon },
  openGraph: {
    title: brand.name,
    description: brand.tagline,
    siteName: brand.name,
    images: [{ url: brand.ogImage, width: 1200, height: 630, alt: brand.name }],
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0D1B2A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
