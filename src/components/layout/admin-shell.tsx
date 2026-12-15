'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell, CalendarDays, FileBarChart, LayoutDashboard, Menu, Percent,
  Search, Settings, Users, WalletCards, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandMark } from '@/components/brand/brand-mark';
import { Avatar } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';

interface NavItem { href: string; label: string; icon: LucideIcon }

const navItems: readonly NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
  { href: '/admin/therapists', label: 'Therapists', icon: Users },
  { href: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { href: '/admin/payouts', label: 'Payouts', icon: WalletCards },
  { href: '/admin/finance/commission-rules', label: 'Commissions', icon: Percent },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1 px-3 py-5">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-button px-3 py-2.5 text-sm font-medium transition-colors',
              active ? 'bg-rose text-sapphire' : 'text-white/70 hover:bg-white/10 hover:text-white',
            )}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sapphire lg:flex">
        <div className="border-b border-white/10 px-6 py-5"><BrandMark tone="light" /></div>
        <div className="flex-1 overflow-y-auto"><SidebarNav /></div>
        <div className="border-t border-white/10 px-6 py-4 text-xs text-white/40">{brand.shortName} Operations</div>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-sapphire/50" onClick={() => setDrawer(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-sapphire">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <BrandMark tone="light" />
              <button type="button" onClick={() => setDrawer(false)} aria-label="Close navigation" className="p-1 text-white/70">
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto"><SidebarNav onNavigate={() => setDrawer(false)} /></div>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-hairline bg-surface px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label="Open navigation"
              className="rounded-button p-2 text-slate hover:bg-canvas lg:hidden"
            >
              <Menu size={20} />
            </button>
            <div className="relative hidden sm:block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search bookings, therapists…"
                aria-label="Search"
                className="h-10 w-72 rounded-input border border-hairline bg-canvas pl-9 pr-3 text-sm text-slate placeholder:text-muted/70 focus:border-rose focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" aria-label="Notifications" className="relative rounded-button p-2 text-muted hover:bg-canvas">
              <Bell size={19} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-pill bg-rose" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 border-l border-hairline pl-4">
              <Avatar name="Admin User" size="sm" />
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-slate">Admin User</p>
                <p className="text-[10px] text-muted">Administrator</p>
              </div>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
