import type { Enemy, Foe, Who } from '../../src/core/battle/battle';
import type { Difficulty } from '../../src/core/battle/difficulty';
import { beginGame, perform } from '../../src/core/engine';
import { countOf } from '../../src/core/items/bag';
import { levelAt, MAX_LEVEL } from '../../src/core/party/hero';
import type { Instruction } from '../../src/core/script/instructions';
import { openSpelling } from '../../src/core/script/spelling';
import { meets } from '../../src/core/state/conditions';
import { isForgeOpen } from '../../src/core/forge/forge';
import { openShop } from '../../src/core/shop/shop';
import type { Command, GameEvent } from '../../src/core/state/events';
import { lookup } from '../../src/core/state/lookup';
import { isFree, leaderOf, type GameState } from '../../src/core/state/state';
import { DIRECTIONS, stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import { canEnter } from '../../src/core/world/explore';
import { terrainAt, type Position } from '../../src/core/world/map';
import { isHere, isTravelOpen, travelPlaces } from '../../src/core/world/travel';
import type { GameContent } from '../../src/content/types';
import { beatOf } from '../../src/game/presenters/battleWords';
import { beatMs } from '../../src/game/presenters/settings';
import { careFor, dressing, forging, isPlain, needsRest, replyTo, shopping } from './tactics';
import { findWay, mapsTowards, mapsWith, nearestErrand, switchTowards, type Errand, type Place } from './way';

/** What is counted on the way, all of it from the beginning of the game. */
interface Tally {
  readonly battles: number;
  readonly defeats: number;
  /** How many rounds of battle there were. */
  readonly rounds: number;
  /** In how many of them everybody just struck. */
  readonly plainRounds: number;
  /** Gold found, won, and paid for what was sold. What a defeat costs is in neither of the two. */
  readonly earned: number;
  readonly spent: number;
  /** About how long a person would have needed who never hesitates. */
  readonly seconds: number;
}

const NOTHING: Tally = { battles: 0, defeats: 0, rounds: 0, plainRounds: 0, earned: 0, spent: 0, seconds: 0 };

/** What happened on the way through the game. */
export type Diary = { -readonly [Count in keyof Tally]: number } & {
  steps: number;
  rests: number;
  /** How things stood at the end of each chapter so far. */
  readonly chapters: ChapterNote[];
};

/** What a chapter has cost, and what the party looked like at the end of it. */
export interface ChapterNote extends Tally {
  readonly level: number;
  readonly gold: number;
}

/**
 * Which answer to give: its number, counted from 0, or what stands on it. Where that is not
 * on offer it is the first. Or else it is what the answer should lead to.
 */
export type Answer = number | string | ((line: Instruction) => boolean);

/** How long things take, in seconds. */
const TIME = { step: 0.16, door: 0.5, page: 0.6, letter: 1 / 25, order: 2.5, press: 1.2 } as const;
/** It goes by shrine if that saves more steps than this. */
const SHORTCUT = 60;
/** After so many defeats on the way to one thing it gets stronger before it tries again. */
const TRIES = 1;
const isTravel = ({ op }: Instruction): boolean => op === 'travel';
/** More of anything than this means that the robot is going round in circles. */
const PATIENCE = 60_000;

/**
 * Plays the game by the rules alone, without a screen. It goes where it is told,
 * fights what it meets, shops, forges, and rests when it has to. The first answer to
 * every question is the one that leads on, so it gives that one unless told otherwise.
 */
export class Robot {
  readonly diary: Diary = { ...NOTHING, steps: 0, rests: 0, chapters: [] };
  /** The scripts that had something for it when its bag was full. It is still there. */
  readonly leftBehind = new Set<string>();
  /** Everything it has done, so that somebody else can play the same game once more. */
  readonly log: Command[] = [];
  #state: GameState;
  /** Whether it is on its way to a bed or a shop, and must not look for another one. */
  #isRetreating = false;
  /** What it has been sent to buy, whether it wants that itself or not. */
  #list: Extract<Command, { type: 'buy' }> | null = null;
  /** The shrine it has been sent to. */
  #journey: Extract<Command, { type: 'travel' }> | null = null;
  /** Whether it has been told once that shrines lead to each other. */
  #knowsShrines = false;
  /** Where it was last sent to get stronger. */
  #trainingGround: string | null = null;

  constructor(
    private readonly content: GameContent,
    /** The seed of a new game, or a game to go on with. */
    start: number | GameState,
    /** How many commands it may take before the robot gives up. */
    private patience = PATIENCE,
    /** How hard the enemies hit. */
    private readonly difficulty: Difficulty = 'normal',
    /** Told how things stand whenever it has come to another place. */
    private readonly onArrival: (state: GameState) => void = () => undefined,
  ) {
    const { state, events } =
      typeof start === 'number' ? beginGame(content, start) : { state: start, events: [] };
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

  /** What each chapter has cost on its own, the one that is still being played included. */
  get chapters(): readonly ChapterNote[] {
    const ends = [...this.diary.chapters, this.#standing()];
    return ends.map((end, index) => {
      const start = ends[index - 1] ?? NOTHING;
      const costs = Object.keys(NOTHING).map((key) => {
        const count = key as keyof Tally;
        return [count, end[count] - start[count]] as const;
      });
      return { ...end, ...Object.fromEntries(costs) };
    });
  }

  /**
   * Goes to a person or a thing and uses it, however many battles that takes.
   *
   * @param answer Which answer it gives there.
   */
  visit(id: string, answer: number | string = 0): void {
    if (!this.#go(mapsWith(this.content, [id]), (state) => nearestErrand(this.content, state, [id]), answer)) {
      const { mapId, x, y } = this.#state.position;
      throw new Error(`There is no way to "${id}" from ${mapId} ${x},${y}`);
    }
  }

  /**
   * Goes to a shop and sees to it that enough of something is in the bag afterwards.
   *
   * @param at The person or the thing that sells it.
   */
  buy(itemId: string, enough: number, at: string): void {
    const count = enough - countOf(this.#state.bag, itemId);
    this.#list = count > 0 ? { type: 'buy', itemId, count } : null;
    this.visit(at);
  }

  /** Goes to the nearest shrine, and from there straight to another one. */
  travel(placeId: string): void {
    this.#journey = { type: 'travel', placeId };
    if (!this.#goTo(this.#whereverThereIs(isTravel), isTravel)) {
      throw new Error(`There is no shrine from which to go to "${placeId}"`);
    }
    this.#journey = null;
    this.#knowsShrines = true;
  }

  /** Fights on a map until the hero in front has reached a level, or the highest one that there is. */
  train(level: number, mapId: string): void {
    this.#trainingGround = mapId;
    if (!this.#grow(level, mapId)) {
      throw new Error(`There is no way to "${mapId}"`);
    }
  }

  /** Fights on a map until the hero in front has reached a level. Tells whether there was any way there. */
  #grow(level: number, mapId: string): boolean {
    while (this.level < Math.min(level, MAX_LEVEL)) {
      const { position } = this.#state;
      const to = position.mapId === mapId ? this.#prowl(position) : undefined;
      if (to !== undefined) {
        this.#step(to);
      } else if (!this.#go([mapId], (state) => this.#wayTo(state, mapId, (at) => this.#prowl(at) !== undefined))) {
        return false;
      }
    }
    return true;
  }

  #do(command: Command): readonly GameEvent[] {
    this.patience -= 1;
    if (this.patience < 0) {
      const { position } = this.#state;
      throw new Error(`The robot is stuck on ${position.mapId} at ${position.x},${position.y}`);
    }
    this.log.push(command);
    const { battle } = this.#state;
    const { state, events } = perform(this.content, this.#state, command);
    const change = state.gold - this.#state.gold;
    // What does not fit after a battle is gone, so there is nothing to remember.
    if (this.#state.battle === null && state.script !== null && events.some(({ type }) => type === 'bagFull')) {
      this.leftBehind.add(state.script.scriptId);
    }
    const hasLeft = state.position.mapId !== this.#state.position.mapId;
    this.#state = state;
    if (hasLeft) {
      this.onArrival(state);
    }
    if (change > 0) {
      this.diary.earned += change;
    } else if (!events.some(({ type }) => type === 'battleLost')) {
      this.diary.spent -= change;
    }
    this.#note(events, battle?.foes);
    return events;
  }

  /**
   * Walks to an errand and does it, and first works whatever opens the way to it. Starts
   * again if something carries it off, and gets stronger if that happens too often. Tells
   * whether there was any way at all.
   *
   * @param maps Where to look for it, if there is no way there yet.
   */
  #go(maps: readonly string[], find: (state: GameState) => Errand | null, answer: Answer = 0): boolean {
    let { defeats: known } = this.diary;
    const isOpen = (state: GameState): boolean => find(state) !== null;
    for (;;) {
      const isFedUp = this.diary.defeats - known >= TRIES && !this.#isRetreating;
      if (isFedUp && this.#trainingGround !== null) {
        known = this.diary.defeats;
        if (!this.#grow(this.level + 1, this.#trainingGround)) {
          // It has slid down somewhere, or come by shrine. There are creatures here as well.
          this.train(this.level + 1, this.#state.position.mapId);
        }
        // That has filled the purse as well.
        this.#restock();
      }
      const errand = find(this.#state);
      const next = errand ?? switchTowards(this.content, this.#state, isOpen) ?? this.#comeNearer(maps);
      if (next === null) {
        return false;
      }
      if (this.#follow(next, errand === null ? 0 : answer)) {
        if (next.facing !== null) {
          // What does not stand in the way is stepped on, and something may attack there.
          if (this.#state.position.facing !== next.facing && this.#step(next.facing) !== 'here') {
            continue;
          }
          const { defeats } = this.diary;
          this.#do({ type: 'interact' });
          this.#settle(errand === null ? 0 : answer);
          if (this.diary.defeats > defeats) {
            this.#restock();
            continue;
          }
        }
        if (errand !== null) {
          return true;
        }
      }
    }
  }

  /** A way to a map from which it is not as far any more, or what to use first to open one. */
  #comeNearer(maps: readonly string[]): Errand | null {
    const nearer = mapsTowards(this.content, this.#state.position.mapId, maps);
    const find = (state: GameState): Errand | null => {
      const way = findWay(this.content, state, ({ mapId }) => nearer.has(mapId));
      return way && { way, facing: null };
    };
    return nearer.size === 0
      ? null
      : (find(this.#state) ?? switchTowards(this.content, this.#state, (state) => find(state) !== null));
  }

  /**
   * Follows a way to its end. Tells whether it got there.
   *
   * @param answer What to answer to whatever is asked at the end, if it asks by itself.
   */
  #follow({ way, facing }: Errand, answer: Answer): boolean {
    for (const [index, direction] of way.entries()) {
      const isArrival = facing === null && index === way.length - 1;
      const result = this.#step(direction, isArrival ? answer : 0);
      if (result !== 'beaten' && isArrival) {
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
  #step(direction: Direction, answer: Answer = 0): 'here' | 'resting' | 'beaten' {
    const { battles, defeats } = this.diary;
    this.#do({ type: 'move', direction });
    this.#settle(answer);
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
    const isBed = ({ x, y }: Point): boolean => x === shrine.x && y === shrine.y;
    if (this.#state.position.mapId !== shrine.mapId || !isBed(this.#state.position)) {
      this.#takeShortcut((state) => this.#wayTo(state, shrine.mapId, isBed));
      this.#isRetreating = true;
      this.#go([shrine.mapId], (state) => this.#wayTo(state, shrine.mapId, isBed, shrine.facing));
      this.#isRetreating = false;
    }
  }

  /** The way to the nearest square of a map that will do, or null if there is none. */
  #wayTo(
    state: GameState,
    mapId: string,
    isGood: (place: Place) => boolean,
    facing: Direction | null = null,
  ): Errand | null {
    const isGoal = (place: Place): boolean => place.mapId === mapId && isGood(place);
    const way = findWay(this.content, state, isGoal);
    return way && { way, facing };
  }

  /** Every person and every thing whose script has a certain line. */
  #whereverThereIs(isWanted: (line: Instruction) => boolean): readonly string[] {
    return Object.values(this.content.maps)
      .flatMap(({ actors, spots }) => [...actors, ...spots])
      .filter(({ script }) => lookup(this.content.scripts, script, 'script').some(isWanted))
      .map(({ id }) => id);
  }

  /** Goes to the nearest of several people or things, without looking for a bed on the way. */
  #goTo(ids: readonly string[], isWanted: (line: Instruction) => boolean): boolean {
    this.#isRetreating = true;
    const isDone = this.#go(mapsWith(this.content, ids), (state) => nearestErrand(this.content, state, ids), isWanted);
    this.#isRetreating = false;
    return isDone;
  }

  /** Goes to the nearest person or thing whose script has a certain line. Tells whether there was any. */
  #retreatTo(isWanted: (line: Instruction) => boolean): boolean {
    const ids = this.#whereverThereIs(isWanted);
    if (ids.length === 0) {
      // Otherwise it would try every lever in the world, to get to nobody.
      return false;
    }
    this.#takeShortcut((state) => nearestErrand(this.content, state, ids));
    return this.#goTo(ids, isWanted);
  }

  /** Goes to another shrine first, if it is much nearer from there to wherever it has to go. */
  #takeShortcut(find: (state: GameState) => Errand | null): void {
    if (!this.#knowsShrines) {
      return;
    }
    const stepsFrom = (position: Position): number =>
      find({ ...this.#state, position })?.way.length ?? Infinity;
    // It has to get to a shrine first.
    const shrine = nearestErrand(this.content, this.#state, this.#whereverThereIs(isTravel));
    const start = shrine?.way.length ?? Infinity;
    // Of several that are just as near it takes the last one, which is closest to where it has to go on.
    const [best] = travelPlaces(this.content, this.#state)
      .map(({ id, to }) => ({ id, steps: stepsFrom(to) }))
      .reverse()
      .sort((a, b) => a.steps - b.steps);
    if (best !== undefined && start + best.steps + SHORTCUT < stepsFrom(this.#state.position)) {
      this.travel(best.id);
    }
  }

  /** The step from a place onto a square where something may attack, if there is one. */
  #prowl(from: Place): Direction | undefined {
    const map = lookup(this.content.maps, from.mapId, 'map');
    return DIRECTIONS.find((direction) => {
      const to = stepFrom(from, direction);
      const isSpecial = [...map.exits, ...map.spots].some(({ x, y }) => x === to.x && y === to.y);
      const isWild = map.zones[terrainAt(map, to) as string] !== undefined;
      return isWild && !isSpecial && canEnter(this.content, map, this.#state.flags, to);
    });
  }

  /** Goes on until the party is free to walk again, and wears what it has found. */
  #settle(answer: Answer = 0): void {
    while (!isFree(this.#state)) {
      this.#do(this.#reply(answer));
    }
    for (let gear = dressing(this.content, this.#state); gear !== null; ) {
      this.#do(gear);
      gear = dressing(this.content, this.#state);
    }
  }

  #reply(answer: Answer): Command {
    const { battle, script } = this.#state;
    if (battle !== null) {
      const reply = replyTo(this.content, this.#state, false, this.difficulty);
      const orders = reply.type === 'fight' ? reply.orders : [];
      this.diary.seconds += TIME.order * Math.max(orders.length, 1);
      this.diary.rounds += Math.sign(orders.length);
      this.diary.plainRounds += Number(isPlain(this.#state, orders));
      return reply;
    }
    const shop = openShop(this.content, this.#state);
    const errand = this.#list;
    if (shop !== null && errand !== null) {
      this.#list = null;
      return errand;
    }
    if (this.#journey !== null && isTravelOpen(this.content, this.#state)) {
      const { placeId } = this.#journey;
      const isThere = this.content.travel.some((place) => place.id === placeId && isHere(this.#state, place));
      // A shrine leads everywhere but to itself. Whoever wanted to go there closes the list again.
      return isThere ? { type: 'continue' } : this.#journey;
    }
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
    const lines = lookup(this.content.scripts, scriptId, 'script');
    const question = lines[line];
    const spelling = openSpelling(this.content, this.#state);
    if (spelling !== null) {
      this.diary.seconds += TIME.order * spelling.word.length;
      return { type: 'spell', word: spelling.word };
    }
    if (question?.op !== 'ask') {
      return { type: 'continue' };
    }
    const options = question.options.filter(({ when = [] }) => meets(this.#state.flags, when));
    if (typeof answer === 'number') {
      return { type: 'choose', option: Math.min(answer, options.length - 1) };
    }
    if (typeof answer === 'string') {
      return { type: 'choose', option: Math.max(options.findIndex(({ label }) => label === answer), 0) };
    }
    // What follows each answer stands below the question, in the same order.
    const wanted = lines.findIndex((one, index) => index > line && answer(one));
    const option = options.findLastIndex(({ target }) => target <= wanted);
    return { type: 'choose', option: Math.max(option, 0) };
  }

  /** How things stand right now. */
  #standing(): ChapterNote {
    const { battles, defeats, rounds, plainRounds, earned, spent, seconds } = this.diary;
    const { gold } = this.#state;
    return { battles, defeats, rounds, plainRounds, earned, spent, seconds, level: this.level, gold };
  }

  /** @param foes Whoever stood there before all of this happened, if it was in a battle. */
  #note(events: readonly GameEvent[], foes: readonly Foe[] = []): void {
    const { diary } = this;
    const enemyOf = ({ side, index }: Who): Enemy | undefined =>
      side === 'foes' ? lookup(this.content.enemies, (foes[index] as Foe).enemyId, 'enemy') : undefined;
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
          // Whoever loses a trial has lost nothing, and can try again on the spot.
          diary.defeats += Number(event.isTrial !== true);
          break;
        case 'chapterBegan':
          diary.chapters.push(this.#standing());
          break;
        default:
          break;
      }
      const { time } = beatOf(this.content, event, () => '', enemyOf);
      diary.seconds += time === 'press' ? TIME.press : (time * beatMs('normal')) / 1000;
    }
  }
}
