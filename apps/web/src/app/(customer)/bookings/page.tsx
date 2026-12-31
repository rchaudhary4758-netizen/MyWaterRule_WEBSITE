'use client';

import type { BookingSummaryDto, PlumberDto } from '@my-water-rule/shared';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  AlertCircleIcon,
  CalendarIcon,
  CloseIcon,
  WrenchIcon,
} from '@/components/ui/Icons';
import { IndiaPhoneInput } from '@/components/ui/IndiaPhoneInput';
import { EmptyState, ErrorState } from '@/components/ui/StateFeedback';
import { createBooking, listBookings } from '@/lib/api/bookings.api';
import { ApiRequestError } from '@/lib/api/client';
import { listPlumbers } from '@/lib/api/plumbers.api';
import { formatCurrency, formatLabel, getBookingStatusMeta } from '@/lib/format';
import {
  formatIndianPhoneE164,
  getIndianPhoneValidationError,
  normalizeIndianLocalDigits,
} from '@/lib/phone';

const SERVICE_TYPE_OPTIONS = [
  'leakRepair',
  'pipeInstallation',
  'drainCleaning',
  'faucetRepair',
  'waterHeaterService',
  'bathroomFitting',
  'emergencyRepair',
  'inspection',
  'other',
] as const;

function CustomerBookingsContent() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const searchParams = useSearchParams();
  const preselectedPlumberId = searchParams.get('plumberId') ?? '';

  const [plumbers, setPlumbers] = useState<PlumberDto[]>([]);
  const [bookings, setBookings] = useState<BookingSummaryDto[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [selectedPlumberId, setSelectedPlumberId] = useState(preselectedPlumberId);
  const [serviceType, setServiceType] = useState<string>('leakRepair');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');

  const [recipientName, setRecipientName] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [streetLine1, setStreetLine1] = useState('');
  const [streetLine2, setStreetLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('IN');

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPlumberId(preselectedPlumberId);
    if (preselectedPlumberId && user && user.role === 'customer') {
      setFormError(null);
      setHasSubmitted(false);
      setIsModalOpen(true);
    }
  }, [preselectedPlumberId, user]);

  useEffect(() => {
    if (user) {
      setRecipientName((prev) => prev || user.fullName);
      setPhoneDigits((prev) => prev || normalizeIndianLocalDigits(user.phoneNumber));
    }
  }, [user]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSubmitting) {
        setIsModalOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, isSubmitting]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [plumbersRes, bookingsRes] = await Promise.all([
        listPlumbers({ page: 1, limit: 50, isAvailable: true }),
        listBookings(),
      ]);
      setPlumbers(plumbersRes.items.filter((plumber) => plumber.isVerified));
      setBookings(bookingsRes.items);
    } catch (error) {
      setLoadError(
        error instanceof ApiRequestError ? error.message : 'Unable to load bookings data.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthLoading && user && user.role === 'customer') {
      void loadData();
    } else if (!isAuthLoading) {
      setIsLoading(false);
    }
  }, [isAuthLoading, user, loadData]);

  function openBookingModal() {
    setFormError(null);
    setHasSubmitted(false);
    setIsModalOpen(true);
  }

  function closeBookingModal() {
    if (isSubmitting) {
      return;
    }
    setIsModalOpen(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasSubmitted(true);
    setFormError(null);
    setSuccessMessage(null);

    const phoneError = getIndianPhoneValidationError(phoneDigits);
    if (phoneError) {
      setFormError(phoneError);
      return;
    }

    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
      setFormError('Please select a valid future date and time.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createBooking({
        plumberId: selectedPlumberId || undefined,
        serviceType,
        description: description.trim(),
        scheduledAt: parsedDate.toISOString(),
        serviceAddress: {
          recipientName: recipientName.trim(),
          phoneNumber: formatIndianPhoneE164(phoneDigits),
          streetLine1: streetLine1.trim(),
          streetLine2: streetLine2.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
      });
      setDescription('');
      setScheduledAt('');
      setHasSubmitted(false);
      setIsModalOpen(false);
      setSuccessMessage(
        `Request #${created.id.slice(-8).toUpperCase()} submitted! Wait for admin approval on your plumber service request.`,
      );
      await loadData();
    } catch (error) {
      setFormError(error instanceof ApiRequestError ? error.message : 'Unable to submit booking.');
    } finally {
      setIsSubmitting(false);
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
          title="Log in to book a plumber"
          description="Sign in to request a plumbing service, choose a verified specialist, and track booking status."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel="Log in"
          actionHref={
            preselectedPlumberId
              ? `/login?next=${encodeURIComponent(`/bookings?plumberId=${preselectedPlumberId}`)}`
              : '/login?next=/bookings'
          }
        />
      </div>
    );
  }

  if (user.role === 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Admin accounts cannot book services"
          description="Use the Admin Panel to review, approve, and assign customer service requests to verified plumbers."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel="Open Admin Bookings"
          actionHref="/admin/bookings"
        />
      </div>
    );
  }

  if (user.role === 'plumber') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          title="Plumber accounts cannot book services"
          description="You are currently signed in as a plumber. Manage your assigned jobs from the Plumber Panel, or sign in with a customer account to book a plumber."
          icon={<WrenchIcon className="h-6 w-6" />}
          actionLabel="Open Plumber Panel"
          actionHref="/plumber/dashboard"
        />
      </div>
    );
  }

  const selectedPlumberObj = plumbers.find((p) => p.id === selectedPlumberId) ?? null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Services</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          My Service Bookings
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Track all your plumber service requests, admin approval status, and contact numbers once
          approved.
        </p>
      </div>

      {successMessage ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          {successMessage}
        </div>
      ) : null}

      {/* Full-width Bookings Showcase */}
      <section className="space-y-4">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3].map((index) => (
              <div key={index} className="h-40 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={() => void loadData()} />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No service bookings yet"
            description="Click New Service Booking below to request a verified plumber."
            icon={<WrenchIcon className="h-6 w-6" />}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {bookings.map((booking) => {
              const statusMeta = getBookingStatusMeta(booking.bookingStatus);
              return (
                <article
                  key={booking.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      #{booking.id.slice(-8).toUpperCase()}
                    </span>
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">
                    {formatLabel(booking.serviceType)}
                  </h2>

                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                    <span>Scheduled: {new Date(booking.scheduledAt).toLocaleString()}</span>
                  </div>

                  {statusMeta.hint ? (
                    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                      {statusMeta.hint}
                    </p>
                  ) : null}

                  {booking.plumberPhone ? (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                      <p className="font-semibold">
                        Plumber: {booking.plumberName ?? 'Assigned'}
                      </p>
                      <a
                        href={`tel:${booking.plumberPhone}`}
                        className="mt-0.5 inline-block font-mono text-sm font-bold text-emerald-700 underline underline-offset-2"
                      >
                        {booking.plumberPhone}
                      </a>
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs">
                    <Badge tone={booking.plumberId ? 'blue' : 'neutral'}>
                      {booking.bookingStatus === 'pending'
                        ? 'Awaiting Admin Approval'
                        : booking.plumberId
                          ? `Plumber: ${booking.plumberName ?? 'Assigned'}`
                          : 'Awaiting assignment'}
                    </Badge>
                    {booking.checkoutGroupId ? <Badge tone="neutral">Linked order</Badge> : null}
                    <span className="ml-auto text-sm font-bold tabular-nums text-slate-900">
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

      {/* Bottom CTA to open the New Service Booking dialog */}
      <div className="flex justify-center border-t border-slate-200 pt-6 sm:justify-end">
        <Button type="button" variant="primary" size="lg" onClick={openBookingModal}>
          <WrenchIcon className="h-4 w-4" />
          New Service Booking
        </Button>
      </div>

      {/* New Service Booking Dialog Box (Modal) */}
      {isModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 px-4 py-6 backdrop-blur-xs"
          onClick={closeBookingModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-booking-dialog-title"
            className="animate-fade-in-up max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2
                  id="new-booking-dialog-title"
                  className="text-xl font-bold tracking-tight text-slate-900"
                >
                  New Service Booking
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Submit your request. Once Admin approves, plumber details &amp; phone number will
                  appear in your bookings.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                disabled={isSubmitting}
                onClick={closeBookingModal}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              {selectedPlumberObj ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-800">
                  Selected plumber: <strong>{selectedPlumberObj.fullName}</strong> (
                  {formatCurrency(selectedPlumberObj.hourlyRate)}/hr). Fill in the details below and
                  click <strong>Submit Booking Request</strong> to send for Admin approval.
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="plumber-select"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Plumber preference
                  </label>
                  <select
                    id="plumber-select"
                    value={selectedPlumberId}
                    onChange={(event) => setSelectedPlumberId(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="">
                      Request admin assignment (auto-assign verified plumber)
                    </option>
                    {plumbers.map((plumber) => (
                      <option key={plumber.id} value={plumber.id}>
                        {plumber.fullName} — {formatCurrency(plumber.hourlyRate)}/hr
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="service-type"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Service type *
                  </label>
                  <select
                    id="service-type"
                    value={serviceType}
                    onChange={(event) => setServiceType(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {SERVICE_TYPE_OPTIONS.map((type) => (
                      <option key={type} value={type}>
                        {formatLabel(type)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="scheduled-at"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Preferred date &amp; time *
                  </label>
                  <input
                    id="scheduled-at"
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="booking-desc"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Service description *
                  </label>
                  <textarea
                    id="booking-desc"
                    required
                    minLength={5}
                    rows={3}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe the plumbing issue or installation details..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label htmlFor="addr-name" className="block text-sm font-medium text-slate-700">
                    Contact name *
                  </label>
                  <input
                    id="addr-name"
                    type="text"
                    required
                    value={recipientName}
                    onChange={(event) => setRecipientName(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="addr-phone" className="block text-sm font-medium text-slate-700">
                    Mobile number *
                  </label>
                  <IndiaPhoneInput
                    id="addr-phone"
                    value={phoneDigits}
                    onChange={setPhoneDigits}
                    showValidationHint={hasSubmitted}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="addr-street1"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Service street address *
                  </label>
                  <input
                    id="addr-street1"
                    type="text"
                    required
                    value={streetLine1}
                    onChange={(event) => setStreetLine1(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="addr-street2"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Apartment / landmark (optional)
                  </label>
                  <input
                    id="addr-street2"
                    type="text"
                    value={streetLine2}
                    onChange={(event) => setStreetLine2(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="addr-city" className="block text-sm font-medium text-slate-700">
                    City *
                  </label>
                  <input
                    id="addr-city"
                    type="text"
                    required
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="addr-state" className="block text-sm font-medium text-slate-700">
                    State *
                  </label>
                  <input
                    id="addr-state"
                    type="text"
                    required
                    value={state}
                    onChange={(event) => setState(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="addr-zip" className="block text-sm font-medium text-slate-700">
                    Postal code *
                  </label>
                  <input
                    id="addr-zip"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(event) => setPostalCode(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="addr-country"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Country *
                  </label>
                  <input
                    id="addr-country"
                    type="text"
                    required
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={closeBookingModal}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting booking...' : 'Submit Booking Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function CustomerBookingsPage() {
  return (
    <Suspense>
      <CustomerBookingsContent />
    </Suspense>
  );
}
