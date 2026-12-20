import { useRef, type KeyboardEvent } from 'react';
import RetroCard from '../../components/RetroCard';
import { playSfx } from '../../lib/audio';
import { AVATARS, getAvatarById } from './avatars';

interface AvatarPickerProps {
  selectedId: string;
  onSelect: (avatarId: string) => void;
}

export default function AvatarPicker({ selectedId, onSelect }: AvatarPickerProps) {
  const activeAvatar = getAvatarById(selectedId);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleSelect = (avatarId: string) => {
    if (avatarId === activeAvatar.id) return;
    playSfx('click');
    onSelect(avatarId);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % AVATARS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + AVATARS.length) % AVATARS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = AVATARS.length - 1;
    }

    if (nextIndex !== null) {
      const targetAvatar = AVATARS[nextIndex];
      if (!targetAvatar) return;
      event.preventDefault();
      buttonRefs.current[nextIndex]?.focus();
      handleSelect(targetAvatar.id);
    }
  };

  return (
    <RetroCard as="section" aria-labelledby="avatar-picker-heading" className="mb-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id="avatar-picker-heading" className="text-ink">
            Choose Your Avatar
          </h3>
          <p className="mt-1 text-sm text-muted">
            Pick an 8-bit character for your explorer card. Saved automatically on this device.
          </p>
        </div>
        <span className="badge text-open-green">Active: {activeAvatar.name}</span>
      </div>

      <div
        role="radiogroup"
        aria-label="Campus starter avatars"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {AVATARS.map((avatar, index) => {
          const isSelected = avatar.id === activeAvatar.id;
          return (
            <button
              key={avatar.id}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelect(avatar.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={[
                'group flex cursor-pointer flex-col items-center gap-2 border-3 p-3 text-center transition-transform',
                'focus-visible:outline-3 focus-visible:outline-offset-2',
                isSelected
                  ? 'border-[var(--open-green)] bg-[color-mix(in_srgb,var(--sunlight)_26%,var(--card))] shadow-[4px_4px_var(--pixel)]'
                  : 'border-pixel bg-surface hover:-translate-y-0.5 hover:bg-card',
              ].join(' ')}
            >
              <div
                className={[
                  'flex h-16 w-16 items-center justify-center border-2 p-1.5',
                  isSelected ? 'border-[var(--open-green)] bg-card' : 'border-pixel/40 bg-card',
                ].join(' ')}
              >
                <img
                  src={avatar.src}
                  alt={avatar.name}
                  width={16}
                  height={16}
                  className="sprite h-12 w-12"
                />
              </div>

              <span className="font-pixel text-[10px] leading-snug text-ink">{avatar.name}</span>
              <span className="text-xs font-medium text-muted">{avatar.roleTag}</span>

              {isSelected ? (
                <span className="badge mt-auto w-full text-open-green">Equipped</span>
              ) : (
                <span className="mt-auto text-[11px] font-semibold text-muted">Select</span>
              )}
            </button>
          );
        })}
      </div>
    </RetroCard>
  );
}
