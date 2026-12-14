'use client';

import { useState } from 'react';
import { brand } from '@/config/brand';
import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  /** 'light' for dark surfaces (Sapphire), 'dark' for Alabaster/white surfaces. */
  tone?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

/**
 * Brand identity with a graceful text fallback: if a client rebrand has not
 * supplied logo assets yet, the serif wordmark renders instead of a broken image.
 */
export function BrandMark({ tone = 'light', compact = false, className }: BrandMarkProps) {
  const [failed, setFailed] = useState(false);
  const src = tone === 'light' ? brand.logoLight : brand.logoDark;

  if (compact || failed) {
    return (
      <span
        className={cn(
          'font-display text-2xl leading-none tracking-wide',
          tone === 'light' ? 'text-white' : 'text-sapphire',
          className,
        )}
      >
        {brand.name}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={brand.name}
      onError={() => setFailed(true)}
      className={cn('h-9 w-auto max-w-[210px] object-contain', className)}
    />
  );
}
