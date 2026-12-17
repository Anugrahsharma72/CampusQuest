import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EmptyStateCard from './EmptyStateCard';
import RetroSkeleton, { type RetroView } from './RetroSkeleton';

const views: RetroView[] = ['map', 'eats', 'profile', 'leaderboard'];
const noop = () => {};

describe('RetroSkeleton', () => {
  it.each(views)('announces the %s view as loading', (view) => {
    const html = renderToStaticMarkup(<RetroSkeleton view={view} />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<span class="sr-only">Loading [^<]+…<\/span>/);
  });

  it('hides the placeholder shapes from screen readers', () => {
    const html = renderToStaticMarkup(<RetroSkeleton view="eats" />);
    expect(html).toContain('<div aria-hidden="true">');
  });

  it('renders the requested number of place cards and leaderboard rows', () => {
    const eats = renderToStaticMarkup(<RetroSkeleton view="eats" count={3} />);
    const board = renderToStaticMarkup(<RetroSkeleton view="leaderboard" count={8} />);
    expect(eats.match(/retro-skeleton-place"/g)).toHaveLength(3);
    expect(board.match(/retro-skeleton-rank-row/g)).toHaveLength(8);
  });

  it('marks the top three leaderboard slots', () => {
    const html = renderToStaticMarkup(<RetroSkeleton view="leaderboard" />);
    expect(html.match(/data-rank="\d"/g)).toEqual([
      'data-rank="1"',
      'data-rank="2"',
      'data-rank="3"',
    ]);
  });

  it('accepts a custom screen reader label', () => {
    const html = renderToStaticMarkup(<RetroSkeleton view="map" label="Finding hostels…" />);
    expect(html).toContain('<span class="sr-only">Finding hostels…</span>');
  });
});

describe('EmptyStateCard', () => {
  it.each(views)('has campus copy and a button for the %s view', (view) => {
    const html = renderToStaticMarkup(<EmptyStateCard view={view} onAction={noop} />);
    expect(html).toContain('nes-container');
    expect(html).toMatch(/<h3 class="retro-empty-title">[^<]+<\/h3>/);
    expect(html).toContain('nes-btn');
  });

  it('leaves the button out when there is nothing to do', () => {
    const html = renderToStaticMarkup(<EmptyStateCard view="leaderboard" />);
    expect(html).not.toContain('<button');
  });

  it('lets a preset be reworded', () => {
    const html = renderToStaticMarkup(
      <EmptyStateCard view="eats" title="Kitchen closed" actionLabel="Show all" onAction={noop} />,
    );
    expect(html).toContain('Kitchen closed');
    expect(html).toContain('Show all');
    expect(html).toContain('Even the BH-1 canteen');
  });

  it('works without a preset', () => {
    const html = renderToStaticMarkup(
      <EmptyStateCard icon={<span>?</span>} title="Lost" description="Nothing here yet." />,
    );
    expect(html).toContain('aria-label="Lost"');
    expect(html).toContain('<span>?</span>');
    expect(html).toContain('Nothing here yet.');
  });
});
