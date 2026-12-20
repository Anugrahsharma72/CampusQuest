import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AvatarPicker from './AvatarPicker';
import {
  AVATARS,
  AVATAR_STORAGE_KEY,
  DEFAULT_AVATAR_ID,
  getStoredAvatarId,
  saveStoredAvatarId,
} from './avatars';
import ProfilePage from './ProfilePage';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AvatarPicker storage helpers', () => {
  it('falls back to the default avatar when storage is empty, invalid, or blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
    });
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);

    vi.stubGlobal('localStorage', {
      getItem: () => 'unknown-avatar',
      setItem: () => {},
    });
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);

    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('storage blocked');
      },
      setItem: () => {
        throw new Error('storage blocked');
      },
    });
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);
    expect(() => saveStoredAvatarId('night-coder')).not.toThrow();
  });

  it('persists valid avatar IDs and ignores invalid ones', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
    });

    saveStoredAvatarId('library-mage');
    expect(store.get(AVATAR_STORAGE_KEY)).toBe('library-mage');
    expect(getStoredAvatarId()).toBe('library-mage');

    saveStoredAvatarId('invalid-id');
    expect(store.get(AVATAR_STORAGE_KEY)).toBe('library-mage');
  });
});

describe('AvatarPicker & ProfilePage rendering', () => {
  it('renders at least 4 distinct avatars with pixelated sprite rendering and active state', () => {
    expect(AVATARS.length).toBeGreaterThanOrEqual(4);
    const html = renderToStaticMarkup(
      <AvatarPicker selectedId="chai-explorer" onSelect={() => {}} />,
    );

    for (const avatar of AVATARS) {
      expect(html).toContain(avatar.name);
    }
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('class="sprite ');
    expect(html).toContain('Active: Chai Explorer');
  });

  it('restores the saved avatar in the ProfilePage header preview badge', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === AVATAR_STORAGE_KEY ? 'night-coder' : null),
      setItem: () => {},
    });

    const html = renderToStaticMarkup(<ProfilePage role="student" />);
    expect(html).toContain('Explorer Profile');
    expect(html).toContain('Equipped Avatar');
    expect(html).toContain('Night Coder');
    expect(html).toContain('Active: Night Coder');
  });
});
