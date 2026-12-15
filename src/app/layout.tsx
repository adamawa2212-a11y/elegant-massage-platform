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
  description: `${brand.name} connects you with verified independent massage therapists for home visits in ${brand.city}. Browse services, compare profiles and book online.`,
  applicationName: brand.name,
  keywords: ['massage booking', 'home massage', 'verified therapists', 'book therapist online', brand.city.toLowerCase()],
  robots: { index: true, follow: true },
  category: 'services',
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
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-button focus:bg-rose focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-sapphire">
          Skip to content
        </a>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
