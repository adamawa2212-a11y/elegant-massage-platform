import type { ReactNode } from 'react';
import { CustomerHeader } from '@/components/layout/customer-header';
import { CustomerFooter } from '@/components/layout/customer-footer';

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <CustomerHeader />
      <main id="main" className="flex-1">{children}</main>
      <CustomerFooter />
    </div>
  );
}
