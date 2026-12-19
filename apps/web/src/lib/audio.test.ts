import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const howler = vi.hoisted(() => ({
  created: [] as { src: string[]; volume: number }[],
  play: vi.fn(),
  mute: vi.fn(),
}));

vi.mock('howler', () => ({
  Howl: class {
    constructor(options: { src: string[]; volume: number }) {
      howler.created.push(options);
    }
    play = howler.play;
  },
  Howler: { mute: howler.mute },
}));

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

// A fresh copy of the module, the way a page reload would load it.
async function loadAudio() {
  vi.resetModules();
  return import('./audio');
}

beforeEach(() => {
  howler.created.length = 0;
  howler.play.mockClear();
  howler.mute.mockClear();
  vi.stubGlobal('window', {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mute preference', () => {
  it('starts unmuted when nothing is stored', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const audio = await loadAudio();
    expect(audio.isMuted()).toBe(false);
  });

  it('keeps the mute choice across a reload', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    (await loadAudio()).setMuted(true);
    expect(storage.getItem('campusquest-muted')).toBe('true');

    expect((await loadAudio()).isMuted()).toBe(true);
  });

  it('still mutes for this tab when storage is blocked', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    });
    const audio = await loadAudio();
    expect(audio.isMuted()).toBe(false);
    expect(() => audio.setMuted(true)).not.toThrow();
    expect(audio.isMuted()).toBe(true);
  });
});

describe('playSfx', () => {
  it('plays the sound at its levelled volume and reuses it', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const audio = await loadAudio();
    audio.playSfx('click');
    audio.playSfx('click');

    expect(howler.created).toHaveLength(1);
    expect(howler.created[0]?.src[0]).toMatch(/menu-select\.ogg/);
    expect(howler.created[0]?.volume).toBe(0.35);
    expect(howler.play).toHaveBeenCalledTimes(2);
  });

  it('stays silent and loads nothing while muted', async () => {
    vi.stubGlobal('localStorage', memoryStorage({ 'campusquest-muted': 'true' }));
    const audio = await loadAudio();
    audio.playSfx('badge-unlock');
    expect(howler.created).toHaveLength(0);
  });

  it('leaves Howler alone until a sound has played', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const audio = await loadAudio();
    audio.setMuted(true);
    expect(howler.mute).not.toHaveBeenCalled();

    audio.setMuted(false);
    audio.playSfx('coin');
    audio.setMuted(true);
    expect(howler.mute).toHaveBeenCalledWith(true);
  });

  it('does nothing outside the browser', async () => {
    vi.unstubAllGlobals();
    const audio = await loadAudio();
    expect(() => audio.playSfx('click')).not.toThrow();
    expect(howler.created).toHaveLength(0);
  });
});
