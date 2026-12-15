import Link from 'next/link';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/brand/brand-mark';

export function CustomerFooter() {
  return (
    <footer className="mt-24 bg-sapphire text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <BrandMark tone="light" />
          <p className="mt-4 max-w-sm text-sm text-white/65">{brand.tagline}</p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-rose">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/65">
            <li><Link href="/services" className="hover:text-rose">Massage services</Link></li>
            <li><Link href="/therapists" className="hover:text-rose">Our therapists</Link></li>
            <li><Link href="/booking" className="hover:text-rose">Book a home visit</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-rose">Service area</h3>
          <p className="mt-4 text-sm text-white/65">
            Home visits across {brand.city} and nearby areas. Add your address at checkout to confirm coverage.
          </p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-rose">Contact</p>
          <p className="mt-2 text-sm text-white/65">{brand.supportEmail}</p>
          <p className="tabular text-sm text-white/65">{brand.supportPhone}</p>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-6 text-center text-xs text-white/45">
        © {new Date().getFullYear()} {brand.legalName}. All rights reserved.
      </div>
    </footer>
  );
}
