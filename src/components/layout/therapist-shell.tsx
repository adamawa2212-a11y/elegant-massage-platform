'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, IndianRupee, LayoutDashboard, Menu, User, WalletCards, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandMark } from '@/components/brand/brand-mark';
import { Avatar } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

interface NavItem { href: string; label: string; icon: LucideIcon }

const navItems: readonly NavItem[] = [
  { href: '/therapist/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/therapist/bookings', label: 'Bookings', icon: CalendarDays },
  { href: '/therapist/schedule', label: 'Schedule', icon: CalendarDays },
  { href: '/therapist/earnings', label: 'Earnings', icon: IndianRupee },
  { href: '/therapist/payouts', label: 'Payouts', icon: WalletCards },
  { href: '/therapist/profile', label: 'Profile', icon: User },
];

export function TherapistShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-hairline bg-sapphire text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              className="rounded-button p-2 hover:bg-white/10 sm:hidden"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link href="/therapist/dashboard" aria-label="Home"><BrandMark tone="light" /></Link>
          </div>
          <div className="flex items-center gap-2">
            <Avatar name="Ayu Larasati" size="sm" />
            <span className="hidden text-sm font-medium sm:block">Ayu Larasati</span>
          </div>
        </div>

        <nav aria-label="Therapist navigation" className="hidden border-t border-white/10 sm:block">
          <div className="mx-auto flex max-w-7xl gap-1 px-4 sm:px-6">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium',
                    active ? 'border-rose text-rose' : 'border-transparent text-white/70 hover:text-white',
                  )}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>

        {open && (
          <nav aria-label="Therapist mobile navigation" className="border-t border-white/10 px-4 py-2 sm:hidden">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 border-b border-white/10 py-3 text-sm text-white/80">
                <Icon size={16} aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
