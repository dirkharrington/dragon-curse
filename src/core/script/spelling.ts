import type { Outcome } from '../state/events';
import { lookup } from '../state/lookup';
import type { Content, GameState } from '../state/state';
import type { Instruction } from './instructions';
import { runFrom } from './run';

/** A word that the player has to put together. */
export type Spelling = Extract<Instruction, { readonly op: 'spell' }>;

/** The word that a script is waiting for, if there is one. */
export function openSpelling({ scripts }: Content, { battle, script }: GameState): Spelling | null {
  const line = script === null ? undefined : lookup(scripts, script.scriptId, 'script')[script.line];
  return battle === null && line?.op === 'spell' ? line : null;
}

/** Says a word. The script goes on when it is the right one, and otherwise waits for another. */
export function spell(content: Content, state: GameState, word: string): Outcome {
  const spelling = openSpelling(content, state);
  if (spelling === null || state.script === null) {
    return { state, events: [] };
  }
  if (word !== spelling.word) {
    return { state, events: [{ type: 'spelled', isRight: false }] };
  }
  const { scriptId, line } = state.script;
  const outcome = runFrom(content, state, scriptId, line + 1);
  return { state: outcome.state, events: [{ type: 'spelled', isRight: true }, ...outcome.events] };
}
