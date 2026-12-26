import { lookup } from '../state/lookup';
import type { Content, GameState } from '../state/state';
import type { Instruction } from './instructions';

/** Whether a script is waiting at a line of one kind, such as an open forge. */
export function waitsFor(
  { scripts }: Content,
  { battle, script }: GameState,
  op: Instruction['op'],
): boolean {
  return (
    battle === null &&
    script !== null &&
    lookup(scripts, script.scriptId, 'script')[script.line]?.op === op
  );
}
