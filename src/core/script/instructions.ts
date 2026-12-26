import type { Condition } from '../state/conditions';
import type { Direction } from '../world/direction';
import type { Position } from '../world/map';

/** One answer the player can pick, and the line it leads to. */
export interface AskOption {
  readonly label: string;
  readonly target: number;
}

/**
 * One line of a compiled script. Scripts are written as nested steps and
 * flattened into these, so a running script is only a name and a line number
 * and can be saved at any point.
 */
export type Instruction =
  | { readonly op: 'say'; readonly speaker: string | null; readonly text: string }
  | {
      readonly op: 'ask';
      readonly speaker: string | null;
      readonly text: string;
      readonly options: readonly AskOption[];
    }
  | { readonly op: 'jump'; readonly target: number }
  | { readonly op: 'unless'; readonly when: readonly Condition[]; readonly target: number }
  | { readonly op: 'set'; readonly flag: string; readonly isSet: boolean }
  | {
      readonly op: 'give';
      readonly itemId: string;
      readonly count: number;
      /** Set together with the gift, so that a chest only opens if it could be emptied. */
      readonly once: string | null;
    }
  | { readonly op: 'warp'; readonly to: Position }
  | { readonly op: 'sound'; readonly soundId: string }
  | { readonly op: 'wait'; readonly ms: number }
  | { readonly op: 'face'; readonly actorId: string; readonly direction: Direction }
  | { readonly op: 'gold'; readonly amount: number }
  /** Takes the gold, or goes to the target when there is not enough. */
  | { readonly op: 'pay'; readonly amount: number; readonly target: number }
  /** Gives everyone their health and magic back. */
  | { readonly op: 'rest' }
  /** Makes this the place where the party wakes up after a defeat. */
  | { readonly op: 'shrine' }
  | { readonly op: 'shop'; readonly shopId: string }
  /** A battle that has to be won for the script to go on. */
  | { readonly op: 'battle'; readonly foes: readonly string[]; readonly background: string };

/** A script that can be run. */
export type Script = readonly Instruction[];

/** Where a running script has got to. */
export interface ScriptRun {
  readonly scriptId: string;
  /** The line that is waiting for the player. */
  readonly line: number;
}
