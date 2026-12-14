import type { ReactNode } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatIdr } from '@/lib/utils';

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const avatarSizes = { sm: 'h-8 w-8 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-lg', xl: 'h-24 w-24 text-2xl' };

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill border border-hairline bg-rose-wash font-semibold text-slate',
        avatarSizes[size],
        className,
      )}
      aria-label={name}
    >
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : initials}
    </span>
  );
}

export interface RatingProps {
  value: number;
  count?: number;
  className?: string;
}

export function Rating({ value, count, className }: RatingProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs text-slate', className)} aria-label={`${value} out of 5 stars`}>
      <Star size={14} className="fill-rose text-rose-deep" aria-hidden="true" />
      <span className="tabular font-semibold">{value.toFixed(1)}</span>
      {count !== undefined && <span className="tabular text-muted">({count})</span>}
    </span>
  );
}

export function Price({ amount, className }: { amount: number; className?: string }) {
  return <span className={cn('tabular font-semibold text-slate', className)}>{formatIdr(amount)}</span>;
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-hairline bg-surface px-6 py-14 text-center">
      {icon && <div className="mb-4 text-rose-deep">{icon}</div>}
      <h3 className="font-display text-2xl text-sapphire">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-input bg-hairline/70', className)} />;
}

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  light?: boolean;
}

export function SectionHeader({ eyebrow, title, description, action, light = false }: SectionHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className={cn('mb-2 text-[11px] font-semibold uppercase tracking-[0.2em]', light ? 'text-rose' : 'text-rose-deep')}>{eyebrow}</p>}
        <h2 className={cn('font-display text-3xl sm:text-4xl', light ? 'text-white' : 'text-sapphire')}>{title}</h2>
        {description && <p className={cn('mt-2 max-w-2xl text-sm', light ? 'text-white/70' : 'text-muted')}>{description}</p>}
      </div>
      {action}
    </div>
  );
}
