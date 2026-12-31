'use client';

import type { BookingDetailDto, BookingStatus } from '@my-water-rule/shared';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ClockIcon, MapPinIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import { getMyBookingById, updateMyBookingStatus } from '@/lib/api/plumberPortal.api';
import { formatCurrency, formatLabel } from '@/lib/format';

export default function PlumberBookingDetailPage() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params?.bookingId ?? '';

  const [booking, setBooking] = useState<BookingDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadBooking = useCallback(async () => {
    if (!bookingId) {
      return;
    }

    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);
    try {
      const data = await getMyBookingById(bookingId);
      setBooking(data);
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setNotFound(true);
      } else {
        setErrorMessage(
          error instanceof ApiRequestError ? error.message : 'Unable to load booking details.',
        );
      }
      setBooking(null);
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  async function handleTransition(nextStatus: BookingStatus, label: string) {
    if (!booking) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await updateMyBookingStatus(booking.id, nextStatus);
      setBooking(updated);
      setStatusMessage(`Booking status updated to ${label}.`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update booking status.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-7 w-56 animate-pulse rounded bg-slate-200" />
        <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Booking not found"
        description="This booking could not be found."
        actionLabel="Back to bookings"
        actionHref="/plumber/bookings"
      />
    );
  }

  if (errorMessage && !booking) {
    return (
      <ErrorState
        title="Unable to view booking"
        message={errorMessage}
        onRetry={() => void loadBooking()}
      />
    );
  }

  if (!booking) {
    return null;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">
            Booking #{booking.id.slice(-8).toUpperCase()}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {formatLabel(booking.serviceType)}
          </h1>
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
          className="px-3 py-1 text-sm"
        >
          {formatLabel(booking.bookingStatus)}
        </Badge>
      </div>

      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {statusMessage}
        </div>
      ) : null}

      {errorMessage ? <ErrorState message={errorMessage} /> : null}

      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Job description
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {booking.description}
          </p>
        </div>

        <div className="grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Scheduled visit
              </h3>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {new Date(booking.scheduledAt).toLocaleString()}
              </p>
              <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Your Payout
              </p>
              <p className="text-lg font-bold tabular-nums text-blue-700">
                {booking.plumberPayout !== null && booking.plumberPayout !== undefined
                  ? formatCurrency(booking.plumberPayout)
                  : 'Confirmed on handover'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Service address
              </h3>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {booking.serviceAddress.recipientName}
              </p>
              <p className="text-sm text-slate-600">
                {booking.serviceAddress.streetLine1}
                {booking.serviceAddress.streetLine2
                  ? `, ${booking.serviceAddress.streetLine2}`
                  : ''}
              </p>
              <p className="text-sm text-slate-600">
                {booking.serviceAddress.city}, {booking.serviceAddress.state}{' '}
                {booking.serviceAddress.postalCode}
              </p>
              <p className="mt-1 text-xs text-slate-500">{booking.serviceAddress.phoneNumber}</p>
            </div>
          </div>
        </div>

        {/* Authorized status transition actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
          <ButtonLink href="/plumber/bookings" variant="outline" size="sm">
            Back to bookings
          </ButtonLink>

          <div className="flex flex-wrap gap-2">
            {booking.bookingStatus === 'pending' || booking.bookingStatus === 'assigned' ? (
              <>
                <Button
                  disabled={isUpdating}
                  onClick={() => void handleTransition('confirmed', 'Approved')}
                >
                  Approve job
                </Button>
                <Button
                  variant="outline"
                  disabled={isUpdating}
                  onClick={() => void handleTransition('cancelled', 'Denied')}
                >
                  Deny job
                </Button>
              </>
            ) : null}

            {booking.bookingStatus === 'confirmed' ? (
              <>
                <Button
                  disabled={isUpdating}
                  onClick={() => void handleTransition('inProgress', 'In Progress')}
                >
                  Start service
                </Button>
                <Button
                  variant="outline"
                  disabled={isUpdating}
                  onClick={() => void handleTransition('cancelled', 'Cancelled')}
                >
                  Cancel booking
                </Button>
              </>
            ) : null}

            {booking.bookingStatus === 'inProgress' ? (
              <Button
                disabled={isUpdating}
                onClick={() => void handleTransition('completed', 'Completed')}
              >
                Mark completed
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
