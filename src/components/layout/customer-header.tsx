'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/brand/brand-mark';
import { ButtonLink } from '@/components/ui/button';

const links = [
  { href: '/services', label: 'Services' },
  { href: '/therapists', label: 'Therapists' },
  { href: '/bookings', label: 'My Bookings' },
];

export function CustomerHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-sapphire text-white shadow-elevated">
      <div className="border-b border-white/10 bg-slate/40">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 text-[11px] text-white/65 sm:px-6 lg:px-8">
          <span>Online home massage · {brand.city}</span>
          <span className="hidden sm:inline">Verified therapists · Book 24/7</span>
        </div>
      </div>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Home"><BrandMark tone="light" /></Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-white/80 transition-colors hover:text-rose">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:block">
          <ButtonLink href="/booking" size="sm">Book Now</ButtonLink>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="rounded-button p-2 text-white hover:bg-white/10 md:hidden"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <nav aria-label="Mobile navigation" className="border-t border-white/10 bg-sapphire px-4 pb-5 pt-2 md:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block border-b border-white/10 py-3 text-sm text-white/80"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-4">
            <ButtonLink href="/booking" size="sm" className="w-full">Book Now</ButtonLink>
          </div>
        </nav>
      )}
    </header>
  );
}
