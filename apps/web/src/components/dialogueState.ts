export interface DialogueState {
  line: number;
  shown: number;
}

export type DialogueEvent = { type: 'tick' } | { type: 'advance' } | { type: 'restart' };

export const initialDialogueState: DialogueState = { line: 0, shown: 0 };

const lengthOf = (text: string | undefined) => (text ? Array.from(text).length : 0);

export function visibleText(lines: readonly string[], state: DialogueState): string {
  return Array.from(lines[state.line] ?? '')
    .slice(0, state.shown)
    .join('');
}

export function isLineComplete(lines: readonly string[], state: DialogueState): boolean {
  return state.shown >= lengthOf(lines[state.line]);
}

export function isDialogueFinished(lines: readonly string[], state: DialogueState): boolean {
  return state.line >= lines.length - 1 && isLineComplete(lines, state);
}

export function stepDialogue(
  state: DialogueState,
  event: DialogueEvent,
  lines: readonly string[],
): DialogueState {
  switch (event.type) {
    case 'restart':
      return initialDialogueState;
    case 'tick':
      return isLineComplete(lines, state) ? state : { ...state, shown: state.shown + 1 };
    case 'advance':
      if (!isLineComplete(lines, state)) {
        return { ...state, shown: lengthOf(lines[state.line]) };
      }
      if (state.line < lines.length - 1) {
        return { line: state.line + 1, shown: 0 };
      }
      return state;
  }
}

/** Pauses a little after punctuation so sentences read naturally. */
export function delayAfter(character: string | undefined, baseDelayMs: number): number {
  if (character && '.!?'.includes(character)) return baseDelayMs * 8;
  if (character && ',;:—'.includes(character)) return baseDelayMs * 4;
  return baseDelayMs;
}

export type DialogueKeyAction = 'advance' | 'close' | 'next-option' | 'previous-option' | null;

export function keyAction(key: string): DialogueKeyAction {
  switch (key) {
    case ' ':
    case 'Enter':
      return 'advance';
    case 'Escape':
      return 'close';
    case 'ArrowDown':
    case 'ArrowRight':
      return 'next-option';
    case 'ArrowUp':
    case 'ArrowLeft':
      return 'previous-option';
    default:
      return null;
  }
}
