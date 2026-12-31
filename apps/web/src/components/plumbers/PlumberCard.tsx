import type { PlumberDto } from '@my-water-rule/shared';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CheckBadgeIcon, MapPinIcon, UserIcon, WrenchIcon } from '@/components/ui/Icons';
import { RatingStars } from '@/components/ui/RatingStars';
import { formatCurrency, formatLabel } from '@/lib/format';

interface PlumberCardProps {
  plumber: PlumberDto;
  canBook?: boolean;
  showReviews?: boolean;
  onViewProfile: (plumber: PlumberDto) => void;
}

export function PlumberCard({
  plumber,
  canBook = true,
  showReviews = false,
  onViewProfile,
}: PlumberCardProps) {
  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
      <div className="flex items-start gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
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

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate text-base font-semibold text-slate-900">{plumber.fullName}</h3>
            {plumber.isVerified ? (
              <span title="Verified specialist" className="text-blue-600">
                <CheckBadgeIcon className="h-4 w-4" />
              </span>
            ) : null}
            {plumber.isMaster ? <Badge tone="warning">Master</Badge> : null}
          </div>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {plumber.experienceYears} {plumber.experienceYears === 1 ? 'year' : 'years'} experience
          </p>
          {showReviews ? (
            <div className="mt-2">
              <RatingStars rating={plumber.averageRating} totalReviews={plumber.totalReviews} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {plumber.specializations.slice(0, 3).map((spec) => (
          <Badge key={spec} tone="blue">
            <WrenchIcon className="h-3 w-3" />
            {formatLabel(spec)}
          </Badge>
        ))}
        {plumber.specializations.length > 3 ? (
          <Badge tone="neutral">+{plumber.specializations.length - 3}</Badge>
        ) : null}
      </div>

      <div className="mt-3 flex items-start gap-1.5 text-xs text-slate-600">
        <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="line-clamp-2">
          {plumber.serviceAreas.length > 0
            ? plumber.serviceAreas.join(', ')
            : 'Service areas not specified'}
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Rate</p>
          <p className="text-sm font-bold tabular-nums text-slate-900">
            {formatCurrency(plumber.hourlyRate)}/hr
          </p>
        </div>
        <Badge tone={plumber.isAvailable ? 'success' : 'neutral'}>
          {plumber.isAvailable ? 'Available' : 'Unavailable'}
        </Badge>
      </div>

      <Button
        variant={canBook && plumber.isAvailable ? 'primary' : 'outline'}
        size="sm"
        className="mt-4 w-full"
        onClick={() => onViewProfile(plumber)}
      >
        {canBook && plumber.isAvailable ? 'View profile / Book' : 'View profile'}
      </Button>
    </article>
  );
}
