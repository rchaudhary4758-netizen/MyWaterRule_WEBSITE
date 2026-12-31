'use client';

import type { AdminDashboardSummaryDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { PackageIcon, ShieldCheckIcon, WrenchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { getAdminDashboardSummary } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { formatCurrency } from '@/lib/format';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummaryDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await getAdminDashboardSummary();
      setSummary(data);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Unable to load dashboard summary.');
      }
      setSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const statCards = [
    {
      label: 'Total revenue',
      value: formatCurrency(summary?.totalRevenue ?? 0),
      helper: 'Paid orders + completed bookings',
    },
    {
      label: 'Total customers',
      value: String(summary?.totalCustomers ?? 0),
      helper: `${summary?.paidOrdersCount ?? 0} paid order(s)`,
    },
    {
      label: 'Available plumbers',
      value: String(summary?.availablePlumbersCount ?? 0),
      helper: 'Verified & free for handover',
    },
    {
      label: 'Pending bookings',
      value: String(summary?.pendingBookings ?? 0),
      helper: `${summary?.totalOrders ?? 0} total orders`,
    },
    {
      label: 'Total products',
      value: String(summary?.totalProducts ?? 0),
      helper: `${summary?.activeProducts ?? 0} active in catalog`,
    },
    {
      label: 'Total inventory',
      value: String(summary?.totalInventory ?? 0),
      helper: `${summary?.lowStockProductsCount ?? 0} low-stock item(s) (≤5)`,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live revenue, customer growth, plumber availability, and inventory stock from MongoDB.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/admin/plumbers" variant="outline">
            Manage Plumbers
          </ButtonLink>
          <ButtonLink href="/admin/products/new" variant="primary">
            Add Product
          </ButtonLink>
        </div>
      </div>

      {errorMessage ? (
        <ErrorState
          title="Unable to load dashboard metrics"
          message={errorMessage}
          onRetry={() => void loadSummary()}
        />
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {card.label}
                </p>
                {isLoading ? (
                  <div className="mt-3 h-8 w-24 animate-pulse rounded bg-slate-200" />
                ) : (
                  <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                    {card.value}
                  </p>
                )}
                <p className="mt-1.5 text-xs text-slate-500">{card.helper}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Available plumbers ready for job handover */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Available plumbers right now
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Verified specialists ready to take handed-over jobs.
                  </p>
                </div>
                <ButtonLink href="/admin/plumbers" variant="outline" size="sm">
                  Manage
                </ButtonLink>
              </div>

              <div className="mt-4">
                {isLoading ? (
                  <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                ) : !summary || summary.availablePlumbers.length === 0 ? (
                  <EmptyState
                    title="No available plumbers"
                    description="Add or verify plumbers from the Plumbers tab so you can hand over bookings."
                    icon={<WrenchIcon className="h-6 w-6" />}
                    actionLabel="Open Plumbers"
                    actionHref="/admin/plumbers"
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {summary.availablePlumbers.map((plumber) => (
                      <li key={plumber.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {plumber.fullName}
                            </p>
                            {plumber.isMaster ? <Badge tone="warning">Master</Badge> : null}
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            {plumber.serviceAreas.join(', ') || 'All areas'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-slate-700">
                            {formatCurrency(plumber.hourlyRate)}/hr
                          </span>
                          <Badge tone="success">Free</Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Low stock inventory alerts */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Low-stock inventory</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Products with 5 or fewer units remaining.
                  </p>
                </div>
                <ButtonLink href="/admin/products" variant="outline" size="sm">
                  Inventory
                </ButtonLink>
              </div>

              <div className="mt-4">
                {isLoading ? (
                  <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                ) : !summary || summary.lowStockProducts.length === 0 ? (
                  <EmptyState
                    title="No low-stock alerts"
                    description="All active products have healthy stock levels, or your catalog is empty."
                    icon={<PackageIcon className="h-6 w-6" />}
                  />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {summary.lowStockProducts.map((product) => (
                      <li key={product.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${encodeURIComponent(product.id)}/edit`}
                            className="truncate text-sm font-semibold text-slate-900 hover:text-blue-600"
                          >
                            {product.productName}
                          </Link>
                          <p className="text-xs text-slate-500">{product.brand}</p>
                        </div>
                        <Badge tone={product.stockQuantity === 0 ? 'danger' : 'warning'}>
                          {product.stockQuantity} left
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>

          {/* Recent activity */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Recent activity</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Latest catalog updates, customer orders, and service bookings (with city).
                </p>
              </div>
              <ButtonLink href="/admin/bookings" variant="outline" size="sm">
                View bookings
              </ButtonLink>
            </div>

            <div className="mt-5">
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((index) => (
                    <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : !summary || summary.recentActivity.length === 0 ? (
                <EmptyState
                  title="No activity recorded yet"
                  description="Your database is currently empty. Add your first product or plumber to populate activity."
                  icon={<PackageIcon className="h-6 w-6" />}
                  actionLabel="Add Product"
                  actionHref="/admin/products/new"
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {summary.recentActivity.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          {item.type === 'product' ? (
                            <PackageIcon className="h-4 w-4" />
                          ) : item.type === 'booking' ? (
                            <WrenchIcon className="h-4 w-4" />
                          ) : (
                            <ShieldCheckIcon className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge tone={item.type === 'product' ? 'blue' : 'neutral'}>
                          {item.type}
                        </Badge>
                        <span className="hidden text-xs text-slate-400 sm:inline">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
