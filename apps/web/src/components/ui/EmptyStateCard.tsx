import type { ReactNode } from 'react';
import compass from '../../../../../assets/sprites/explorer-compass.png';
import maggi from '../../../../../assets/sprites/maggi-bowl.png';
import scroll from '../../../../../assets/sprites/quest-scroll.png';
import coin from '../../../../../assets/sprites/xp-coin.png';
import RetroButton from '../RetroButton';
import RetroCard from '../RetroCard';
import type { RetroView } from './RetroSkeleton';
import '../../styles/retro-states.css';

interface EmptyStateCopy {
  icon: string;
  title: string;
  description: string;
  actionLabel: string;
}

const emptyStatePresets: Record<RetroView, EmptyStateCopy> = {
  map: {
    icon: compass,
    title: 'No pins here',
    description:
      'Nothing on the map matches these filters. Clear one or two and the campus fills back up.',
    actionLabel: 'Reset Filters',
  },
  eats: {
    icon: maggi,
    title: 'No food spots found',
    description:
      'Even the BH-1 canteen is hiding from this search. Try a shorter word or another category.',
    actionLabel: 'Clear Search',
  },
  profile: {
    icon: scroll,
    title: 'No quests done yet',
    description:
      'Your badge shelf is empty for now. Walk up to the Main Gate or grab chai at Jhalwa to earn the first one.',
    actionLabel: 'Explore Map',
  },
  leaderboard: {
    icon: coin,
    title: 'No rankings this week',
    description: 'The board resets every Monday. Finish one quest and your name goes up first.',
    actionLabel: 'Refresh',
  },
};

type EmptyStateContent =
  | { view: RetroView; icon?: ReactNode; title?: string; description?: string }
  | { view?: undefined; icon: ReactNode; title: string; description: string };

export type EmptyStateCardProps = EmptyStateContent & {
  /** Overrides the preset's button text. */
  actionLabel?: string;
  /** The button only renders when this is set. */
  onAction?: () => void;
  className?: string;
};

export default function EmptyStateCard(props: EmptyStateCardProps) {
  const preset = props.view ? emptyStatePresets[props.view] : undefined;
  const icon = props.icon ?? preset?.icon;
  const title = props.title ?? preset?.title;
  const description = props.description ?? preset?.description;
  const actionLabel = props.actionLabel ?? preset?.actionLabel;

  return (
    <RetroCard
      as="section"
      className={['retro-empty', props.className].filter(Boolean).join(' ')}
      aria-label={title}
    >
      <span className="retro-empty-icon" aria-hidden="true">
        {typeof icon === 'string' ? <img className="sprite" src={icon} alt="" /> : icon}
      </span>
      <h3 className="retro-empty-title">{title}</h3>
      <p className="retro-empty-text">{description}</p>
      {props.onAction && actionLabel && (
        <RetroButton variant="primary" onClick={props.onAction}>
          {actionLabel}
        </RetroButton>
      )}
    </RetroCard>
  );
}
