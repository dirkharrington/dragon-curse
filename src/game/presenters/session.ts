import type { GameContent } from '../../content/types';
import { NO_NOTES, watchFeats } from '../../core/awards/feats';
import { perform } from '../../core/engine';
import type { Save } from '../../core/save/save';
import type { Command, GameEvent } from '../../core/state/events';
import type { GameState } from '../../core/state/state';
import { AwardShelf } from './awards';

const SECOND = 1000;

/** One game being played. Every screen changes the game through it. */
export class Session {
  #state: GameState;
  #playedMs: number;
  /** What has to be remembered between two commands to recognise a feat. */
  #notes = NO_NOTES;

  constructor(
    readonly content: GameContent,
    state: GameState,
    seconds = 0,
    /** Where the player keeps what they win. It never changes the game. */
    readonly awards = new AwardShelf(content),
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
    const before = this.#state;
    const { state, events } = perform(this.content, before, command);
    this.#state = state;
    const { notes, feats } = watchFeats(this.content, this.#notes, before, command, events);
    this.#notes = notes;
    this.awards.see(state, feats);
    return events;
  }

  /** The game as it would be saved at a certain time. */
  toSave(savedAt: number): Save {
    return { state: this.#state, seconds: this.seconds, savedAt, awards: this.awards.won };
  }
}
