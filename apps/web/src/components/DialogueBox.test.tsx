import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogueBox, type DialogueBoxProps } from './DialogueBox';

const baseProps: DialogueBoxProps = {
  speakerName: 'Mira the Cartographer',
  portraitUrl: '/npcs/mira.png',
  lines: ['Well met, traveller.', 'The old lighthouse? Aye, I know it.'],
  choices: [
    { label: 'Tell me more', onSelect: vi.fn() },
    { label: 'Farewell', onSelect: vi.fn() },
  ],
  onClose: vi.fn(),
  typewriterSpeedMs: 10,
};

function renderBox(overrides: Partial<DialogueBoxProps> = {}) {
  const props = { ...baseProps, ...overrides };
  return { props, ...render(<DialogueBox {...props} />) };
}

/** Click the dialogue text (not a button) to skip / advance. */
function clickDialogue() {
  fireEvent.click(screen.getByTestId('dialogue-text'));
}

/** Skip through every line so the choices and quick actions appear. */
function finishAllLines() {
  clickDialogue(); // finish line 1
  clickDialogue(); // advance to line 2
  clickDialogue(); // finish line 2
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.style.overflow = '';
});

describe('DialogueBox rendering', () => {
  it('renders the speaker, portrait and dialog semantics', () => {
    renderBox();
    expect(screen.getByTestId('dialogue-speaker').textContent).toBe(
      'Mira the Cartographer',
    );
    const portrait = screen.getByTestId('dialogue-portrait') as HTMLImageElement;
    expect(portrait.getAttribute('src')).toBe('/npcs/mira.png');
    expect(portrait.alt).toBe('Mira the Cartographer portrait');
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Mira the Cartographer dialogue');
  });

  it('renders nothing when isOpen is false', () => {
    renderBox({ isOpen: false });
    expect(screen.queryByTestId('dialogue-box')).toBeNull();
  });

  it('falls back to initials without a portrait, and if the image fails', () => {
    const { rerender, props } = renderBox({ portraitUrl: undefined });
    expect(screen.queryByTestId('dialogue-portrait')).toBeNull();
    expect(screen.getByTestId('dialogue-box').textContent).toContain('MT');

    rerender(<DialogueBox {...props} portraitUrl="/npcs/missing.png" />);
    fireEvent.error(screen.getByTestId('dialogue-portrait'));
    expect(screen.queryByTestId('dialogue-portrait')).toBeNull();
    expect(screen.getByTestId('dialogue-box').textContent).toContain('MT');
  });

  it('focuses the box on open and locks body scroll until unmount', () => {
    const { unmount } = renderBox();
    expect(document.activeElement).toBe(screen.getByTestId('dialogue-box'));
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('DialogueBox typewriter', () => {
  it('types the active line character by character', () => {
    renderBox({ lines: ['Hello'] });
    const text = screen.getByTestId('dialogue-text');
    expect(text.textContent).toContain('▌');
    act(() => vi.advanceTimersByTime(30));
    expect(text.textContent).toBe('Hel▌');
    act(() => vi.advanceTimersByTime(20));
    expect(text.textContent).toBe('Hello');
  });

  it('honours typewriterSpeedMs', () => {
    renderBox({ lines: ['Hello'], typewriterSpeedMs: 100 });
    act(() => vi.advanceTimersByTime(100));
    expect(screen.getByTestId('dialogue-text').textContent).toBe('H▌');
  });

  it('shows the full line immediately with prefers-reduced-motion', () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
    try {
      renderBox({ lines: ['No typing animation'] });
      act(() => vi.advanceTimersByTime(0));
      expect(screen.getByTestId('dialogue-text').textContent).toBe(
        'No typing animation',
      );
    } finally {
      window.matchMedia = original;
    }
  });

  it('restarts from the first line when the script changes', () => {
    const { rerender, props } = renderBox();
    finishAllLines();
    expect(screen.getByTestId('dialogue-text').textContent).toBe(
      'The old lighthouse? Aye, I know it.',
    );
    rerender(<DialogueBox {...props} lines={['A brand new script.']} />);
    clickDialogue(); // skip the typing of the new first line
    expect(screen.getByTestId('dialogue-text').textContent).toBe(
      'A brand new script.',
    );
  });
});

describe('DialogueBox advancing and closing', () => {
  it('click finishes the current line, then advances to the next', () => {
    renderBox();
    const text = screen.getByTestId('dialogue-text');
    clickDialogue();
    expect(text.textContent).toBe('Well met, traveller.');
    clickDialogue();
    act(() => vi.advanceTimersByTime(10_000));
    expect(text.textContent).toBe('The old lighthouse? Aye, I know it.');
  });

  it('Space and Enter skip, then advance', () => {
    renderBox();
    const text = screen.getByTestId('dialogue-text');
    fireEvent.keyDown(window, { key: ' ' });
    expect(text.textContent).toBe('Well met, traveller.');
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(text.textContent).toBe('The old lighthouse? Aye, I know it.');
  });

  it('does not hijack Space/Enter while a button is focused', () => {
    renderBox();
    const close = screen.getByTestId('dialogue-close');
    close.focus();
    fireEvent.keyDown(close, { key: ' ' });
    fireEvent.keyDown(close, { key: 'Enter' });
    // Still typing the first line: nothing was skipped.
    expect(screen.getByTestId('dialogue-text').textContent).not.toBe(
      'Well met, traveller.',
    );
  });

  it('Escape, the close button and a backdrop click all call onClose', () => {
    const onClose = vi.fn();
    renderBox({ onClose });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByTestId('dialogue-close'));
    fireEvent.click(screen.getByTestId('dialogue-overlay'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('clicking inside the box does not close it', () => {
    const onClose = vi.fn();
    renderBox({ onClose });
    clickDialogue();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('advancing past the final line closes when there are no actions', () => {
    const onClose = vi.fn();
    renderBox({ lines: ['Hi.'], choices: [], quickActions: [], onClose });
    clickDialogue(); // finish the line
    expect(onClose).not.toHaveBeenCalled();
    clickDialogue(); // advance past the end
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('DialogueBox choices and quick actions', () => {
  it('hides choices until the final line finishes, then reveals them', () => {
    renderBox();
    expect(screen.queryByTestId('dialogue-choices')).toBeNull();
    clickDialogue(); // finish line 1 — still not the final line
    expect(screen.queryByTestId('dialogue-choices')).toBeNull();
    clickDialogue(); // advance to line 2
    expect(screen.queryByTestId('dialogue-choices')).toBeNull();
    clickDialogue(); // finish the final line
    expect(screen.getByTestId('dialogue-choices')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tell me more' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Farewell' })).toBeTruthy();
  });

  it('shows choices immediately when there are no lines', () => {
    renderBox({ lines: [] });
    expect(screen.getByTestId('dialogue-choices')).toBeTruthy();
  });

  it('fires the choice callback without closing or advancing', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    renderBox({
      choices: [{ label: 'Tell me more', onSelect }],
      onClose,
    });
    finishAllLines();
    fireEvent.click(screen.getByRole('button', { name: 'Tell me more' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByTestId('dialogue-text').textContent).toBe(
      'The old lighthouse? Aye, I know it.',
    );
  });

  it('renders the default quick actions and wires their handlers', () => {
    const onShowOnMap = vi.fn();
    const onRateThisPlace = vi.fn();
    renderBox({ onShowOnMap, onRateThisPlace });
    finishAllLines();
    fireEvent.click(screen.getByRole('button', { name: /Show on Map/ }));
    fireEvent.click(screen.getByRole('button', { name: /Rate this Place/ }));
    expect(onShowOnMap).toHaveBeenCalledTimes(1);
    expect(onRateThisPlace).toHaveBeenCalledTimes(1);
  });

  it('supports custom quick actions, href links, and hiding them', () => {
    const { rerender, props } = renderBox({
      quickActions: [{ label: 'Open journal', href: '/journal' }],
    });
    finishAllLines();
    const link = screen.getByRole('link', { name: /Open journal/ });
    expect(link.getAttribute('href')).toBe('/journal');
    expect(screen.queryByRole('button', { name: /Show on Map/ })).toBeNull();

    rerender(<DialogueBox {...props} quickActions={[]} />);
    expect(screen.queryByTestId('dialogue-quick-actions')).toBeNull();
  });
});

describe('DialogueBox keyboard navigation', () => {
  it('arrow keys move focus between the revealed choices', () => {
    renderBox();
    finishAllLines();
    const first = screen.getByRole('button', { name: 'Tell me more' });
    const second = screen.getByRole('button', { name: 'Farewell' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(first);
  });

  it('traps Tab focus inside the box', () => {
    renderBox();
    finishAllLines();
    const close = screen.getByTestId('dialogue-close');
    const last = screen.getByRole('button', { name: /Rate this Place/ });
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });
});
