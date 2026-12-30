import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  size?: number;
  className?: string;
  showValue?: boolean;
  valueClassName?: string;
}

/**
 * Renders 5 stars with exact fractional fill (e.g. 4.6, 4.8, 4.9, 5.0).
 */
export default function StarRating({
  value,
  size = 14,
  className = '',
  showValue = false,
  valueClassName = 'ml-1 text-[11px] font-black tabular-nums text-slate-800 dark:text-slate-100',
}: StarRatingProps) {
  const clamped = Math.max(0, Math.min(5, value));

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => {
        const fillPercent = Math.round(Math.max(0, Math.min(1, clamped - i)) * 100);
        return (
          <span
            key={i}
            className="relative inline-flex shrink-0"
            style={{ width: size, height: size }}
            aria-hidden="true"
          >
            <Star
              size={size}
              className="text-slate-300 dark:text-slate-700"
              strokeWidth={1.75}
            />
            {fillPercent > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star
                  size={size}
                  className="fill-amber-400 text-amber-400"
                  strokeWidth={1.75}
                />
              </span>
            )}
          </span>
        );
      })}
      {showValue && <span className={valueClassName}>{clamped.toFixed(1)}</span>}
    </span>
  );
}
