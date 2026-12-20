import campusKnight from '../../../../../assets/sprites/avatars/campus-knight.png';
import chaiExplorer from '../../../../../assets/sprites/avatars/chai-explorer.png';
import hostelScholar from '../../../../../assets/sprites/avatars/hostel-scholar.png';
import libraryMage from '../../../../../assets/sprites/avatars/library-mage.png';
import nightCoder from '../../../../../assets/sprites/avatars/night-coder.png';
import sportsCaptain from '../../../../../assets/sprites/avatars/sports-captain.png';

export const AVATAR_STORAGE_KEY = 'campusquest-avatar';

export interface AvatarOption {
  id: string;
  name: string;
  roleTag: string;
  src: string;
}

const DEFAULT_AVATAR: AvatarOption = {
  id: 'hostel-scholar',
  name: 'Hostel Scholar',
  roleTag: 'All-Rounder',
  src: hostelScholar,
};

export const AVATARS: readonly AvatarOption[] = [
  DEFAULT_AVATAR,
  {
    id: 'night-coder',
    name: 'Night Coder',
    roleTag: 'Lab Owl',
    src: nightCoder,
  },
  {
    id: 'chai-explorer',
    name: 'Chai Explorer',
    roleTag: 'Jhalwa Scout',
    src: chaiExplorer,
  },
  {
    id: 'sports-captain',
    name: 'Sports Captain',
    roleTag: 'Grounds Lead',
    src: sportsCaptain,
  },
  {
    id: 'library-mage',
    name: 'Library Mage',
    roleTag: 'Notes Keeper',
    src: libraryMage,
  },
  {
    id: 'campus-knight',
    name: 'Campus Knight',
    roleTag: 'Gate Guard',
    src: campusKnight,
  },
];

export const DEFAULT_AVATAR_ID = DEFAULT_AVATAR.id;

export function isValidAvatarId(id: string | null | undefined): id is string {
  return typeof id === 'string' && AVATARS.some((avatar) => avatar.id === id);
}

export function getAvatarById(id: string | null | undefined): AvatarOption {
  return AVATARS.find((avatar) => avatar.id === id) ?? DEFAULT_AVATAR;
}

export function getStoredAvatarId(): string {
  try {
    const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
    return isValidAvatarId(saved) ? saved : DEFAULT_AVATAR_ID;
  } catch {
    return DEFAULT_AVATAR_ID;
  }
}

export function saveStoredAvatarId(avatarId: string): void {
  if (!isValidAvatarId(avatarId)) return;
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, avatarId);
  } catch {
    // Ignore storage errors (private mode or blocked storage); selection remains active in memory.
  }
}
