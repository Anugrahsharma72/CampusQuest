import { useEffect, useId, useReducer, useRef, useState } from 'react';
import RetroButton from './RetroButton';
import {
  delayAfter,
  initialDialogueState,
  isDialogueFinished,
  isLineComplete,
  keyAction,
  stepDialogue,
  visibleText,
  type DialogueEvent,
  type DialogueState,
} from './dialogueState';
import './DialogueBox.css';

export interface DialogueOption {
  label: string;
  onSelect: () => void;
}

export interface DialogueBoxProps {
  speakerName: string;
  portraitUrl: string;
  lines: string[];
  choices?: DialogueOption[];
  /** Quick links shown under the replies, such as "Show on Map" or "Rate this Place". */
  actions?: DialogueOption[];
  onClose: () => void;
  /** Milliseconds per character while typing. */
  typingSpeed?: number;
}

const OPTION_SELECTOR = '[data-dialogue-option]';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}

export default function DialogueBox({
  speakerName,
  portraitUrl,
  lines,
  choices = [],
  actions = [],
  onClose,
  typingSpeed = 28,
}: DialogueBoxProps) {
  const [state, dispatch] = useReducer(
    (current: DialogueState, event: DialogueEvent) => stepDialogue(current, event, lines),
    initialDialogueState,
  );
  const reducedMotion = usePrefersReducedMotion();
  const boxRef = useRef<HTMLElement>(null);
  const nameId = useId();

  const currentLine = lines[state.line] ?? '';
  const lineComplete = isLineComplete(lines, state);
  const finished = isDialogueFinished(lines, state);
  const hasOptions = choices.length > 0 || actions.length > 0;

  const latest = useRef({ finished, hasOptions, onClose });
  latest.current = { finished, hasOptions, onClose };

  const script = lines.join('\n');
  useEffect(() => {
    dispatch({ type: 'restart' });
  }, [script]);

  useEffect(() => {
    if (lineComplete) return;
    if (reducedMotion) {
      dispatch({ type: 'advance' });
      return;
    }
    const previous = Array.from(currentLine)[state.shown - 1];
    const timer = window.setTimeout(
      () => dispatch({ type: 'tick' }),
      delayAfter(previous, typingSpeed),
    );
    return () => window.clearTimeout(timer);
  }, [currentLine, lineComplete, reducedMotion, state.shown, typingSpeed]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    boxRef.current?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (finished && boxRef.current?.contains(document.activeElement)) {
      boxRef.current.querySelector<HTMLElement>(OPTION_SELECTOR)?.focus();
    }
  }, [finished]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = keyAction(event.key);
      const box = boxRef.current;
      if (!action || !box) return;

      if (action === 'close') {
        event.preventDefault();
        latest.current.onClose();
        return;
      }

      const target = event.target as HTMLElement | null;
      const onButton = target?.tagName === 'BUTTON' && box.contains(target);
      const options = Array.from(box.querySelectorAll<HTMLElement>(OPTION_SELECTOR));

      if (action === 'advance') {
        if (onButton && !target.classList.contains('dialogue-text')) return;
        event.preventDefault();
        if (event.repeat) return;
        if (!latest.current.finished) dispatch({ type: 'advance' });
        else if (latest.current.hasOptions) options[0]?.focus();
        else latest.current.onClose();
        return;
      }

      if (!latest.current.finished || options.length === 0) return;
      event.preventDefault();
      const index = options.indexOf(document.activeElement as HTMLElement);
      const step = action === 'next-option' ? 1 : -1;
      options[(index + step + options.length) % options.length]?.focus();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="dialogue-layer">
      <div className="dialogue-backdrop" aria-hidden="true" />

      <section
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={nameId}
        tabIndex={-1}
        className="dialogue-box"
      >
        <p id={nameId} className="dialogue-name">
          {speakerName}
        </p>

        <button
          type="button"
          className="dialogue-close"
          aria-label="Close dialogue"
          onClick={onClose}
        >
          X
        </button>

        <div className="dialogue-portrait">
          <img src={portraitUrl} alt="" />
        </div>

        <div className="dialogue-body">
          <button
            type="button"
            className="dialogue-text"
            tabIndex={finished ? -1 : 0}
            aria-label={lineComplete ? 'Next line' : 'Show the whole line'}
            onClick={() => {
              if (finished) return;
              dispatch({ type: 'advance' });
            }}
          >
            <span className="dialogue-line" aria-hidden="true">
              <span className="dialogue-line-ghost">{currentLine}</span>
              <span>{visibleText(lines, state)}</span>
            </span>
            {!finished && lineComplete && <span className="dialogue-next" aria-hidden="true" />}
          </button>

          <p className="sr-only" aria-live="polite">
            {lineComplete ? currentLine : ''}
          </p>

          {lines.length > 1 && (
            <p className="dialogue-progress" aria-hidden="true">
              {state.line + 1}/{lines.length}
            </p>
          )}

          {finished && choices.length > 0 && (
            <ul className="dialogue-choices" aria-label="Replies">
              {choices.map((choice) => (
                <li key={choice.label}>
                  <button
                    type="button"
                    className="dialogue-choice"
                    data-dialogue-option=""
                    onClick={choice.onSelect}
                  >
                    {choice.label}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {finished && actions.length > 0 && (
            <div className="dialogue-actions">
              {actions.map((action) => (
                <RetroButton key={action.label} data-dialogue-option="" onClick={action.onSelect}>
                  {action.label}
                </RetroButton>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
