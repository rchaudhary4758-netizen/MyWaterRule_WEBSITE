'use client';

import type { BookingSummaryDto, PlumberDashboardDto } from '@my-water-rule/shared';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckBadgeIcon,
  MapPinIcon,
  UserIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { ErrorState } from '@/components/ui/StateFeedback';
import { ApiRequestError } from '@/lib/api/client';
import {
  createMyPlumberProfile,
  getMyPlumberProfile,
  getPlumberDashboard,
  listMyBookings,
  updateMyPlumberProfile,
} from '@/lib/api/plumberPortal.api';
import { formatCurrency, formatLabel } from '@/lib/format';

function parseCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) {
    return 'P';
  }
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase() || 'P';
}

export default function PlumberProfilePage() {
  const { user } = useAuth();

  const [hasProfile, setHasProfile] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [isMaster, setIsMaster] = useState(false);

  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [hourlyRate, setHourlyRate] = useState(0);
  const [specializationsText, setSpecializationsText] = useState('');
  const [serviceAreasText, setServiceAreasText] = useState('');
  const [bio, setBio] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  const [stats, setStats] = useState<
    Pick<
      PlumberDashboardDto,
      'completedServices' | 'activeBookings' | 'pendingBookings' | 'totalBookings'
    >
  >({
    completedServices: 0,
    activeBookings: 0,
    pendingBookings: 0,
    totalBookings: 0,
  });
  const [completedJobs, setCompletedJobs] = useState<BookingSummaryDto[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [profile, dashboardRes, completedRes] = await Promise.all([
        getMyPlumberProfile(),
        getPlumberDashboard().catch(() => null),
        listMyBookings('completed').catch(() => null),
      ]);

      setHasProfile(true);
      setIsEditing(false);
      setFullName(profile.fullName);
      setIsVerified(profile.isVerified);
      setIsMaster(Boolean(profile.isMaster));
      setProfileImageUrl(profile.profileImageUrl ?? '');
      setExperienceYears(String(profile.experienceYears));
      setHourlyRate(profile.hourlyRate);
      setSpecializationsText(profile.specializations.join(', '));
      setServiceAreasText(profile.serviceAreas.join(', '));
      setBio(profile.bio);
      setIsAvailable(profile.isAvailable);

      if (dashboardRes) {
        setStats({
          completedServices: dashboardRes.completedServices,
          activeBookings: dashboardRes.activeBookings,
          pendingBookings: dashboardRes.pendingBookings,
          totalBookings: dashboardRes.totalBookings,
        });
      }
      if (completedRes) {
        setCompletedJobs(completedRes.items);
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.statusCode === 404) {
        setHasProfile(false);
        setIsEditing(true);
      } else {
        setErrorMessage(
          error instanceof ApiRequestError ? error.message : 'Unable to load profile.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsedExperience = Number(experienceYears);

    if (!Number.isInteger(parsedExperience) || parsedExperience < 0 || parsedExperience > 80) {
      setErrorMessage('Experience years must be a whole number between 0 and 80.');
      return;
    }

    const payload = {
      profileImageUrl: profileImageUrl.trim(),
      experienceYears: parsedExperience,
      specializations: parseCommaList(specializationsText),
      serviceAreas: parseCommaList(serviceAreasText),
      bio: bio.trim(),
      isAvailable,
    };

    setIsSaving(true);
    try {
      const saved = hasProfile
        ? await updateMyPlumberProfile(payload)
        : await createMyPlumberProfile(payload);
      setHasProfile(true);
      setFullName(saved.fullName);
      setIsVerified(saved.isVerified);
      setIsMaster(Boolean(saved.isMaster));
      setProfileImageUrl(saved.profileImageUrl ?? '');
      setExperienceYears(String(saved.experienceYears));
      setHourlyRate(saved.hourlyRate);
      setSpecializationsText(saved.specializations.join(', '));
      setServiceAreasText(saved.serviceAreas.join(', '));
      setBio(saved.bio);
      setIsAvailable(saved.isAvailable);
      setIsEditing(false);
      setSuccessMessage(
        hasProfile ? 'Profile updated successfully.' : 'Plumber profile created successfully.',
      );
    } catch (error) {
      setErrorMessage(error instanceof ApiRequestError ? error.message : 'Failed to save profile.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="h-48 animate-pulse rounded-3xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (errorMessage && !hasProfile && errorMessage !== 'Plumber profile has not been created yet') {
    return (
      <ErrorState
        title="Unable to load profile"
        message={errorMessage}
        onRetry={() => void loadProfile()}
      />
    );
  }

  const displayName = fullName || user?.fullName || 'Plumber';
  const specializations = parseCommaList(specializationsText);
  const serviceAreas = parseCommaList(serviceAreasText);
  const trimmedPhoto = profileImageUrl.trim();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {successMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckBadgeIcon className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Profile Showcase (default view after profile exists) */}
      {hasProfile && !isEditing ? (
        <>
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-6 text-white shadow-lg sm:p-9">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-brass-500/15 blur-3xl"
            />

            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-white/15 ring-4 ring-white/20 shadow-lg sm:h-28 sm:w-28">
                {trimmedPhoto ? (
                  <img
                    src={trimmedPhoto}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-brass-400">
                    {getInitials(displayName)}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                      isVerified
                        ? 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40'
                        : 'bg-white/10 text-slate-200 ring-white/20'
                    }`}
                  >
                    <CheckBadgeIcon className="h-3.5 w-3.5" />
                    {isVerified ? 'Verified Specialist' : 'Pending Verification'}
                  </span>
                  {isMaster ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brass-500/25 px-3 py-1 text-xs font-semibold text-brass-200 ring-1 ring-inset ring-brass-400/40">
                      Master Plumber
                    </span>
                  ) : null}
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                      isAvailable
                        ? 'bg-sky-500/20 text-sky-100 ring-sky-300/40'
                        : 'bg-rose-500/20 text-rose-100 ring-rose-300/40'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${isAvailable ? 'bg-emerald-400' : 'bg-rose-400'}`}
                    />
                    {isAvailable ? 'Available for Jobs' : 'Currently Busy'}
                  </span>
                </div>

                <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {displayName}
                </h1>
                <p className="mt-1 text-sm text-brand-100/90">
                  {experienceYears} {Number(experienceYears) === 1 ? 'year' : 'years'} experience
                  {user?.phoneNumber ? ` · ${user.phoneNumber}` : ''}
                </p>
                {user?.email ? (
                  <p className="mt-0.5 text-xs text-brand-100/75">{user.email}</p>
                ) : null}
              </div>

              <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-xs sm:text-right">
                <p className="text-[11px] font-medium uppercase tracking-wide text-brand-100/80">
                  Service Fee (Admin)
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                  {formatCurrency(hourlyRate)}
                  <span className="text-xs font-normal text-brand-100/80">/hr</span>
                </p>
              </div>
            </div>
          </section>

          {/* Work Snapshot Stats */}
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Completed Work
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-900">
                {stats.completedServices}
              </p>
              <p className="mt-1 text-xs text-emerald-700/80">Jobs finished successfully</p>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Active Jobs
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-blue-900">
                {stats.activeBookings}
              </p>
              <p className="mt-1 text-xs text-blue-700/80">Accepted or in progress</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Jobs
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {stats.totalBookings}
              </p>
              <p className="mt-1 text-xs text-slate-500">All approved jobs handed over</p>
            </div>
          </section>

          {/* Profile Details Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  About Me
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {bio.trim() || 'No bio added yet. Use Edit Profile below to introduce yourself.'}
                </p>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Specializations
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {specializations.length > 0 ? (
                    specializations.map((spec) => (
                      <Badge key={spec} tone="blue">
                        <WrenchIcon className="h-3 w-3" />
                        {formatLabel(spec)}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">Not listed yet</span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Service Areas
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {serviceAreas.length > 0 ? (
                    serviceAreas.map((area) => (
                      <Badge key={area} tone="neutral">
                        <MapPinIcon className="h-3 w-3" />
                        {area}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">Not listed yet</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Completed Work History */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  My Completed Work
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Jobs you have finished along with your earned payout.
                </p>
              </div>
              <Link
                href="/plumber/bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                View all jobs
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {completedJobs.length === 0 ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-xs ring-1 ring-slate-200">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-800">No completed work yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Once you finish assigned customer jobs, they will appear right here.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {completedJobs.map((job) => (
                  <Link
                    key={job.id}
                    href={`/plumber/bookings/${encodeURIComponent(job.id)}`}
                    className="flex flex-col justify-between gap-3 rounded-xl px-3 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-slate-500">
                          #{job.id.slice(-8).toUpperCase()}
                        </span>
                        <Badge tone="success">Completed</Badge>
                      </div>
                      <p className="mt-1 font-semibold text-slate-900">
                        {formatLabel(job.serviceType)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {new Date(job.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          Your Payout
                        </p>
                        <p className="text-sm font-bold tabular-nums text-emerald-700">
                          {job.plumberPayout !== null && job.plumberPayout !== undefined
                            ? formatCurrency(job.plumberPayout)
                            : 'Confirmed'}
                        </p>
                      </div>
                      <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-400" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Edit Profile button tucked cleanly at the bottom */}
          <div className="flex justify-end pb-4">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => {
                setSuccessMessage(null);
                setErrorMessage(null);
                setIsEditing(true);
              }}
            >
              <UserIcon className="h-4 w-4" />
              Edit Profile
            </Button>
          </div>
        </>
      ) : (
        /* Edit / Create Profile Form Box */
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {hasProfile ? 'Edit Plumber Profile' : 'Create Plumber Profile'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Update your public photo, experience, skills, coverage areas, and availability.
              </p>
            </div>
            {hasProfile ? (
              <Badge tone={isVerified ? 'blue' : 'neutral'}>
                {isVerified ? (
                  <>
                    <CheckBadgeIcon className="h-3.5 w-3.5" />
                    Verified
                  </>
                ) : (
                  'Pending verification'
                )}
              </Badge>
            ) : null}
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="profile-image-url"
                className="block text-sm font-medium text-slate-700"
              >
                Profile photo URL <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="profile-image-url"
                type="url"
                value={profileImageUrl}
                onChange={(event) => setProfileImageUrl(event.target.value)}
                placeholder="https://example.com/plumber-photo.jpg"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {trimmedPhoto ? (
                <div className="mt-2.5 h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src={trimmedPhoto}
                    alt="Plumber profile preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="experience-years"
                  className="block text-sm font-medium text-slate-700"
                >
                  Years of experience *
                </label>
                <input
                  id="experience-years"
                  type="number"
                  required
                  min="0"
                  max="80"
                  step="1"
                  value={experienceYears}
                  onChange={(event) => setExperienceYears(event.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <p className="block text-sm font-medium text-slate-700">
                  Hourly rate (INR) <span className="font-normal text-slate-400">(set by Admin)</span>
                </p>
                <div className="mt-1.5 flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold tabular-nums text-slate-700">
                  <span>{hasProfile ? `${formatCurrency(hourlyRate)}/hr` : 'Assigned by Admin'}</span>
                  <span className="text-xs font-medium text-slate-500">Read-only</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Only Admin can change your service fee.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="specializations" className="block text-sm font-medium text-slate-700">
                Specializations{' '}
                <span className="font-normal text-slate-400">(comma-separated)</span>
              </label>
              <input
                id="specializations"
                type="text"
                value={specializationsText}
                onChange={(event) => setSpecializationsText(event.target.value)}
                placeholder="leakRepair, pipeInstallation, bathroomFitting"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label htmlFor="service-areas" className="block text-sm font-medium text-slate-700">
                Service areas <span className="font-normal text-slate-400">(comma-separated)</span>
              </label>
              <input
                id="service-areas"
                type="text"
                value={serviceAreasText}
                onChange={(event) => setServiceAreasText(event.target.value)}
                placeholder="Andheri, Bandra, Powai"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
                Bio
              </label>
              <textarea
                id="bio"
                rows={4}
                maxLength={1000}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Describe your plumbing expertise, certifications, and typical jobs..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 p-3.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-sm font-medium text-slate-900">Available for bookings</p>
                <p className="text-xs text-slate-500">
                  Toggle off when you are fully booked or temporarily away.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(event) => setIsAvailable(event.target.checked)}
                className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-5">
              {hasProfile ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => {
                    setErrorMessage(null);
                    setIsEditing(false);
                    void loadProfile();
                  }}
                >
                  Cancel
                </Button>
              ) : null}
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : hasProfile ? 'Save profile' : 'Create profile'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
