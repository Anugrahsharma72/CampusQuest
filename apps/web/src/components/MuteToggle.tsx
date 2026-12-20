import { useState } from 'react';
import { isMuted, playSfx, setMuted } from '../lib/audio';
import PixelIcon from './PixelIcon';
import RetroButton from './RetroButton';

export default function MuteToggle() {
  const [muted, setMutedState] = useState(isMuted);

  function toggle() {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    // Unmuting answers with a click, so the user hears straight away that sound is back.
    if (!next) playSfx('click');
  }

  return (
    <RetroButton
      aria-label="Mute sound effects"
      aria-pressed={muted}
      title={muted ? 'Turn sound on' : 'Mute sound'}
      className="aspect-square p-0 text-gold-xp"
      onClick={toggle}
    >
      <PixelIcon name={muted ? 'mute' : 'sound'} />
    </RetroButton>
  );
}
