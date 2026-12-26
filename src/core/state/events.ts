import type { BattleEvent, Order } from '../battle/battle';
import type { GearSlot } from '../party/hero';
import type { Direction, Point } from '../world/direction';
import type { Position } from '../world/map';
import type { GameState } from './state';

/** Something the player asks for. */
export type Command =
  | {
      readonly type: 'move';
      readonly direction: Direction;
      /** How much the step counts towards the next battle. Less means fewer battles. */
      readonly encounterRate?: number;
    }
  | { readonly type: 'interact' }
  /** Goes on after a line of text, a found item, a pause, a battle or a visit to a shop. */
  | { readonly type: 'continue' }
  | { readonly type: 'choose'; readonly option: number }
  /** Plays a round of a battle, with one order for each hero. */
  | { readonly type: 'fight'; readonly orders: readonly Order[] }
  | { readonly type: 'flee' }
  | { readonly type: 'useItem'; readonly itemId: string; readonly target: number }
  | {
      readonly type: 'useSkill';
      readonly user: number;
      readonly skillId: string;
      readonly target: number;
    }
  /** Wears a piece from the armoury, or nothing. */
  | {
      readonly type: 'equip';
      readonly hero: number;
      readonly slot: GearSlot;
      readonly piece: number | null;
    }
  | { readonly type: 'buy'; readonly itemId: string; readonly count: number }
  | { readonly type: 'sell'; readonly itemId: string; readonly count: number }
  | { readonly type: 'sellGear'; readonly piece: number };

/** Something that happened, for the screen to show and the speakers to play. */
export type GameEvent =
  | { readonly type: 'moved'; readonly from: Point; readonly to: Point; readonly direction: Direction }
  | { readonly type: 'blocked'; readonly direction: Direction }
  | { readonly type: 'mapChanged'; readonly to: Position }
  | { readonly type: 'actorTurned'; readonly actorId: string; readonly direction: Direction }
  | { readonly type: 'scriptStarted'; readonly scriptId: string }
  | { readonly type: 'said'; readonly speaker: string | null; readonly text: string }
  | {
      readonly type: 'asked';
      readonly speaker: string | null;
      readonly text: string;
      readonly options: readonly string[];
    }
  | { readonly type: 'flagChanged'; readonly flag: string; readonly isSet: boolean }
  | { readonly type: 'itemGained'; readonly itemId: string; readonly count: number }
  | { readonly type: 'bagFull'; readonly itemId: string }
  | { readonly type: 'goldGained'; readonly amount: number }
  | { readonly type: 'goldPaid'; readonly amount: number }
  /** Everyone has all their health and magic back. */
  | { readonly type: 'rested' }
  | { readonly type: 'shopOpened'; readonly shopId: string }
  | { readonly type: 'bought'; readonly itemId: string; readonly count: number }
  | { readonly type: 'sold'; readonly itemId: string; readonly count: number }
  | {
      readonly type: 'equipped';
      readonly index: number;
      readonly slot: GearSlot;
      readonly itemId: string | null;
    }
  /** An item or a skill would have changed nothing, so it was not used. */
  | { readonly type: 'hadNoEffect' }
  | { readonly type: 'repellentFaded' }
  | { readonly type: 'soundPlayed'; readonly soundId: string }
  | { readonly type: 'waited'; readonly ms: number }
  | { readonly type: 'scriptEnded'; readonly scriptId: string }
  | BattleEvent;

/** A new state, with everything that happened on the way to it. */
export interface Outcome {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
