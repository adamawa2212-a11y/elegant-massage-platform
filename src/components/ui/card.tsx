import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type CardVariant = 'elevated' | 'flat' | 'dark';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const surfaceByVariant: Record<CardVariant, string> = {
  elevated: 'bg-surface border border-hairline shadow-elevated',
  flat: 'bg-surface border border-hairline',
  dark: 'bg-sapphire border border-sapphire text-white',
};

export function Card({ variant = 'elevated', className, children, ...props }: CardProps) {
  return (
    <div className={cn('rounded-card', surfaceByVariant[variant], className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col gap-1 border-b border-hairline px-6 py-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardBody({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('px-6 py-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-center justify-between gap-3 border-t border-hairline px-6 py-4', className)} {...props}>
      {children}
    </div>
  );
}
