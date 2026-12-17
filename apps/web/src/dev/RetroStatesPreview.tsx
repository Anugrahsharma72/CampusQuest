import { useState } from 'react';
import EmptyStateCard from '../components/ui/EmptyStateCard';
import RetroSkeleton, { type RetroView } from '../components/ui/RetroSkeleton';
import '../index.css';

const views: { id: RetroView; name: string }[] = [
  { id: 'map', name: 'Map' },
  { id: 'eats', name: 'Eats' },
  { id: 'profile', name: 'Profile' },
  { id: 'leaderboard', name: 'Leaderboard' },
];

type Mode = 'loading' | 'empty';

export default function RetroStatesPreview() {
  const [mode, setMode] = useState<Mode>('loading');
  const [night, setNight] = useState(document.documentElement.dataset.theme === 'night');

  const toggleTheme = () => {
    document.documentElement.dataset.theme = night ? 'day' : 'night';
    setNight(!night);
  };

  return (
    <main className="shell py-8">
      <h1 className="text-base sm:text-xl">Retro loading &amp; empty states</h1>
      <p className="mt-2 text-muted">
        Preview of <code>RetroSkeleton</code> and <code>EmptyStateCard</code> for every view.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(['loading', 'empty'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            className="min-h-11 cursor-pointer border-2 border-pixel bg-card px-4 font-bold capitalize aria-pressed:bg-ink aria-pressed:text-card"
            onClick={() => setMode(option)}
          >
            {option}
          </button>
        ))}
        <button
          type="button"
          className="min-h-11 cursor-pointer border-2 border-pixel bg-card px-4 font-bold"
          onClick={toggleTheme}
        >
          {night ? 'Day mode' : 'Night mode'}
        </button>
      </div>

      {views.map((view) => (
        <section key={view.id} aria-label={view.name}>
          <p className="section-title">{view.name}</p>
          {mode === 'loading' ? (
            <RetroSkeleton view={view.id} />
          ) : (
            <EmptyStateCard view={view.id} onAction={() => setMode('loading')} />
          )}
        </section>
      ))}
    </main>
  );
}
