'use client';

import type { BookingSummaryDto, OrderSummaryDto } from '@my-water-rule/shared';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PackageIcon, WrenchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { listBookings } from '@/lib/api/bookings.api';
import { ApiRequestError } from '@/lib/api/client';
import { cancelOrder, listOrders } from '@/lib/api/orders.api';
import { formatCurrency, formatLabel, getBookingStatusMeta } from '@/lib/format';

const CANCELLABLE_STATUSES = ['pending', 'confirmed', 'processing'];

function OrdersHistoryContent() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const searchParams = useSearchParams();
  const newlyPlacedOrderId = searchParams.get('placed');

  const [activeTab, setActiveTab] = useState<'all' | 'orders' | 'services'>('all');
  const [orders, setOrders] = useState<OrderSummaryDto[]>([]);
  const [bookings, setBookings] = useState<BookingSummaryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [ordersRes, bookingsRes] = await Promise.all([
        listOrders(),
        user?.role === 'plumber'
          ? Promise.resolve({ items: [] as BookingSummaryDto[] })
          : listBookings(),
      ]);
      setOrders(ordersRes.items);
      setBookings(bookingsRes.items);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Unable to load order history.',
      );
      setOrders([]);
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    if (!isAuthLoading && user) {
      void loadHistory();
    } else if (!isAuthLoading) {
      setIsLoading(false);
    }
  }, [isAuthLoading, user, loadHistory]);

  async function handleCancel(orderId: string) {
    if (!window.confirm('Cancel this order and restore product stock?')) {
      return;
    }

    setBusyId(orderId);
    setErrorMessage(null);
    setActionMessage(null);
    try {
      await cancelOrder(orderId);
      setActionMessage('Order cancelled successfully.');
      await loadHistory();
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Failed to cancel order.');
    } finally {
      setBusyId(null);
    }
  }

  if (isAuthLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Log in to view your history"
          description="Sign in to track your hardware product orders and plumber service requests separately."
          icon={<PackageIcon className="h-6 w-6" />}
          actionLabel="Log in"
          actionHref="/login?next=/orders"
        />
      </div>
    );
  }

  const showOrders = activeTab === 'all' || activeTab === 'orders';
  const showServices = user.role !== 'plumber' && (activeTab === 'all' || activeTab === 'services');

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Account</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Order History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Product orders and plumber service requests are tracked separately below.
          </p>
        </div>

        {user.role !== 'plumber' ? (
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`rounded-lg px-3 py-1.5 transition-all ${
                activeTab === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`rounded-lg px-3 py-1.5 transition-all ${
                activeTab === 'orders'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Products ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`rounded-lg px-3 py-1.5 transition-all ${
                activeTab === 'services'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Services ({bookings.length})
            </button>
          </div>
        ) : null}
      </div>

      {newlyPlacedOrderId ? (
        <div
          role="status"
          className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Order{' '}
          <span className="font-mono font-semibold">
            #{newlyPlacedOrderId.slice(-8).toUpperCase()}
          </span>{' '}
          placed successfully with Cash on Delivery.
        </div>
      ) : null}

      {actionMessage ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {actionMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div className="mt-6">
          <ErrorState message={errorMessage} onRetry={() => void loadHistory()} />
        </div>
      ) : null}

      {/* Section 1: Product Orders (hardware only) */}
      {showOrders ? (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <PackageIcon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Product Orders</h2>
                <p className="text-xs text-slate-500">Hardware &amp; items you purchased</p>
              </div>
            </div>
            <ButtonLink href="/products" variant="outline" size="sm">
              Browse products
            </ButtonLink>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((index) => (
                <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              title="No product orders yet"
              description="Hardware products you order from the store will appear here with item details and delivery status."
              icon={<PackageIcon className="h-6 w-6" />}
              actionLabel="Browse products"
              actionHref="/products"
            />
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const canCancel = CANCELLABLE_STATUSES.includes(order.orderStatus);
                return (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            #{order.id.slice(-8).toUpperCase()}
                          </span>
                          <Badge
                            tone={
                              order.orderStatus === 'cancelled'
                                ? 'danger'
                                : order.orderStatus === 'delivered'
                                  ? 'success'
                                  : 'blue'
                            }
                          >
                            {formatLabel(order.orderStatus)}
                          </Badge>
                          <Badge tone={order.paymentStatus === 'paid' ? 'success' : 'neutral'}>
                            {formatLabel(order.paymentMethod)} · {formatLabel(order.paymentStatus)}
                          </Badge>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                          {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'} &middot;
                          Placed {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-lg font-bold tabular-nums text-slate-900">
                          {formatCurrency(order.totalAmount)}
                        </span>
                        {canCancel ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busyId === order.id}
                            onClick={() => void handleCancel(order.id)}
                          >
                            {busyId === order.id ? 'Cancelling...' : 'Cancel order'}
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {order.items && order.items.length > 0 ? (
                      <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-1">
                        {order.items.map((item) => (
                          <li
                            key={`${order.id}-${item.productId}`}
                            className="flex items-center justify-between gap-3 py-2 text-sm"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {item.productName}{' '}
                              <span className="font-normal text-slate-500">
                                × {item.quantity}
                              </span>
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                              {formatCurrency(item.subtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* Section 2: Service Requests / Plumber Bookings (kept strictly separate from Product Orders) */}
      {showServices ? (
        <section className="mt-10 border-t border-slate-200 pt-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <WrenchIcon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Service Requests (Plumber Bookings)
                </h2>
                <p className="text-xs text-slate-500">
                  Check whether your plumber service request is pending, accepted, or completed
                </p>
              </div>
            </div>
            <ButtonLink href="/bookings" variant="outline" size="sm">
              Manage / Book service
            </ButtonLink>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((index) => (
                <div key={index} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <EmptyState
              title="No service requests yet"
              description="Any plumber services you book will appear in this separate section with live acceptance status."
              icon={<WrenchIcon className="h-6 w-6" />}
              actionLabel="Book a plumber"
              actionHref="/bookings"
            />
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const statusMeta = getBookingStatusMeta(booking.bookingStatus);
                return (
                  <article
                    key={booking.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          #{booking.id.slice(-8).toUpperCase()}
                        </span>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        {booking.plumberId ? (
                          <Badge tone="neutral">
                            Plumber: {booking.plumberName ?? 'Assigned'}
                          </Badge>
                        ) : (
                          <Badge tone="neutral">Awaiting assignment</Badge>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {formatLabel(booking.serviceType)}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Scheduled: {new Date(booking.scheduledAt).toLocaleString()}
                        {statusMeta.hint ? ` · ${statusMeta.hint}` : ''}
                      </p>
                      {booking.plumberPhone ? (
                        <p className="mt-2 text-xs font-medium text-emerald-800">
                          Contact Plumber:{' '}
                          <a
                            href={`tel:${booking.plumberPhone}`}
                            className="font-mono font-bold text-emerald-700 underline underline-offset-2"
                          >
                            {booking.plumberPhone}
                          </a>
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-base font-bold tabular-nums text-slate-900">
                        {booking.serviceCharge && booking.serviceCharge > 0
                          ? formatCurrency(booking.serviceCharge)
                          : 'Quote on assign'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

export default function CustomerOrdersPage() {
  return (
    <Suspense>
      <OrdersHistoryContent />
    </Suspense>
  );
}
