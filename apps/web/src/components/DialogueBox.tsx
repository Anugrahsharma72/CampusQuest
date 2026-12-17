import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';

/**
 * DialogueBox — a reusable retro RPG dialogue overlay (NES.css theme).
 *
 * Anchored to the bottom of the viewport on mobile and desktop. Shows an
 * NPC portrait + speaker name, types each line out character by character,
 * and reveals branching choice buttons plus quick-action links once the
 * final line has finished.
 *
 * Interaction
 * - Click / tap the box, or press Space / Enter: finish the current line
 *   instantly, or advance to the next line if it is already finished.
 * - Escape, the × button, or a click on the backdrop: close (onClose).
 * - Tab is trapped inside the box; Arrow keys move between choices once
 *   they are visible. Space / Enter are never hijacked while focus is on
 *   a button or link, so choices activate normally.
 * - With no choices and no quick actions, advancing past the final line
 *   closes the box. Choosing a reply only fires its callback — the parent
 *   decides whether to close, swap lines, navigate, etc.
 *
 * Styling is self-contained (scoped classes below) and layers on top of
 * NES.css classes (`nes-container`, `nes-btn`) when the host app loads
 * NES.css, so the component also renders correctly without it.
 *
 * @example
 * <DialogueBox
 *   speakerName="Mira the Cartographer"
 *   portraitUrl="/npcs/mira.png"
 *   lines={['Well met, traveller.', 'The old lighthouse? Aye, I know it.']}
 *   choices={[
 *     { label: 'Tell me more', onSelect: () => setLines(moreLines) },
 *     { label: 'Farewell', onSelect: () => setOpen(false) },
 *   ]}
 *   onShowOnMap={() => openMap(place.id)}
 *   onRateThisPlace={() => openRating(place.id)}
 *   onClose={() => setOpen(false)}
 * />
 */

export interface DialogueChoice {
  /** Stable key; falls back to the label. */
  id?: string;
  label: string;
  onSelect: () => void;
}

export interface DialogueQuickAction {
  /** Stable key; falls back to the label. */
  id?: string;
  label: string;
  /** When set, renders as a link; otherwise as a button. */
  href?: string;
  onSelect?: () => void;
}

export interface DialogueBoxProps {
  speakerName: string;
  /** NPC portrait image. Falls back to the speaker's initials. */
  portraitUrl?: string;
  portraitAlt?: string;
  lines: string[];
  /** Branching replies, shown once the final line finishes. */
  choices?: DialogueChoice[];
  /**
   * Quick-action links shown beside the choices. Defaults to
   * "Show on Map" / "Rate this Place" (wired to the handlers below);
   * pass an empty array to hide them.
   */
  quickActions?: DialogueQuickAction[];
  onShowOnMap?: () => void;
  onRateThisPlace?: () => void;
  onClose: () => void;
  /** Render nothing when false. Defaults to true. */
  isOpen?: boolean;
  /** Milliseconds per typed character. Defaults to 24. */
  typewriterSpeedMs?: number;
  className?: string;
}

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, [contenteditable="true"], [data-no-advance]';

