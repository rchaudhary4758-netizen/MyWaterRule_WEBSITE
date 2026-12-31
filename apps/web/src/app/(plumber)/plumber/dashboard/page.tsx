'use client';

import type { PlumberDashboardDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CheckBadgeIcon, UserIcon, WrenchIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import { getPlumberDashboard, updateMyPlumberProfile } from '@/lib/api/plumberPortal.api';
import { formatCurrency, formatLabel } from '@/lib/format';

export default function PlumberDashboardPage() {
  const [dashboard, setDashboard] = useState<PlumberDashboardDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await getPlumberDashboard();
      setDashboard(data);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Unable to load plumber dashboard.',
      );
      setDashboard(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleToggleAvailability() {
    if (!dashboard?.profile) {
      return;
    }

    setIsToggling(true);
    setErrorMessage(null);
    try {
      const updated = await updateMyPlumberProfile({
        isAvailable: !dashboard.profile.isAvailable,
      });
      setDashboard((prev) => (prev ? { ...prev, profile: updated } : prev));
    } catch (error) {
      setErrorMessage(
        error instanceof ApiRequestError ? error.message : 'Could not update availability.',
      );
    } finally {
      setIsToggling(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (errorMessage && !dashboard) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message={errorMessage}
        onRetry={() => void loadDashboard()}
      />
    );
  }

  if (!dashboard?.profile) {
    return (
      <EmptyState
        title="Complete your plumber profile"
        description="Set up your experience, specializations, service areas, and hourly rate to start receiving customer bookings."
        icon={<UserIcon className="h-6 w-6" />}
        actionLabel="Set up profile"
        actionHref="/plumber/profile"
      />
    );
  }

  const { profile } = dashboard;

  return (
    <div className="space-y-6">
      {errorMessage ? <ErrorState message={errorMessage} /> : null}

      {/* Profile summary banner */}
      <section className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <UserIcon className="h-8 w-8" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{profile.fullName}</h1>
              {profile.isVerified ? (
                <Badge tone="blue">
                  <CheckBadgeIcon className="h-3.5 w-3.5" />
                  Verified
                </Badge>
              ) : (
                <Badge tone="neutral">Pending verification</Badge>
              )}
              <Badge tone={profile.isAvailable ? 'success' : 'neutral'}>
                {profile.isAvailable ? 'Available' : 'Unavailable'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {profile.experienceYears} {profile.experienceYears === 1 ? 'year' : 'years'}{' '}
              experience &middot; {formatCurrency(profile.hourlyRate)}/hr
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {profile.specializations.slice(0, 3).map((spec) => (
                <Badge key={spec} tone="blue">
                  {formatLabel(spec)}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            variant={profile.isAvailable ? 'outline' : 'primary'}
            size="sm"
            disabled={isToggling}
            onClick={() => void handleToggleAvailability()}
          >
            {isToggling ? 'Updating...' : profile.isAvailable ? 'Set Unavailable' : 'Set Available'}
          </Button>
          <ButtonLink href="/plumber/profile" variant="outline" size="sm">
            Edit profile
          </ButtonLink>
        </div>
      </section>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Pending bookings', value: dashboard.pendingBookings, helper: 'Needs response' },
          {
            label: 'Active services',
            value: dashboard.activeBookings,
            helper: 'Confirmed / ongoing',
          },
          {
            label: 'Completed services',
            value: dashboard.completedServices,
            helper: 'Finished jobs',
          },
          {
            label: 'Total jobs',
            value: dashboard.totalBookings,
            helper: 'All assigned jobs',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {stat.label}
            </p>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">{stat.value}</p>
            <p className="mt-1 text-xs text-slate-500">{stat.helper}</p>
          </div>
        ))}
      </div>

      {/* Recent bookings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent assigned bookings</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Upcoming customer service requests assigned to you.
            </p>
          </div>
          <ButtonLink href="/plumber/bookings" variant="outline" size="sm">
            View all bookings
          </ButtonLink>
        </div>

        <div className="mt-5">
          {dashboard.recentBookings.length === 0 ? (
            <EmptyState
              title="No bookings assigned yet"
              description="Customer booking requests assigned to your profile will appear here automatically."
              icon={<WrenchIcon className="h-6 w-6" />}
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {dashboard.recentBookings.map((booking) => (
                <li
                  key={booking.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatLabel(booking.serviceType)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Scheduled: {new Date(booking.scheduledAt).toLocaleString()} &middot; Payout:{' '}
                      {booking.plumberPayout !== null && booking.plumberPayout !== undefined
                        ? formatCurrency(booking.plumberPayout)
                        : 'Pending quote'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={booking.bookingStatus === 'pending' ? 'warning' : 'blue'}>
                      {formatLabel(booking.bookingStatus)}
                    </Badge>
                    <Link
                      href={`/plumber/bookings/${encodeURIComponent(booking.id)}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
