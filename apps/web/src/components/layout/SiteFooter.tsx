import Link from 'next/link';

import { DropletLogoIcon } from '@/components/ui/Icons';

export function SiteFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-brand-800/60 bg-brand-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-800 text-brass-400 ring-1 ring-brand-600/40">
                <DropletLogoIcon className="h-4.5 w-4.5" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                my_<span className="text-brand-300">waterRule</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              A modern plumbing hardware marketplace pairing durable fittings and fixtures with
              verified local plumbing specialists.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brass-400">
              Marketplace
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link href="/products" className="transition-colors hover:text-brand-300">
                  All products
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=faucets"
                  className="transition-colors hover:text-brand-300"
                >
                  Faucets &amp; mixers
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=pipes"
                  className="transition-colors hover:text-brand-300"
                >
                  Pipes &amp; valves
                </Link>
              </li>
              <li>
                <Link href="/plumbers" className="transition-colors hover:text-brand-300">
                  Find a plumber
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-brand-300">
                  About us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-brass-400">
              Account
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
              <li>
                <Link href="/login" className="transition-colors hover:text-brand-300">
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="transition-colors hover:text-brand-300">
                  Create account
                </Link>
              </li>
              <li>
                <Link href="/plumber/login" className="transition-colors hover:text-brass-400">
                  Plumber panel login
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-brand-900 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {currentYear} my_waterRule. All rights reserved.</p>
          <p>Quality hardware. Certified plumbing professionals.</p>
        </div>
      </div>
    </footer>
  );
}
