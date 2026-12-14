'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiService } from '@/lib/types';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SectionHeader, Skeleton } from '@/components/ui/primitives';

type Filter = 'ALL' | ApiService['audience'];
const filters: readonly { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'All services' },
  { key: 'MEN', label: 'For men' },
  { key: 'WOMEN', label: 'For women' },
  { key: 'ANY', label: 'Unisex' },
];

export default function ServicesPage() {
  const [filter, setFilter] = useState<Filter>('ALL');
  const { data: services, loading, error } = useApiData<ApiService[]>('/services');
  const visible = (services ?? []).filter((s) => filter === 'ALL' || s.audience === 'ANY' || s.audience === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHeader eyebrow="The menu" title="Massage modalities" description="Every session includes setup and cleanup. Choose the rhythm that suits you today." />

      <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter services">
        {filters.map((f) => (
          <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}
            className={filter === f.key
              ? 'rounded-pill border border-rose bg-rose px-4 py-2 text-sm font-semibold text-sapphire'
              : 'rounded-pill border border-hairline bg-surface px-4 py-2 text-sm font-medium text-muted hover:text-slate'}>
            {f.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-5 rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((i) => <Skeleton key={i} className="h-64" />)}</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((service) => (
            <Card key={service.id} className="flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-2xl text-sapphire">{service.name}</h2>
                {service.badge && <Badge tone="rose">{service.badge}</Badge>}
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{service.description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Badge tone="neutral">{service.audience === 'ANY' ? 'Unisex' : service.audience === 'MEN' ? 'For men' : 'For women'}</Badge>
                <Badge tone="neutral"><Clock size={12} className="mr-1" aria-hidden="true" />{service.duration_minutes} min</Badge>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4">
                <span className="tabular text-lg font-semibold text-slate">{formatIdr(service.base_price_idr)}</span>
                <ButtonLink href="/booking" size="sm">Book Now</ButtonLink>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
