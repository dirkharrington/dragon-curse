import { beginGame, perform } from '../../src/core/engine';
import { levelAt } from '../../src/core/party/hero';
import type { Instruction } from '../../src/core/script/instructions';
import { isForgeOpen } from '../../src/core/forge/forge';
import { openShop } from '../../src/core/shop/shop';
import type { Command, GameEvent } from '../../src/core/state/events';
import { lookup } from '../../src/core/state/lookup';
import { isFree, leaderOf, type GameState } from '../../src/core/state/state';
import { DIRECTIONS, opposite, stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import { canEnter, currentMap } from '../../src/core/world/explore';
import type { GameContent } from '../../src/content/types';
import { beatOf } from '../../src/game/presenters/battleWords';
import { beatMs } from '../../src/game/presenters/settings';
import { careFor, dressing, forging, needsRest, ordersFor, shopping } from './tactics';
import { errandFor, findWay, nearestErrand, type Errand } from './way';

/** What happened on the way through the game. */
export interface Diary {
  steps: number;
  battles: number;
  defeats: number;
  rests: number;
  /** About how long a person would have needed who never hesitates. */
  seconds: number;
}

/** How long things take, in seconds. */
const TIME = { step: 0.16, door: 0.5, page: 0.6, letter: 1 / 25, order: 2.5, press: 1.2 } as const;
/** More of anything than this means that the robot is going round in circles. */
const PATIENCE = 60_000;

/**
 * Plays the game by the rules alone, without a screen. It goes where it is told,
 * fights what it meets, shops, forges, and rests when it has to. The first answer to
 * every question is the one that leads on, so it gives that one unless told otherwise.
 */
export class Robot {
  readonly diary: Diary = { steps: 0, battles: 0, defeats: 0, rests: 0, seconds: 0 };
  #state: GameState;
  /** Whether it is on its way to a bed or a shop, and must not look for another one. */
  #isRetreating = false;

  constructor(
    private readonly content: GameContent,
    seed: number,
    /** How many commands it may take before the robot gives up. */
    private patience = PATIENCE,
  ) {
    const { state, events } = beginGame(content, seed);
    this.#state = state;
    this.#note(events);
    this.#settle();
  }

  /** The state of the game. */
  get state(): GameState {
    return this.#state;
  }

  /** The level of the hero in front. */
  get level(): number {
    return levelAt(leaderOf(this.#state).xp);
  }

  /**
   * Goes to a person or a thing and uses it, however many battles that takes.
   *
   * @param answer Which answer it gives there, counted from 0.
   */
  visit(id: string, answer = 0): void {
    this.#go(() => errandFor(this.content, this.#state, id), answer);
  }

  /** Fights on a map until the hero in front has reached a level. */
  train(level: number, mapId: string): void {
    while (this.level < level) {
      if (this.#state.position.mapId !== mapId) {
        this.#go(() => ({ way: this.#wayTo(mapId), facing: null }));
      } else {
        this.#pace();
      }
    }
  }

  #do(command: Command): readonly GameEvent[] {
    this.patience -= 1;
    if (this.patience < 0) {
      const { position } = this.#state;
      throw new Error(`The robot is stuck on ${position.mapId} at ${position.x},${position.y}`);
    }
    const { state, events } = perform(this.content, this.#state, command);
    this.#state = state;
    this.#note(events);
    return events;
  }

  /** Walks to an errand and does it. Starts again if something carries it off on the way. */
  #go(find: () => Errand, answer = 0): void {
    let errand = find();
    while (!this.#follow(errand)) {
      errand = find();
    }
    if (errand.facing !== null) {
      if (this.#state.position.facing !== errand.facing) {
        this.#do({ type: 'move', direction: errand.facing });
      }
      this.#do({ type: 'interact' });
      this.#settle(answer);
    }
  }

  /** Follows a way to its end. Tells whether it got there. */
  #follow({ way, facing }: Errand): boolean {
    for (const [index, direction] of way.entries()) {
      const result = this.#step(direction);
      if (result !== 'beaten' && facing === null && index === way.length - 1) {
        // What waited there has happened, even if the robot had to rest afterwards.
        return true;
      }
      if (result !== 'here') {
        return false;
      }
    }
    return true;
  }

  /** Takes a step and deals with what comes of it. Tells where that leaves the robot. */
  #step(direction: Direction): 'here' | 'resting' | 'beaten' {
    const { battles, defeats } = this.diary;
    this.#do({ type: 'move', direction });
    this.#settle();
    if (this.diary.defeats > defeats) {
      this.#restock();
      return 'beaten';
    }
    return this.diary.battles > battles && this.#recover() ? 'resting' : 'here';
  }

  /** Looks after wounds, and goes back to rest if that is not enough. Tells whether it left. */
  #recover(): boolean {
    for (let care = careFor(this.content, this.#state); care !== null; ) {
      this.#do(care);
      care = careFor(this.content, this.#state);
    }
    if (this.#isRetreating || !needsRest(this.content, this.#state)) {
      return false;
    }
    this.#retreatTo(({ op }) => op === 'rest');
    return true;
  }

  /**
   * Prepares for another try: goes to every shop that has something the robot wants
   * and can pay for, to a forge, and back to sleep where it woke up.
   */
  #restock(): void {
    if (this.#isRetreating) {
      return;
    }
    const { shrine } = this.#state;
    const isWanted = (line: Instruction): boolean =>
      line.op === 'shop' &&
      shopping(this.content, this.#state, lookup(this.content.shops, line.shopId, 'shop')) !== null;
    while (this.#retreatTo(isWanted)) {
      // The next shop may have something else.
    }
    if (forging(this.content, this.#state) !== null) {
      this.#retreatTo(({ op }) => op === 'forge');
    }
    if (this.#wayTo(shrine.mapId, shrine).length > 0) {
      this.#isRetreating = true;
      this.#go(() => ({ way: this.#wayTo(shrine.mapId, shrine), facing: shrine.facing }));
      this.#isRetreating = false;
    }
  }

  /** The way to a map, or to one of its squares. */
  #wayTo(mapId: string, at: Point | null = null): readonly Direction[] {
    const way = findWay(
      this.content,
      this.#state,
      (place) => place.mapId === mapId && (at === null || (place.x === at.x && place.y === at.y)),
    );
    if (way === null) {
      throw new Error(`There is no way to "${mapId}"`);
    }
    return way;
  }

  /** Goes to the nearest person or thing whose script has a certain line. Tells whether there was any. */
  #retreatTo(isWanted: (line: Instruction) => boolean): boolean {
    const ids = Object.values(this.content.maps)
      .flatMap(({ actors, spots }) => [...actors, ...spots])
      .filter(({ script }) => lookup(this.content.scripts, script, 'script').some(isWanted))
      .map(({ id }) => id);
    const nearest = (): Errand | null => nearestErrand(this.content, this.#state, ids);
    if (nearest() === null) {
      return false;
    }
    this.#isRetreating = true;
    this.#go(() => nearest() as Errand);
    this.#isRetreating = false;
    return true;
  }

  /** Walks to and fro. */
  #pace(): void {
    const { position, flags } = this.#state;
    const map = currentMap(this.content, this.#state);
    const isQuiet = (direction: Direction): boolean => {
      const { x, y } = stepFrom(position, direction);
      const isSpecial = [...map.exits, ...map.spots].some((one) => one.x === x && one.y === y);
      return !isSpecial && canEnter(this.content, map, flags, { x, y });
    };
    const direction = DIRECTIONS.find(isQuiet) as Direction;
    this.#step(direction);
    this.#step(opposite(direction));
  }

  /** Goes on until the party is free to walk again, and wears what it has found. */
  #settle(answer = 0): void {
    while (!isFree(this.#state)) {
      this.#do(this.#reply(answer));
    }
    for (let gear = dressing(this.content, this.#state); gear !== null; ) {
      this.#do(gear);
      gear = dressing(this.content, this.#state);
    }
  }

  #reply(answer: number): Command {
    const { battle, script } = this.#state;
    if (battle !== null) {
      this.diary.seconds += TIME.order * this.#state.party.length;
      return { type: 'fight', orders: ordersFor(this.content, this.#state) };
    }
    const shop = openShop(this.content, this.#state);
    const wish =
      shop !== null
        ? shopping(this.content, this.#state, shop)
        : isForgeOpen(this.content, this.#state)
          ? forging(this.content, this.#state)
          : null;
    if (wish !== null) {
      this.diary.seconds += TIME.order;
      return wish;
    }
    const { scriptId, line } = script as NonNullable<GameState['script']>;
    const isQuestion = lookup(this.content.scripts, scriptId, 'script')[line]?.op === 'ask';
    return isQuestion ? { type: 'choose', option: answer } : { type: 'continue' };
  }

  #note(events: readonly GameEvent[]): void {
    const { diary } = this;
    for (const event of events) {
      switch (event.type) {
        case 'moved':
          diary.steps += 1;
          diary.seconds += TIME.step;
          break;
        case 'mapChanged':
          diary.seconds += TIME.door;
          break;
        case 'said':
        case 'asked':
          diary.seconds += TIME.page + event.text.length * TIME.letter;
          break;
        case 'rested':
          diary.rests += 1;
          break;
        case 'battleStarted':
          diary.battles += 1;
          break;
        case 'battleLost':
          diary.defeats += 1;
          break;
        default:
          break;
      }
      const { time } = beatOf(this.content, event, () => '');
      diary.seconds += time === 'press' ? TIME.press : (time * beatMs('normal')) / 1000;
    }
  }
}
