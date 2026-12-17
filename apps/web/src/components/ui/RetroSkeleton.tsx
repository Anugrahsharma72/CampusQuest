import type { CSSProperties, ReactNode } from 'react';
import '../../styles/retro-states.css';

export type RetroView = 'map' | 'eats' | 'profile' | 'leaderboard';

type Size = number | string;
const toLength = (size: Size) => (typeof size === 'number' ? `${size}rem` : size);

export function SkeletonLine({
  width = '100%',
  size = 'md',
}: {
  width?: Size;
  size?: 'sm' | 'md' | 'lg';
}) {
  return (
    <span
      className={`retro-skeleton-block retro-skeleton-line is-${size}`}
      style={{ width: toLength(width) }}
    />
  );
}

export function SkeletonPill({ width = 4.5 }: { width?: Size }) {
  return (
    <span className="retro-skeleton-block retro-skeleton-pill" style={{ width: toLength(width) }} />
  );
}

export function SkeletonBox({ size = 4, className }: { size?: Size; className?: string }) {
  return (
    <span
      className={['retro-skeleton-block retro-skeleton-box', className].filter(Boolean).join(' ')}
      style={{ '--size': toLength(size) } as CSSProperties}
    />
  );
}

export function SkeletonCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={['retro-card retro-skeleton-card', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

function MapSkeleton() {
  return (
    <div className="retro-skeleton-map">
      <SkeletonCard className="retro-skeleton-map-canvas">
        <div className="retro-skeleton-map-loader">
          <span className="retro-skeleton-map-label">Loading map</span>
          <span className="retro-skeleton-progress">
            <span />
          </span>
        </div>
        <div className="retro-skeleton-map-controls">
          <SkeletonBox size={2.75} />
          <SkeletonBox size={2.75} />
          <SkeletonBox size={2.75} />
        </div>
      </SkeletonCard>
      <div className="retro-skeleton-chips">
        <SkeletonPill width={5.5} />
        <SkeletonPill width={4} />
        <SkeletonPill width={6.5} />
        <SkeletonPill width={4.5} />
      </div>
    </div>
  );
}

function PlaceCardSkeleton() {
  return (
    <SkeletonCard className="retro-skeleton-place">
      <SkeletonBox size={4.5} className="retro-skeleton-place-art" />
      <div className="retro-skeleton-stack">
        <div className="retro-skeleton-row">
          <SkeletonPill width={3.5} />
          <SkeletonLine width={3} size="sm" />
        </div>
        <SkeletonLine width="85%" size="lg" />
        <div className="retro-skeleton-row">
          <SkeletonLine width="40%" size="sm" />
          <SkeletonLine width={3.5} size="sm" />
        </div>
      </div>
    </SkeletonCard>
  );
}

function EatsSkeleton({ count }: { count: number }) {
  return (
    <ul className="retro-skeleton-grid">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <PlaceCardSkeleton />
        </li>
      ))}
    </ul>
  );
}

function ProfileSkeleton({ count }: { count: number }) {
  return (
    <div className="retro-skeleton-stack is-roomy">
      <SkeletonCard className="retro-skeleton-profile-head">
        <SkeletonBox size={5} />
        <div className="retro-skeleton-stack">
          <SkeletonLine width="55%" size="lg" />
          <SkeletonLine width="35%" size="sm" />
          <span className="retro-skeleton-xp">
            {Array.from({ length: 10 }, (_, index) => (
              <span key={index} />
            ))}
          </span>
        </div>
      </SkeletonCard>
      <div className="retro-skeleton-badges">
        {Array.from({ length: count }, (_, index) => (
          <SkeletonCard key={index} className="retro-skeleton-badge">
            <SkeletonBox size={3} />
            <SkeletonLine width="70%" size="sm" />
          </SkeletonCard>
        ))}
      </div>
    </div>
  );
}

function LeaderboardSkeleton({ count }: { count: number }) {
  return (
    <ol className="retro-skeleton-stack">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <SkeletonCard className="retro-skeleton-rank-row">
            <span className="retro-skeleton-rank" data-rank={index < 3 ? index + 1 : undefined} />
            <SkeletonBox size={2.5} />
            <SkeletonLine width={`${70 - ((index * 13) % 30)}%`} />
            <SkeletonLine width={4} size="sm" />
          </SkeletonCard>
        </li>
      ))}
    </ol>
  );
}

const loadingText: Record<RetroView, string> = {
  map: 'Loading the campus map',
  eats: 'Loading food spots',
  profile: 'Loading your profile',
  leaderboard: 'Loading the leaderboard',
};

const defaultCount: Record<RetroView, number> = { map: 0, eats: 4, profile: 6, leaderboard: 6 };

export interface RetroSkeletonProps {
  view: RetroView;
  /** Number of cards, badges or rows. Ignored for the map. */
  count?: number;
  /** Text read out by screen readers. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Loading placeholder for a whole view: `<RetroSkeleton view="eats" />`. */
export default function RetroSkeleton({
  view,
  count,
  label,
  className,
  style,
}: RetroSkeletonProps) {
  const items = count ?? defaultCount[view];

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={['retro-skeleton', className].filter(Boolean).join(' ')}
      style={style}
    >
      <span className="sr-only">{label ?? `${loadingText[view]}…`}</span>
      <div aria-hidden="true">
        {view === 'map' && <MapSkeleton />}
        {view === 'eats' && <EatsSkeleton count={items} />}
        {view === 'profile' && <ProfileSkeleton count={items} />}
        {view === 'leaderboard' && <LeaderboardSkeleton count={items} />}
      </div>
    </div>
  );
}
