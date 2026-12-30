import type { BattleEvent, Order } from '../battle/battle';
import type { Difficulty } from '../battle/difficulty';
import type { GearPlace } from '../forge/forge';
import type { TemperId } from '../forge/tempers';
import type { GearPiece, GearSlot } from '../party/hero';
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
  /** Goes on after a line of text, a found item, a pause, a battle or a visit to a shop, a forge or a shrine. */
  | { readonly type: 'continue' }
  | { readonly type: 'choose'; readonly option: number }
  /** Plays a round of a battle, with one order for each hero. */
  | {
      readonly type: 'fight';
      readonly orders: readonly Order[];
      /** How hard the enemies hit in this round. Without it, as hard as ever. */
      readonly difficulty?: Difficulty;
    }
  /** Tries to run away. If that fails, the enemies hit as hard as in any other round. */
  | { readonly type: 'flee'; readonly difficulty?: Difficulty }
  /** Answers a riddle in the middle of a battle. */
  | { readonly type: 'answer'; readonly option: number }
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
  | { readonly type: 'sellGear'; readonly piece: number }
  /** Makes a piece of gear one level better, at a forge. */
  | { readonly type: 'upgrade'; readonly place: GearPlace }
  | { readonly type: 'temper'; readonly place: GearPlace; readonly temper: TemperId }
  /** Says a word that was put together. */
  | { readonly type: 'spell'; readonly word: string }
  /** Goes from one shrine to another. */
  | { readonly type: 'travel'; readonly placeId: string };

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
  /** Everyone has learned something without a battle. */
  | { readonly type: 'xpGained'; readonly xp: number }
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
  /** Somebody belongs to the party from now on. */
  | { readonly type: 'joined'; readonly heroId: string }
  | { readonly type: 'itemTaken'; readonly itemId: string; readonly count: number }
  | { readonly type: 'forgeOpened' }
  | { readonly type: 'travelOpened' }
  | { readonly type: 'spellOpened' }
  | { readonly type: 'spelled'; readonly isRight: boolean }
  | { readonly type: 'creditsBegan' }
  | { readonly type: 'upgraded'; readonly itemId: string; readonly level: number }
  | { readonly type: 'tempered'; readonly itemId: string; readonly temper: TemperId }
  /** A piece of gear has become another one. */
  | { readonly type: 'reforged'; readonly piece: GearPiece }
  /** An item or a skill would have changed nothing, so it was not used. */
  | { readonly type: 'hadNoEffect' }
  | { readonly type: 'repellentFaded' }
  | { readonly type: 'soundPlayed'; readonly soundId: string }
  | { readonly type: 'waited'; readonly ms: number }
  | { readonly type: 'chapterBegan'; readonly chapter: number }
  | { readonly type: 'musicChanged'; readonly songId: string | null }
  | { readonly type: 'actorWalked'; readonly actorId: string; readonly way: readonly Direction[] }
  /** The camera moves away from the hero, or back if there is no way. */
  | { readonly type: 'looked'; readonly way: readonly Direction[] }
  | { readonly type: 'shook'; readonly ms: number }
  | { readonly type: 'flashed'; readonly ms: number }
  | { readonly type: 'scriptEnded'; readonly scriptId: string }
  | BattleEvent;

/** A new state, with everything that happened on the way to it. */
export interface Outcome {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
