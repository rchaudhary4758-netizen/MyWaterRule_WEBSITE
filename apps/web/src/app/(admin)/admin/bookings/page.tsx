'use client';

import type { BookingSummaryDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { WrenchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { listAdminBookings } from '@/lib/api/admin.api';
import { ApiRequestError } from '@/lib/api/client';
import { formatCurrency, formatLabel } from '@/lib/format';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingSummaryDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await listAdminBookings();
      setBookings(response.items);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Unable to load bookings.',
      );
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review service requests, assign or reassign verified plumbers, and monitor statuses.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {[1, 2, 3].map((index) => (
            <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to load bookings"
          message={errorMessage}
          onRetry={() => void loadBookings()}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No service bookings yet"
          description="Scheduled plumber bookings will appear here once customers book services."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel="Back to dashboard"
          actionHref="/admin/dashboard"
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Booking ID</th>
                  <th className="px-4 py-3.5">Customer &amp; City</th>
                  <th className="px-4 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Assignment</th>
                  <th className="px-4 py-3.5">Project Price</th>
                  <th className="px-4 py-3.5">Plumber Payout</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                      #{booking.id.slice(-8).toUpperCase()}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {booking.customerName ?? 'Customer'}
                      </p>
                      <p className="text-xs text-slate-500">{booking.customerCity ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {formatLabel(booking.serviceType)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(booking.scheduledAt).toLocaleDateString()}
                      </p>
                      {booking.checkoutGroupId ? (
                        <p className="font-mono text-[11px] text-slate-400">
                          Group: {booking.checkoutGroupId}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={booking.plumberId ? 'blue' : 'warning'}>
                        {booking.plumberId ? 'Assigned' : 'Unassigned'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                      {booking.serviceCharge && booking.serviceCharge > 0
                        ? formatCurrency(booking.serviceCharge)
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-blue-700">
                      {booking.plumberPayout !== null && booking.plumberPayout !== undefined
                        ? formatCurrency(booking.plumberPayout)
                        : 'Not set'}
                    </td>
                    <td className="px-4 py-3.5">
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
                        {booking.bookingStatus === 'pending'
                          ? 'Pending Approval'
                          : booking.bookingStatus === 'assigned'
                            ? 'Approved & Shared'
                            : formatLabel(booking.bookingStatus)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/bookings/${encodeURIComponent(booking.id)}`}
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                          booking.bookingStatus === 'pending'
                            ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-slate-300 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        {booking.bookingStatus === 'pending' ? 'Review & Approve' : 'Manage'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
