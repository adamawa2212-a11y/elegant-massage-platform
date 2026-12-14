import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'rose' | 'success' | 'warning' | 'danger' | 'neutral' | 'sapphire';

const tones: Record<BadgeTone, string> = {
  rose: 'bg-rose-wash text-slate',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  neutral: 'bg-canvas text-muted',
  sapphire: 'bg-sapphire text-white',
};

export interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export function Badge({ children, tone = 'neutral', dot = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[11px] font-semibold tracking-wide',
        tones[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
