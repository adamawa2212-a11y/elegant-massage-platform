import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from './card';

export interface StatCardProps {
  label: string;
  value: ReactNode;
  delta?: string;
  trend?: 'up' | 'down' | 'flat';
  icon?: ReactNode;
  hint?: string;
  className?: string;
}

const trendStyles = {
  up: { icon: ArrowUpRight, className: 'text-emerald-600' },
  down: { icon: ArrowDownRight, className: 'text-red-600' },
  flat: { icon: Minus, className: 'text-muted' },
} as const;

export function StatCard({ label, value, delta, trend = 'flat', icon, hint, className }: StatCardProps) {
  const { icon: TrendIcon, className: trendClass } = trendStyles[trend];
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
        {icon && <span className="text-rose-deep">{icon}</span>}
      </div>
      <p className="tabular mt-3 font-display text-3xl text-sapphire">{value}</p>
      <div className="mt-2 flex items-center gap-2">
        {delta && (
          <span className={cn('tabular inline-flex items-center gap-1 text-xs font-semibold', trendClass)}>
            <TrendIcon size={14} aria-hidden="true" /> {delta}
          </span>
        )}
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
    </Card>
  );
}
