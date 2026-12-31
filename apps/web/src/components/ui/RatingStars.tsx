import { StarIcon } from './Icons';

interface RatingStarsProps {
  rating: number;
  totalReviews?: number;
  className?: string;
}

export function RatingStars({ rating, totalReviews, className = '' }: RatingStarsProps) {
  const safeRating = Math.max(0, Math.min(5, rating));
  const rounded = Math.round(safeRating);

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <div className="flex items-center text-amber-500" aria-label={`Rated ${safeRating} out of 5`}>
        {[1, 2, 3, 4, 5].map((starIndex) => (
          <StarIcon key={starIndex} filled={starIndex <= rounded} className="h-3.5 w-3.5" />
        ))}
      </div>
      <span className="text-xs font-semibold tabular-nums text-slate-800">
        {safeRating.toFixed(1)}
      </span>
      {totalReviews !== undefined ? (
        <span className="text-xs tabular-nums text-slate-500">({totalReviews})</span>
      ) : null}
    </div>
  );
}
