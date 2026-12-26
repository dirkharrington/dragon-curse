import type { Direction, Point } from '../world/direction';
import type { Position } from '../world/map';
import type { GameState } from './state';

/** Something the player asks for. */
export type Command =
  | { readonly type: 'move'; readonly direction: Direction }
  | { readonly type: 'interact' }
  /** Goes on after a line of text, a found item or a pause. */
  | { readonly type: 'continue' }
  | { readonly type: 'choose'; readonly option: number };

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
  | { readonly type: 'soundPlayed'; readonly soundId: string }
  | { readonly type: 'waited'; readonly ms: number }
  | { readonly type: 'scriptEnded'; readonly scriptId: string };

/** A new state, with everything that happened on the way to it. */
export interface Outcome {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
