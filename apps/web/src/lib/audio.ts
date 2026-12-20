import { Howl, Howler } from 'howler';
import badgeUnlock from '../../../../assets/audio/YuvrajGotra/badge-unlock.ogg';
import click from '../../../../assets/audio/IntellectDaksh/menu-select.ogg';
import coin from '../../../../assets/audio/epsilon-rbtcs/coin-collect.mp3';
import error from '../../../../assets/audio/bamanjaynil/error-buzz.wav';
import dialogueBlip from '../../../../assets/audio/bamanjaynil/ui-hover.wav';
import questComplete from '../../../../assets/audio/bamanjaynil/quest-unlock.wav';
import hit from '../../../../assets/audio/Aarav471471/hit-damage.wav';
import jump from '../../../../assets/audio/PRAVIN-952006/jump.mp3';
import levelUp from '../../../../assets/audio/epsilon-rbtcs/level-up.mp3';
import powerUp from '../../../../assets/audio/UtkarshCodecom/power-up.wav';
import success from '../../../../assets/audio/epsilon-rbtcs/success-chime.mp3';

// The files come from different contributors' packs and some are much louder than others, so each
// volume brings its sound to roughly the same level (mean loudness measured with ffmpeg volumedetect).
const SOUNDS = {
  click: { src: click, volume: 0.35 },
  'dialogue-blip': { src: dialogueBlip, volume: 0.77 },
  'quest-complete': { src: questComplete, volume: 0.56 },
  'badge-unlock': { src: badgeUnlock, volume: 1 },
  'level-up': { src: levelUp, volume: 1 },
  coin: { src: coin, volume: 1 },
  success: { src: success, volume: 0.83 },
  error: { src: error, volume: 0.35 },
  jump: { src: jump, volume: 0.25 },
  hit: { src: hit, volume: 1 },
  'power-up': { src: powerUp, volume: 0.32 },
} satisfies Record<string, { src: string; volume: number }>;

export type SoundName = keyof typeof SOUNDS;

const STORAGE_KEY = 'campusquest-muted';
const howls = new Map<SoundName, Howl>();
let muted: boolean | undefined;

export function isMuted(): boolean {
  if (muted === undefined) {
    try {
      muted = localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      // No storage (blocked, or not in a browser): start with sound on.
      muted = false;
    }
  }
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    // Storage can be blocked. The choice still holds until the tab is closed.
  }
  // Only reach Howler once a sound exists. Its first call creates the AudioContext, and browsers
  // warn about one created before the user has interacted with the page.
  if (howls.size > 0) Howler.mute(next);
}

export function playSfx(name: SoundName): void {
  if (isMuted() || typeof window === 'undefined') return;
  try {
    let howl = howls.get(name);
    if (!howl) {
      // Created on first use, which is always inside a click, so the AudioContext is allowed to
      // start. If it is still locked, Howler holds the sound until the next interaction.
      howl = new Howl({ src: [SOUNDS[name].src], volume: SOUNDS[name].volume });
      howls.set(name, howl);
    }
    howl.play();
  } catch {
    // A sound effect must never break the UI.
  }
}
