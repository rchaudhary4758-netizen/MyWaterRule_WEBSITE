'use client';

import type { BookingStatus, BookingSummaryDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ClockIcon, WrenchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import { listMyBookings, updateMyBookingStatus } from '@/lib/api/plumberPortal.api';
import { formatCurrency, formatLabel } from '@/lib/format';

const STATUS_FILTERS: Array<{ value: BookingStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'inProgress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function PlumberBookingsPage() {
  const [bookings, setBookings] = useState<BookingSummaryDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadBookings = useCallback(async (status: BookingStatus | '') => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listMyBookings(status);
      setBookings(response.items);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Unable to load your bookings.',
      );
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings(statusFilter);
  }, [loadBookings, statusFilter]);

  async function handleStatusChange(bookingId: string, nextStatus: BookingStatus, label: string) {
    setBusyId(bookingId);
    setActionMessage(null);
    setErrorMessage(null);
    try {
      await updateMyBookingStatus(bookingId, nextStatus);
      setActionMessage(`Booking ${label}.`);
      await loadBookings(statusFilter);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update booking status.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review and respond to service bookings assigned exclusively to your account.
        </p>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => {
          const active = statusFilter === filter.value;
          return (
            <button
              key={filter.label}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {actionMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {actionMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <ErrorState
          title="Unable to load bookings"
          message={errorMessage}
          onRetry={() => void loadBookings(statusFilter)}
        />
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((index) => (
            <div key={index} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title={statusFilter ? 'No bookings with this status' : 'No assigned bookings yet'}
          description="Only bookings assigned directly to your plumber profile appear here."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel={statusFilter ? 'Show all bookings' : undefined}
          onAction={statusFilter ? () => setStatusFilter('') : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const isBusy = busyId === booking.id;
            return (
              <article
                key={booking.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      #{booking.id.slice(-8).toUpperCase()}
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-slate-900">
                      {formatLabel(booking.serviceType)}
                    </h2>
                  </div>
                  <Badge
                    tone={
                      booking.bookingStatus === 'pending'
                        ? 'warning'
                        : booking.bookingStatus === 'completed'
                          ? 'success'
                          : booking.bookingStatus === 'cancelled'
                            ? 'danger'
                            : 'blue'
                    }
                  >
                    {formatLabel(booking.bookingStatus)}
                  </Badge>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-slate-600">
                  <ClockIcon className="h-4 w-4 text-slate-400" />
                  <span>{new Date(booking.scheduledAt).toLocaleString()}</span>
                </div>

                <div className="mt-3">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Your Payout
                  </p>
                  <p className="text-lg font-bold tabular-nums text-blue-700">
                    {booking.plumberPayout !== null && booking.plumberPayout !== undefined
                      ? formatCurrency(booking.plumberPayout)
                      : 'Confirmed on handover'}
                  </p>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  {booking.bookingStatus === 'pending' || booking.bookingStatus === 'assigned' ? (
                    <>
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(booking.id, 'confirmed', 'approved')}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(booking.id, 'cancelled', 'declined')}
                      >
                        Deny
                      </Button>
                    </>
                  ) : null}

                  <Link
                    href={`/plumber/bookings/${encodeURIComponent(booking.id)}`}
                    className="ml-auto inline-flex h-9 items-center rounded-lg border border-slate-300 px-3.5 text-sm font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    View details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
