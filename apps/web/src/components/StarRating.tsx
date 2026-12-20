import { useId, useState } from 'react';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

function PixelStar({ fill, size }: { fill: number; size: number }) {
  const clipId = useId();

  const shape =
    'M8 1H12V5H14V7H19V10H17V12H15V14H16V19H13V17H11V16H9V17H7V19H4V14H5V12H3V10H1V7H6V5H8Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={shape} />
        </clipPath>
      </defs>

      <path d={shape} fill="var(--card)" />

      <rect
        x="1"
        y="0"
        width={18 * fill}
        height="20"
        fill="var(--gold-xp)"
        clipPath={`url(#${clipId})`}
      />

      <path d={shape} fill="none" stroke="var(--pixel)" strokeWidth="1" />
    </svg>
  );
}

export default function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 'md',
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const groupId = useId();

  const stars = [1, 2, 3, 4, 5];

  const sizes = {
    sm: 18,
    md: 26,
    lg: 36,
  };

  const rating = Number.isFinite(value) ? Math.max(0, Math.min(5, value)) : 0;

  const displayValue = hoverRating ?? rating;

  if (readOnly || !onChange) {
    return (
      <div
        className="inline-flex items-center gap-1"
        role="img"
        aria-label={`${rating} out of 5 stars`}
      >
        {stars.map((star) => (
          <PixelStar
            key={star}
            fill={Math.max(0, Math.min(1, rating - star + 1))}
            size={sizes[size]}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Your rating"
      className="inline-flex items-center gap-1"
      onPointerLeave={() => setHoverRating(null)}
      onKeyDown={() => setHoverRating(null)}
    >
      {stars.map((star) => (
        <div key={star} className="relative">
          <input
            id={`${groupId}-${star}`}
            name={groupId}
            type="radio"
            value={star}
            checked={rating === star}
            onChange={() => onChange(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            className="sr-only peer"
          />

          <label
            htmlFor={`${groupId}-${star}`}
            className="inline-flex h-11 w-11 cursor-pointer
              items-center justify-center
              peer-focus-visible:outline-2
              peer-focus-visible:outline-offset-2
              peer-focus-visible:[outline-color:var(--focus)]"
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') {
                setHoverRating(star);
              }
            }}
          >
            <PixelStar
              fill={Math.max(0, Math.min(1, displayValue - star + 1))}
              size={sizes[size]}
            />
          </label>
        </div>
      ))}
    </div>
  );
}
