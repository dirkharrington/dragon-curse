import type { Helper, Share, Trial } from '../battle/battle';
import type { Condition } from '../state/conditions';
import type { Direction } from '../world/direction';
import type { Position } from '../world/map';

/** One answer the player can pick, and the line it leads to. */
export interface AskOption {
  readonly label: string;
  readonly target: number;
  /** If set, it is only offered while all of this holds. */
  readonly when?: readonly Condition[];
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
  /** Gives everyone experience, as after a battle. */
  | { readonly op: 'learn'; readonly xp: number }
  /** Takes items from the bag, or goes to the target when there are not enough. */
  | {
      readonly op: 'take';
      readonly itemId: string;
      readonly count: number;
      readonly target: number;
    }
  /** Takes the gold, or goes to the target when there is not enough. */
  | { readonly op: 'pay'; readonly amount: number; readonly target: number }
  /** Gives everyone their health and magic back. */
  | { readonly op: 'rest' }
  /** Makes this the place where the party wakes up after a defeat. */
  | { readonly op: 'shrine' }
  | { readonly op: 'shop'; readonly shopId: string }
  /** A forge to work at. */
  | { readonly op: 'forge' }
  /** The list of shrines to go to. The script only goes on when the party stays. */
  | { readonly op: 'travel' }
  /** A word to put together, one letter after the other. The script only goes on when it is right. */
  | {
      readonly op: 'spell';
      readonly word: string;
      /** The sound of every letter, in the order of the word. */
      readonly notes: readonly string[];
      /** What helps after so many mistakes, one after the other. */
      readonly hints: readonly string[];
    }
  /** Who made the game. */
  | { readonly op: 'credits' }
  /** Turns a piece of gear into another one that keeps its level and its temper. */
  | { readonly op: 'reforge'; readonly from: string; readonly to: string }
  /** Somebody joins the party for good, on the level of whoever leads it. */
  | { readonly op: 'join'; readonly heroId: string }
  /**
   * A battle that has to be won for the script to go on. With `rounds` it is only a scene, and
   * with `trial` it costs nothing, and there is a way on for whoever loses as well.
   */
  | {
      readonly op: 'battle';
      readonly foes: readonly string[];
      readonly background: string;
      readonly rounds: number | null;
      readonly helper?: Helper;
      readonly music?: string;
      readonly trial?: Trial;
      readonly more?: readonly (readonly string[])[];
      readonly share?: Share;
    }
  | { readonly op: 'chapter'; readonly chapter: number }
  /** Plays another song until the party goes somewhere else, or none at all. */
  | { readonly op: 'music'; readonly songId: string | null }
  /** Lets somebody walk. They are back in their place when the script is over. */
  | { readonly op: 'walk'; readonly actorId: string; readonly way: readonly Direction[] }
  /** Moves the camera away from the hero, until the script is over. No way at all leads back. */
  | { readonly op: 'look'; readonly way: readonly Direction[] }
  | { readonly op: 'shake'; readonly ms: number }
  | { readonly op: 'flash'; readonly ms: number };

/** A script that can be run. */
export type Script = readonly Instruction[];

/** Where a running script has got to. */
export interface ScriptRun {
  readonly scriptId: string;
  /** The line that is waiting for the player. */
  readonly line: number;
}
