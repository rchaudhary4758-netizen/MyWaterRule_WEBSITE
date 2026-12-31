'use client';

import type { BookingDetailDto, BookingStatus, PlumberDto } from '@my-water-rule/shared';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import {
  assignBookingPlumber,
  getBookingById,
  updateBookingStatusAdmin,
} from '@/lib/api/bookings.api';
import { ApiRequestError } from '@/lib/api/client';
import { listPlumbers } from '@/lib/api/plumbers.api';
import { formatCurrency, formatLabel } from '@/lib/format';

const ADMIN_NEXT_STATUSES: Record<BookingStatus, BookingStatus[]> = {
  pending: ['assigned', 'confirmed', 'cancelled'],
  assigned: ['confirmed', 'inProgress', 'cancelled'],
  confirmed: ['inProgress', 'cancelled'],
  inProgress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export default function AdminBookingDetailPage() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params?.bookingId ?? '';

  const [booking, setBooking] = useState<BookingDetailDto | null>(null);
  const [plumbers, setPlumbers] = useState<PlumberDto[]>([]);
  const [selectedPlumberId, setSelectedPlumberId] = useState('');
  const [plumberPayoutInput, setPlumberPayoutInput] = useState('');
  const [serviceChargeInput, setServiceChargeInput] = useState('');
  const [isApprovedChecked, setIsApprovedChecked] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!bookingId) {
      return;
    }

    setIsLoading(true);
    setNotFound(false);
    setErrorMessage(null);
    try {
      const [bookingData, plumbersData] = await Promise.all([
        getBookingById(bookingId),
        listPlumbers({ page: 1, limit: 50 }),
      ]);
      setBooking(bookingData);
      setSelectedPlumberId(bookingData.plumberId ?? '');
      setIsApprovedChecked(bookingData.bookingStatus !== 'pending');
      setPlumberPayoutInput(
        bookingData.plumberPayout !== null && bookingData.plumberPayout !== undefined
          ? String(bookingData.plumberPayout)
          : '',
      );
      setServiceChargeInput(
        bookingData.serviceCharge !== undefined ? String(bookingData.serviceCharge) : '',
      );
      setPlumbers(plumbersData.items.filter((p) => p.isVerified && p.isAvailable));
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setNotFound(true);
      } else {
        setErrorMessage(
          error instanceof ApiRequestError ? error.message : 'Unable to load booking.',
        );
      }
      setBooking(null);
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAssign() {
    if (!booking || !selectedPlumberId) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const parsedPayout =
        plumberPayoutInput.trim() !== '' ? Number(plumberPayoutInput) : undefined;
      const parsedCharge =
        serviceChargeInput.trim() !== '' ? Number(serviceChargeInput) : undefined;

      if (parsedPayout !== undefined && (!Number.isFinite(parsedPayout) || parsedPayout < 0)) {
        setErrorMessage('Plumber payout must be a valid non-negative amount.');
        setIsUpdating(false);
        return;
      }
      if (parsedCharge !== undefined && (!Number.isFinite(parsedCharge) || parsedCharge < 0)) {
        setErrorMessage('Project price must be a valid non-negative amount.');
        setIsUpdating(false);
        return;
      }

      const updated = await assignBookingPlumber(booking.id, {
        plumberId: selectedPlumberId,
        plumberPayout: parsedPayout,
        serviceCharge: parsedCharge,
      });
      setBooking(updated);
      setIsApprovedChecked(true);
      setStatusMessage(
        'Approved & shared! Both customer and plumber can now see each other’s contact details. The plumber will only see their payout amount, never the project price.',
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to assign plumber.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleStatusTransition(nextStatus: BookingStatus) {
    if (!booking) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await updateBookingStatusAdmin(booking.id, nextStatus);
      setBooking(updated);
      setStatusMessage(`Booking status updated to ${formatLabel(nextStatus)}.`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Failed to update status.',
      );
    } finally {
      setIsUpdating(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-32 animate-pulse rounded bg-slate-100" />
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Booking not found"
        description="The requested service booking could not be found."
        actionLabel="Back to bookings"
        actionHref="/admin/bookings"
      />
    );
  }

  if (errorMessage && !booking) {
    return <ErrorState message={errorMessage} onRetry={() => void loadData()} />;
  }

  if (!booking) {
    return null;
  }

  const canAssign = booking.bookingStatus !== 'completed' && booking.bookingStatus !== 'cancelled';
  const nextStatuses = (ADMIN_NEXT_STATUSES[booking.bookingStatus] ?? []).filter(
    (status) => status === 'cancelled' || Boolean(booking.plumberId),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">
            Booking #{booking.id.slice(-8).toUpperCase()}
            {booking.checkoutGroupId ? ` · Group: ${booking.checkoutGroupId}` : ''}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {formatLabel(booking.serviceType)}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={booking.plumberId ? 'blue' : 'warning'}>
            {booking.plumberId ? 'Assigned' : 'Unassigned'}
          </Badge>
          <Badge
            tone={
              booking.bookingStatus === 'completed'
                ? 'success'
                : booking.bookingStatus === 'cancelled'
                  ? 'danger'
                  : 'blue'
            }
          >
            {formatLabel(booking.bookingStatus)}
          </Badge>
        </div>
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

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Service Details
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{booking.description}</p>
          <div className="mt-4 space-y-1 text-xs text-slate-500">
            <p>Scheduled: {new Date(booking.scheduledAt).toLocaleString()}</p>
            <p className="text-base font-bold tabular-nums text-slate-900">
              Project Price:{' '}
              {booking.serviceCharge && booking.serviceCharge > 0
                ? formatCurrency(booking.serviceCharge)
                : 'Not set'}
            </p>
            <p className="text-sm font-semibold tabular-nums text-blue-700">
              Plumber Payout:{' '}
              {booking.plumberPayout !== null && booking.plumberPayout !== undefined
                ? formatCurrency(booking.plumberPayout)
                : 'Not set yet'}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Service Address
          </h2>
          <p className="mt-2 font-semibold text-slate-900">
            {booking.serviceAddress.recipientName}
          </p>
          <p className="text-sm text-slate-600">
            {booking.serviceAddress.streetLine1}
            {booking.serviceAddress.streetLine2 ? `, ${booking.serviceAddress.streetLine2}` : ''}
          </p>
          <p className="text-sm text-slate-600">
            {booking.serviceAddress.city}, {booking.serviceAddress.state}{' '}
            {booking.serviceAddress.postalCode}, {booking.serviceAddress.country}
          </p>
          <p className="mt-1 text-xs text-slate-500">{booking.serviceAddress.phoneNumber}</p>
        </section>
      </div>

      {/* Assign / Reassign Plumber */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">
          {booking.bookingStatus === 'pending'
            ? 'Review, Approve & Share with Plumber'
            : booking.plumberId
              ? 'Update / Reassign Plumber'
              : 'Assign Plumber'}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {booking.bookingStatus === 'pending'
            ? 'Check all details above, tick the approval box, and share this job with the plumber. Both sides will receive contact details once approved.'
            : 'Only verified and available plumber profiles can be assigned.'}
        </p>

        {canAssign ? (
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">
                  Select verified available plumber
                </label>
                <select
                  value={selectedPlumberId}
                  onChange={(event) => setSelectedPlumberId(event.target.value)}
                  aria-label="Select plumber to assign"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">Select a verified plumber...</option>
                  {plumbers.map((plumber) => (
                    <option key={plumber.id} value={plumber.id}>
                      {plumber.fullName} — {formatCurrency(plumber.hourlyRate)}/hr (
                      {plumber.serviceAreas.join(', ') || 'All areas'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-project-price"
                  className="block text-xs font-medium text-slate-700"
                >
                  Customer project price (INR — hidden from plumber)
                </label>
                <input
                  id="admin-project-price"
                  type="number"
                  min="0"
                  step="1"
                  value={serviceChargeInput}
                  onChange={(event) => setServiceChargeInput(event.target.value)}
                  placeholder="e.g. 1500"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-plumber-payout"
                  className="block text-xs font-medium text-slate-700"
                >
                  Plumber payout (INR — visible to plumber)
                </label>
                <input
                  id="admin-plumber-payout"
                  type="number"
                  min="0"
                  step="1"
                  value={plumberPayoutInput}
                  onChange={(event) => setPlumberPayoutInput(event.target.value)}
                  placeholder="e.g. 900"
                  className="mt-1 h-10 w-full rounded-lg border border-blue-300 bg-blue-50/40 px-3 text-sm"
                />
              </div>
            </div>

            {booking.bookingStatus === 'pending' ? (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-amber-950">
                <input
                  type="checkbox"
                  checked={isApprovedChecked}
                  onChange={(event) => setIsApprovedChecked(event.target.checked)}
                  className="mt-0.5 h-4.5 w-4.5 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  I have reviewed all booking details and approve sharing this customer&apos;s
                  service request &amp; contact number with the selected plumber.
                </span>
              </label>
            ) : null}

            <Button
              disabled={
                isUpdating ||
                !selectedPlumberId ||
                (booking.bookingStatus === 'pending' && !isApprovedChecked)
              }
              onClick={() => void handleAssign()}
            >
              {booking.bookingStatus === 'pending'
                ? 'Approve & Share with Plumber'
                : booking.plumberId
                  ? 'Update Handover'
                  : 'Hand Over Job to Plumber'}
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            Closed bookings cannot be assigned or reassigned.
          </p>
        )}
      </section>

      {/* Status transitions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-slate-900">Update Booking Status</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {nextStatuses.length > 0 ? (
            nextStatuses.map((status) => (
              <Button
                key={status}
                size="sm"
                variant={status === 'cancelled' ? 'outline' : 'primary'}
                disabled={isUpdating}
                onClick={() => void handleStatusTransition(status)}
              >
                Mark {formatLabel(status)}
              </Button>
            ))
          ) : (
            <p className="text-sm text-slate-500">No further transitions available.</p>
          )}
        </div>
      </section>

      <ButtonLink href="/admin/bookings" variant="outline" size="sm">
        Back to bookings
      </ButtonLink>
    </div>
  );
}
