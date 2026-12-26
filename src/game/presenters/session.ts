import type { GameContent } from '../../content/types';
import { perform } from '../../core/engine';
import type { Save } from '../../core/save/save';
import type { Command, GameEvent } from '../../core/state/events';
import type { GameState } from '../../core/state/state';

const SECOND = 1000;

/** One game being played. Every screen changes the game through it. */
export class Session {
  #state: GameState;
  #playedMs: number;

  constructor(
    readonly content: GameContent,
    state: GameState,
    seconds = 0,
  ) {
    this.#state = state;
    this.#playedMs = seconds * SECOND;
  }

  /** The state of the game. */
  get state(): GameState {
    return this.#state;
  }

  /** How long the game has been played, in whole seconds. */
  get seconds(): number {
    return Math.floor(this.#playedMs / SECOND);
  }

  /** Lets time pass. */
  pass(ms: number): void {
    this.#playedMs += ms;
  }

  /** Changes the game by the rules. Returns what happened. */
  do(command: Command): readonly GameEvent[] {
    const { state, events } = perform(this.content, this.#state, command);
    this.#state = state;
    return events;
  }

  /** The game as it would be saved at a certain time. */
  toSave(savedAt: number): Save {
    return { state: this.#state, seconds: this.seconds, savedAt };
  }
}
