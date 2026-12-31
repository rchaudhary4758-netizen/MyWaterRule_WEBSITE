'use client';

import type { AdminDashboardSummaryDto } from '@my-water-rule/shared';
import { type ReactNode, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { ButtonLink } from '@/components/ui/Button';
import {
  ArrowRightIcon,
  CalendarIcon,
  LayoutDashboardIcon,
  PackageIcon,
  ShieldCheckIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { getAdminDashboardSummary } from '@/lib/api/admin.api';

interface HomeHeroSwitcherProps {
  customerHero: ReactNode;
}

export function HomeHeroSwitcher({ customerHero }: HomeHeroSwitcherProps) {
  const { user, isLoading } = useAuth();
  const [summary, setSummary] = useState<AdminDashboardSummaryDto | null>(null);

  useEffect(() => {
    if (user?.role !== 'admin') {
      return;
    }

    let cancelled = false;
    void getAdminDashboardSummary()
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
        }
      })
      .catch(() => {
        // Non-blocking stats load.
      });

    return () => {
      cancelled = true;
    };
  }, [user?.role]);

  if (isLoading || user?.role !== 'admin') {
    return <>{customerHero}</>;
  }

  const firstName = user.fullName.trim().split(/\s+/)[0] || 'Admin';

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brass-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brass-500/20 px-3.5 py-1 text-xs font-semibold text-brass-200 ring-1 ring-inset ring-brass-400/40">
              <ShieldCheckIcon className="h-3.5 w-3.5 text-brass-400" />
              Admin Storefront Command View
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Welcome back, <span className="text-brand-300">{firstName}</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Manage inventory stock, inspect product reviews, approve plumber bookings, and edit
              your About page — directly from here or inside the full Admin Panel.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/admin/dashboard" variant="primary" size="md">
                <LayoutDashboardIcon className="h-4 w-4" />
                Open Admin Panel
              </ButtonLink>
              <ButtonLink
                href="/admin/products/new"
                variant="outline"
                size="md"
                className="border-white/30 bg-white/10 text-white hover:border-brass-400/70 hover:bg-white/20 hover:text-white"
              >
                <PackageIcon className="h-4 w-4" />
                Add Product
              </ButtonLink>
              <ButtonLink
                href="/admin/bookings"
                variant="outline"
                size="md"
                className="border-white/30 bg-white/10 text-white hover:border-brass-400/70 hover:bg-white/20 hover:text-white"
              >
                <CalendarIcon className="h-4 w-4" />
                Review Bookings
              </ButtonLink>
              <ButtonLink
                href="/about"
                variant="outline"
                size="md"
                className="border-white/30 bg-white/10 text-white hover:border-brass-400/70 hover:bg-white/20 hover:text-white"
              >
                Edit About Page
                <ArrowRightIcon className="h-4 w-4" />
              </ButtonLink>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:w-[380px]">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase tracking-wide text-brand-100/80">
                Total Products
              </p>
              <p className="mt-1.5 text-3xl font-bold tabular-nums text-white">
                {summary ? summary.totalProducts : '—'}
              </p>
              <p className="mt-0.5 text-xs text-brand-100/70">
                {summary ? `${summary.totalInventory} total units` : 'Loading...'}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/15 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase tracking-wide text-amber-200">
                Low Stock Alerts
              </p>
              <p className="mt-1.5 text-3xl font-bold tabular-nums text-white">
                {summary ? summary.lowStockProductsCount : '—'}
              </p>
              <p className="mt-0.5 text-xs text-amber-100/80">Items at or below 5 units</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase tracking-wide text-brand-100/80">
                Pending Bookings
              </p>
              <p className="mt-1.5 text-3xl font-bold tabular-nums text-white">
                {summary ? summary.pendingBookings : '—'}
              </p>
              <p className="mt-0.5 text-xs text-brand-100/70">Waiting for approval</p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase tracking-wide text-brand-100/80">
                Plumbers Free
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-3xl font-bold tabular-nums text-white">
                <WrenchIcon className="h-5 w-5 text-brass-400" />
                {summary ? summary.availablePlumbersCount : '—'}
              </p>
              <p className="mt-0.5 text-xs text-brand-100/70">Ready for assignment</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
