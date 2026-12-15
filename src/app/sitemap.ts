import type { MetadataRoute } from 'next';

const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const now = new Date();

/** Public customer routes only. Admin and therapist portals are operational, not indexable. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: '/', priority: 1, changeFrequency: 'weekly' as const },
    { path: '/services', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/therapists', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/booking', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/login', priority: 0.4, changeFrequency: 'monthly' as const },
  ];
  return routes.map(({ path, priority, changeFrequency }) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
