import React from 'react';
import { Star } from 'lucide-react';

interface RatingStarsProps {
  rating: number;
  count?: number;
  size?: 'sm' | 'md';
}

export const RatingStars: React.FC<RatingStarsProps> = ({ rating, count, size = 'sm' }) => {
  const iconClass = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const rounded = Math.round(rating * 2) / 2;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center text-[#FF9F43]" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.floor(rounded);
          const half = !filled && star - 0.5 === rounded;
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled
                  ? 'fill-[#FF9F43] text-[#FF9F43]'
                  : half
                    ? 'fill-[#FF9F43]/50 text-[#FF9F43]'
                    : 'fill-[#E8E5FA] dark:fill-[#2A3556] text-[#D8D3F5] dark:text-[#2A3556]'
              }`}
            />
          );
        })}
      </div>
      {count !== undefined && (
        <span className="text-xs text-neutral-500 dark:text-slate-400 font-medium">
          {rating.toFixed(1)} ({count.toLocaleString('en-IN')})
        </span>
      )}
    </div>
  );
};
