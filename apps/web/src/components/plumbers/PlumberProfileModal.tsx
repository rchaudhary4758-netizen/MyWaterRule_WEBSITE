'use client';

import type { PlumberDto } from '@my-water-rule/shared';

import { Badge } from '@/components/ui/Badge';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CheckBadgeIcon, CloseIcon, MapPinIcon, UserIcon } from '@/components/ui/Icons';
import { RatingStars } from '@/components/ui/RatingStars';
import { formatCurrency, formatLabel } from '@/lib/format';

interface PlumberProfileModalProps {
  plumber: PlumberDto | null;
  isAuthenticated: boolean;
  userRole?: string | null;
  onClose: () => void;
}

export function PlumberProfileModal({
  plumber,
  isAuthenticated,
  userRole,
  onClose,
}: PlumberProfileModalProps) {
  if (!plumber) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plumber-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
              {plumber.profileImageUrl ? (
                <img
                  src={plumber.profileImageUrl}
                  alt={plumber.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <UserIcon className="h-7 w-7" />
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 id="plumber-modal-title" className="text-lg font-semibold text-slate-900">
                  {plumber.fullName}
                </h2>
                {plumber.isVerified ? (
                  <CheckBadgeIcon className="h-4.5 w-4.5 text-blue-600" />
                ) : null}
              </div>
              <p className="text-sm text-slate-500">
                {plumber.experienceYears} years experience &middot;{' '}
                {formatCurrency(plumber.hourlyRate)}/hr
              </p>
              {userRole === 'admin' ? (
                <RatingStars
                  rating={plumber.averageRating}
                  totalReviews={plumber.totalReviews}
                  className="mt-1.5"
                />
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">About</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">
              {plumber.bio || 'No biography has been added yet.'}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Specializations
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {plumber.specializations.length > 0 ? (
                plumber.specializations.map((spec) => (
                  <Badge key={spec} tone="blue">
                    {formatLabel(spec)}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-slate-500">None listed</span>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Service Areas
            </h3>
            <div className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-700">
              <MapPinIcon className="h-4 w-4 text-slate-400" />
              <span>
                {plumber.serviceAreas.length > 0
                  ? plumber.serviceAreas.join(', ')
                  : 'Not specified'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
          {userRole === 'plumber' ? (
            <p className="mr-auto text-xs text-slate-500">
              Plumber accounts cannot book services.
            </p>
          ) : userRole === 'admin' ? (
            <p className="mr-auto text-xs text-slate-500">
              Admin accounts manage plumbers instead of booking.
            </p>
          ) : null}
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {isAuthenticated ? (
            userRole === 'admin' ? (
              <ButtonLink href="/admin/plumbers" variant="primary">
                Manage in Admin Panel
              </ButtonLink>
            ) : userRole === 'plumber' ? (
              <ButtonLink href="/plumber/dashboard" variant="primary">
                Open Plumber Panel
              </ButtonLink>
            ) : plumber.isAvailable && plumber.isVerified ? (
              <ButtonLink
                href={`/bookings?plumberId=${encodeURIComponent(plumber.id)}`}
                variant="primary"
              >
                Book Plumber
              </ButtonLink>
            ) : (
              <Button disabled>
                {!plumber.isVerified ? 'Pending verification' : 'Currently unavailable'}
              </Button>
            )
          ) : (
            <ButtonLink
              href={`/login?next=${encodeURIComponent(`/bookings?plumberId=${plumber.id}`)}`}
              variant="primary"
            >
              Log in to book
            </ButtonLink>
          )}
        </div>
      </div>
    </div>
  );
}
