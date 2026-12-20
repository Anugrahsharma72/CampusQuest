import { useState } from 'react';
import coin from '../../../../../assets/sprites/xp-coin.png';
import type { UserRole } from '../../components/Navbar';
import RetroCard from '../../components/RetroCard';
import AvatarPicker from './AvatarPicker';
import { getAvatarById, getStoredAvatarId, saveStoredAvatarId } from './avatars';

interface ProfilePageProps {
  role: UserRole;
}

export default function ProfilePage({ role }: ProfilePageProps) {
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(() => getStoredAvatarId());
  const activeAvatar = getAvatarById(selectedAvatarId);

  const handleAvatarSelect = (avatarId: string) => {
    setSelectedAvatarId(avatarId);
    saveStoredAvatarId(avatarId);
  };

  return (
    <section>
      <RetroCard
        as="section"
        aria-label="Explorer Profile Header"
        className="mb-6 flex flex-col gap-4 bg-sky sm:p-8 md:flex-row md:items-center md:justify-between md:gap-6"
      >
        <div className="flex w-full min-w-0 items-center gap-4 md:flex-1 md:gap-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center border-3 border-pixel bg-card p-1.5 shadow-[3px_3px_var(--pixel)] sm:h-20 sm:w-20">
            <img
              className="sprite h-12 w-12 sm:h-16 sm:w-16"
              src={activeAvatar.src}
              alt={`${activeAvatar.name} avatar`}
              width={16}
              height={16}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm sm:text-xl">Explorer Profile</h2>
            <p className="mt-2 max-w-prose font-medium">
              Keep track of the places you discover and the food spots you want to revisit.
            </p>
          </div>
        </div>

        <div
          data-testid="profile-avatar-badge"
          className="flex w-full shrink-0 items-center gap-3 border-3 border-pixel bg-card px-3 py-2 shadow-[3px_3px_var(--pixel)] sm:w-auto"
        >
          <img
            className="sprite h-8 w-8 shrink-0"
            src={activeAvatar.src}
            alt=""
            aria-hidden="true"
            width={16}
            height={16}
          />
          <div className="min-w-0">
            <span className="block font-pixel text-[9px] uppercase text-open-green">
              Equipped Avatar
            </span>
            <span className="mt-0.5 block text-sm font-bold text-ink">
              {activeAvatar.name}
            </span>
          </div>
        </div>
      </RetroCard>

      <p className="section-title capitalize">{role}</p>

      <AvatarPicker selectedId={selectedAvatarId} onSelect={handleAvatarSelect} />

      <RetroCard className="flex flex-wrap items-center gap-5">
        <img className="sprite w-16" src={coin} alt="" />
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="text-gold-xp">Quest XP</h3>
          <p className="mt-2 text-muted">Your first completed quest will show up here.</p>
        </div>
      </RetroCard>
    </section>
  );
}