function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function DialogueBox({
  speakerName,
  portraitUrl,
  portraitAlt,
  lines,
  choices = [],
  quickActions,
  onShowOnMap,
  onRateThisPlace,
  onClose,
  isOpen = true,
  typewriterSpeedMs = 24,
  className,
}: DialogueBoxProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [reducedMotion] = useState(prefersReducedMotion);
  const boxRef = useRef<HTMLDivElement>(null);

  const resolvedQuickActions = useMemo<DialogueQuickAction[]>(
    () =>
      quickActions ?? [
        { id: 'show-on-map', label: 'Show on Map', onSelect: onShowOnMap },
        { id: 'rate-this-place', label: 'Rate this Place', onSelect: onRateThisPlace },
      ],
    [quickActions, onShowOnMap, onRateThisPlace],
  );

  const currentLine = lines[lineIndex] ?? '';
  const isLineComplete = charCount >= currentLine.length;
  const isLastLine = lineIndex >= lines.length - 1;
  const showActions = lines.length === 0 || (isLastLine && isLineComplete);
  const visibleText = currentLine.slice(0, charCount);

  // Restart the conversation whenever the speaker or script changes,
  // but not when a parent merely recreates an identical lines array.
  const scriptKey = `${speakerName}\u0000${lines.join('\u0000')}`;
  const lastScriptKey = useRef(scriptKey);
  useEffect(() => {
    if (lastScriptKey.current !== scriptKey) {
      lastScriptKey.current = scriptKey;
      setLineIndex(0);
      setCharCount(0);
    }
  }, [scriptKey]);

  useEffect(() => {
    setPortraitFailed(false);
  }, [portraitUrl]);

  // Typewriter: one character per tick, always cleaned up.
  useEffect(() => {
    if (!isOpen || isLineComplete) return;
    if (reducedMotion) {
      setCharCount(currentLine.length);
      return;
    }
    const timer = window.setInterval(() => {
      setCharCount((count) => Math.min(count + 1, currentLine.length));
    }, Math.max(1, typewriterSpeedMs));
    return () => window.clearInterval(timer);
  }, [isOpen, isLineComplete, currentLine, reducedMotion, typewriterSpeedMs]);

  const advance = useCallback(() => {
    if (!isLineComplete) {
      setCharCount(currentLine.length);
    } else if (!isLastLine) {
      setLineIndex((index) => index + 1);
      setCharCount(0);
    } else if (choices.length === 0 && resolvedQuickActions.length === 0) {
      onClose();
    }
  }, [
    isLineComplete,
    isLastLine,
    currentLine.length,
    choices.length,
    resolvedQuickActions.length,
    onClose,
  ]);

  // Focus the box on open, restore focus and scroll on close.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    boxRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  // Keyboard: Escape closes, Space/Enter skip-or-advance, Tab is trapped,
  // arrows move between the revealed choices/actions.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const onInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (event.key === ' ' || event.key === 'Enter') {
        if (onInteractive) return; // let the focused button/link work
        event.preventDefault(); // Space must not scroll the page behind
        advance();
        return;
      }

      if (event.key === 'Tab' || event.key.startsWith('Arrow')) {
        const focusables = Array.from(
          boxRef.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href]',
          ) ?? [],
        );
        if (focusables.length === 0) return;

        if (event.key === 'Tab') {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          } else if (!boxRef.current?.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
          }
          return;
        }

        if (!showActions) return;
        event.preventDefault();
        const current = focusables.indexOf(document.activeElement as HTMLElement);
        const delta =
          event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
        const next =
          current === -1
            ? 0
            : (current + delta + focusables.length) % focusables.length;
        focusables[next].focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, advance, onClose, showActions]);

  if (!isOpen) return null;

  const handleBoxClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest(INTERACTIVE_SELECTOR)) return;
    advance();
  };

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const showPortrait = Boolean(portraitUrl) && !portraitFailed;

  return (
    <div
      className="dialogue-overlay"
      data-testid="dialogue-overlay"
      onClick={handleBackdropClick}
    >
      <style>{DIALOGUE_BOX_CSS}</style>
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${speakerName} dialogue`}
        tabIndex={-1}
        data-testid="dialogue-box"
        className={`dialogue-box nes-container is-dark${className ? ` ${className}` : ''}`}
        onClick={handleBoxClick}
      >
        <div className="dialogue-box__inner">
          <button
            type="button"
            className="dialogue-box__close"
            data-testid="dialogue-close"
            aria-label="Close dialogue"
            onClick={onClose}
          >
            ×
          </button>

          <div className="dialogue-box__main">
            <div className="dialogue-box__portrait" aria-hidden={!showPortrait}>
              {showPortrait ? (
                <img
                  src={portraitUrl}
                  alt={portraitAlt ?? `${speakerName} portrait`}
                  data-testid="dialogue-portrait"
                  draggable={false}
                  onError={() => setPortraitFailed(true)}
                />
              ) : (
                <span className="dialogue-box__initials" aria-hidden="true">
                  {initialsOf(speakerName) || '?'}
                </span>
              )}
            </div>

            <div className="dialogue-box__body">
              <p className="dialogue-box__speaker" data-testid="dialogue-speaker">
                {speakerName}
              </p>
              <p
                className="dialogue-box__text"
                data-testid="dialogue-text"
                aria-live="polite"
              >
                {visibleText}
                {!isLineComplete && (
                  <span className="dialogue-box__cursor" aria-hidden="true">
                    ▌
                  </span>
                )}
              </p>
            </div>
          </div>

          {showActions ? (
            <div className="dialogue-box__footer">
              {choices.length > 0 && (
                <div
                  className="dialogue-box__choices"
                  data-testid="dialogue-choices"
                  role="group"
                  aria-label="Reply choices"
                >
                  {choices.map((choice) => (
                    <button
                      key={choice.id ?? choice.label}
                      type="button"
                      className="dialogue-box__choice nes-btn"
                      onClick={choice.onSelect}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              )}

              {resolvedQuickActions.length > 0 && (
                <div
                  className="dialogue-box__quick-actions"
                  data-testid="dialogue-quick-actions"
                  role="group"
                  aria-label="Quick actions"
                >
                  {resolvedQuickActions.map((action) =>
                    action.href ? (
                      <a
                        key={action.id ?? action.label}
                        className="dialogue-box__quick-action"
                        href={action.href}
                        onClick={action.onSelect}
                      >
                        {action.label}
                      </a>
                    ) : (
                      <button
                        key={action.id ?? action.label}
                        type="button"
                        className="dialogue-box__quick-action"
                        onClick={action.onSelect}
                      >
                        {action.label}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="dialogue-box__hint" aria-hidden="true">
              {lines.length > 1 && (
                <span className="dialogue-box__progress">
                  {lineIndex + 1} / {lines.length}
                </span>
              )}
              <span className="dialogue-box__continue" data-testid="dialogue-continue">
                ▼
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DialogueBox;

/* Scoped NES.css-style theme with smooth rounded corners; every size is
   fluid (min()/dvh/safe-area) so the box can never overflow a phone. */
const DIALOGUE_BOX_CSS = `
.dialogue-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(10, 10, 18, 0.55);
  font-family: "Press Start 2P", "Courier New", ui-monospace, monospace;
}
.dialogue-box {
  position: fixed;
  left: 50%;
  bottom: max(12px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  width: min(960px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  background: #ffffff;
  color: #454b54;
  border: 4px solid #212529;
  border-radius: 20px;
  box-shadow: 0 8px 0 #212529, 0 24px 48px rgba(0, 0, 0, 0.35);
  animation: dialogue-box-in 180ms steps(4, end);
  outline: none;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.dialogue-box:focus-visible { box-shadow: 0 8px 0 #212529, 0 0 0 3px rgba(247, 213, 29, 0.9), 0 24px 48px rgba(0,0,0,.35); }
@keyframes dialogue-box-in {
  from { transform: translate(-50%, 16px); opacity: 0; }
  to { transform: translate(-50%, 0); opacity: 1; }
}
.dialogue-box__inner {
  position: relative;
  box-sizing: border-box;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  background: #ffffff;
  border-radius: 16px;
  padding: 20px 22px 16px;
}
.dialogue-box__close {
  position: absolute;
  top: 6px;
  right: 8px;
  width: 44px;
  height: 44px;
  border: 0;
  background: transparent;
  color: #555b66;
  font: inherit;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.dialogue-box__close:hover, .dialogue-box__close:focus-visible { color: #2b2f36; outline: none; }
.dialogue-box__main { display: flex; gap: 18px; align-items: flex-start; min-width: 0; }
.dialogue-box__portrait {
  flex: 0 0 auto;
  width: clamp(64px, 18vw, 112px);
  aspect-ratio: 1;
  box-sizing: border-box;
  border: 3px solid #212529;
  border-radius: 14px;
  background: #3a3f4b;
  display: grid;
  place-items: center;
  overflow: hidden;
}
.dialogue-box__portrait img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  image-rendering: auto;
  display: block;
}
.dialogue-box__initials { font-size: clamp(20px, 6vw, 34px); color: #f7d51d; }
.dialogue-box__body { flex: 1 1 auto; min-width: 0; padding-right: 28px; }
.dialogue-box__speaker {
  margin: 2px 0 6px;
  font-family: "Special Elite", "Courier Prime", "Courier New", monospace;
  font-size: clamp(17px, 4.2vw, 21px);
  line-height: 1.3;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #2b2f36;
  font-weight: 400;
  text-shadow: 0.6px 0 0 #2b2f36;
  overflow-wrap: anywhere;
}
.dialogue-box__text {
  margin: 0;
  min-height: 3.1em;
  font-family: "Special Elite", "Courier Prime", "Courier New", monospace;
  font-size: clamp(16px, 4vw, 19px);
  font-weight: 400;
  color: #3f454e;
  line-height: 1.55;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.dialogue-box__cursor { color: #e59400; animation: dialogue-box-blink 0.8s steps(1) infinite; }
.dialogue-box__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-bottom: 16px;
}
.dialogue-box__choices { display: flex; flex-wrap: wrap; gap: 16px; min-width: 0; }
.dialogue-box .dialogue-box__choice {
  min-height: 48px;
  max-width: 100%;
  box-sizing: border-box;
  border: 3px solid #212529;
  border-radius: 14px;
  margin: 0;
  padding: 12px 20px 12px 34px;
  position: relative;
  background: linear-gradient(180deg, #ffe873 0%, #f7d51d 55%, #eab308 100%);
  color: #1a1200;
  font: inherit;
  font-size: clamp(11px, 2.8vw, 13px);
  font-weight: 400;
  letter-spacing: 0.02em;
  line-height: 1.5;
  text-align: left;
  overflow-wrap: anywhere;
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.65), inset 0 -5px 0 rgba(160, 100, 0, 0.45), 0 10px 0 #212529;
  transform: translateY(-4px);
  transition: transform 80ms ease, box-shadow 80ms ease, background 80ms ease;
  cursor: pointer;
}
.dialogue-box .dialogue-box__choice::before {
  content: ">";
  position: absolute;
  left: 14px;
  opacity: 0;
}
.dialogue-box .dialogue-box__choice:hover,
.dialogue-box .dialogue-box__choice:focus-visible {
  background: linear-gradient(180deg, #fff3a3 0%, #ffe14d 55%, #f7c948 100%);
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, 0.75), inset 0 -5px 0 rgba(160, 100, 0, 0.45), 0 14px 0 #212529;
  transform: translateY(-8px);
  outline: none;
}
.dialogue-box .dialogue-box__choice:hover::before,
.dialogue-box .dialogue-box__choice:focus-visible::before { opacity: 1; }
.dialogue-box .dialogue-box__choice:active {
  box-shadow: inset 0 3px 0 rgba(160, 100, 0, 0.4), inset 0 -2px 0 rgba(160, 100, 0, 0.45), 0 3px 0 #212529;
  transform: translateY(3px);
}
.dialogue-box__quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin-left: auto;
}
.dialogue-box__quick-action {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 6px 2px;
  border: 0;
  background: transparent;
  color: #3d7a0a;
  font-weight: 400;
  font: inherit;
  font-size: clamp(10px, 2.6vw, 12px);
  line-height: 1.6;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}
.dialogue-box__quick-action::before { content: "> "; text-decoration: none; }
.dialogue-box__quick-action:hover,
.dialogue-box__quick-action:focus-visible { color: #2c5c06; outline: none; }
.dialogue-box__hint {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 14px;
  min-height: 24px;
  margin-top: 8px;
  color: #555b66;
  font-size: 10px;
}
.dialogue-box__continue { color: #454b54; animation: dialogue-box-blink 0.9s steps(1) infinite; }
@keyframes dialogue-box-blink { 50% { opacity: 0; } }
@media (max-width: 520px) {
  .dialogue-box__inner { padding: 16px 14px 12px; }
  .dialogue-box__main { gap: 12px; }
  .dialogue-box__footer { flex-direction: column; align-items: stretch; }
  .dialogue-box__choices { flex-direction: column; align-items: stretch; }
  .dialogue-box__quick-actions { margin-left: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .dialogue-box, .dialogue-box__cursor, .dialogue-box__continue { animation: none; }
}
`;
