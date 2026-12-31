import type { Command, GameEvent } from '../../core/state/events';
import { lookup } from '../../core/state/lookup';
import { everybody, isFree, leaderOf, type GameState } from '../../core/state/state';
import { directionTo, stepFrom, type Direction, type Point } from '../../core/world/direction';
import { isSlippery, musicOf, personInFront, visibleActors } from '../../core/world/explore';
import type { WorldMap } from '../../core/world/map';
import type { Hero } from '../../core/party/hero';
import type { GameContent } from '../../content/types';
import type { DialogueModel, Message } from './dialogue';
import { pieceName } from './gear';
import { levelLines, spriteOf } from './party';
import type { Session } from './session';
import { cameraScroll, isBoxOnTop, isSignBelow, TILE_SIZE } from './view';

/** How long one step takes. */
export const STEP_MS = 160;
/** How long it takes to slide over one square of ice. */
export const SLIDE_MS = 100;
/** How long the screen stays dark while the party rests. */
export const REST_MS = 900;

/** What the player is pressing. */
export interface FieldInput {
  /** The direction held down, if any. */
  readonly direction: Direction | null;
  /** The direction pressed just now, for menus. */
  readonly pressed: Direction | null;
  readonly confirm: boolean;
  /** The button for going back, which opens the menu while walking. */
  readonly cancel: boolean;
  /** The button for the map, which opens it while walking. */
  readonly map: boolean;
}

/** What a button is pressed for while walking. */
type Wish = 'talk' | 'menu' | 'map';

const wishOf = ({ confirm, cancel, map }: FieldInput): Wish | null => {
  if (cancel) {
    return 'menu';
  }
  if (map) {
    return 'map';
  }
  return confirm ? 'talk' : null;
};

/** What the settings decide about the walk. */
export interface Pace {
  readonly lettersPerSecond: number;
  /** How much each step counts towards the next battle. */
  readonly encounterRate: number;
}

/** How a battle begins. */
export type BattleStart = Extract<GameEvent, { type: 'battleStarted' }>;

/** Something the screen or the speakers have to do. */
export type FieldSignal =
  | { readonly type: 'sound'; readonly soundId: string }
  /** The map has to be drawn again. Call `arrive` when it is visible. */
  | { readonly type: 'mapChanged' }
  /** Props may have appeared or gone, such as an opened chest. */
  | { readonly type: 'propsChanged' }
  /** The player wants to see the menu, or one page of it. */
  | { readonly type: 'menuOpened'; readonly page: 'menu' | 'map' }
  /** A battle begins. Nothing moves until `comeBack`. */
  | { readonly type: 'battleOpened'; readonly start: BattleStart }
  /** Another page opens. Nothing moves until `comeBack`. */
  | { readonly type: 'pageOpened'; readonly page: (typeof PAGES)[keyof typeof PAGES] }
  /** Another song may have to be played. */
  | { readonly type: 'musicChanged' }
  /** The ground shakes. */
  | { readonly type: 'shook'; readonly ms: number }
  /** Everything goes white for a moment. */
  | { readonly type: 'flashed'; readonly ms: number }
  /** Everyone sleeps for a moment. */
  | { readonly type: 'rested' }
  /** Something worth keeping has happened, and the game can be saved now. */
  | { readonly type: 'saveDue' };

/** A character as it should be drawn. `x` and `y` are in pixels. */
export interface Figure extends Point {
  readonly id: string;
  readonly sprite: string;
  readonly facing: Direction;
  /** 0 standing, 1 and 2 with one leg in front. */
  readonly frame: 0 | 1 | 2;
  /** Set for a ship, which has no shadow at its feet. */
  readonly isAfloat?: true;
}

/** What the dialogue box shows for an event, or null when it shows nothing. */
export function messageOf(
  event: GameEvent,
  content: GameContent,
  party: readonly Hero[] = [],
): Message | null {
  const { items, heroes } = content;
  switch (event.type) {
    case 'said':
      return { speaker: event.speaker, text: event.text };
    case 'asked':
      return { speaker: event.speaker, text: event.text, options: event.options };
    case 'itemGained': {
      const count = event.count > 1 ? ` (${event.count})` : '';
      return { speaker: null, text: `Found: ${lookup(items, event.itemId, 'item').name}${count}.` };
    }
    case 'bagFull': {
      const { name } = lookup(items, event.itemId, 'item');
      return { speaker: null, text: `You cannot carry another ${name}.` };
    }
    case 'goldGained':
      return { speaker: null, text: `You get ${event.amount} gold.` };
    case 'reforged':
      return { speaker: null, text: `Forged: ${pieceName({ items }, event.piece)}.` };
    case 'joined':
      return { speaker: null, text: `${lookup(heroes, event.heroId, 'hero').name} joins you!` };
    case 'xpGained':
      return { speaker: null, text: `You get ${event.xp} XP.` };
    case 'levelGained': {
      const { name } = lookup(heroes, (party[event.index] as Hero).id, 'hero');
      return { speaker: null, text: levelLines(content, name, event.gain).join(' ') };
    }
    case 'repellentFaded':
      return { speaker: null, text: 'The smell of bitterroot has worn off.' };
    default:
      return null;
  }
}

/** The legs of somebody who walks, one picture after the other. */
export const WALK_CYCLE = [1, 0, 2, 0] as const;

/** The legs of somebody who has taken some steps and is part of the way into the next. */
const frameOf = (steps: number, progress: number): Figure['frame'] =>
  WALK_CYCLE[(steps % 2) * 2 + (progress < 0.5 ? 0 : 1)] as Figure['frame'];

/** One square further, on foot or over ice. */
interface Step {
  readonly from: Point;
  readonly to: Point;
  readonly ms: number;
  readonly isSlide: boolean;
  elapsed: number;
}

/** How much of a step is done. */
const progressOf = (step: Step | null): number =>
  step === null ? 1 : Math.min(1, step.elapsed / step.ms);

/** Somebody else who walks because the story says so. */
interface Stroll {
  readonly actorId: string;
  /** Every square on the way, from where it begins. */
  readonly places: readonly Point[];
  readonly way: readonly Direction[];
  elapsed: number;
}

/** What is seen of the party at sea. */
const SHIP = 'ship';

const AT_HERO: Point = { x: 0, y: 0 };
/** The camera moves as fast as people walk, in pixels per millisecond. */
const GLANCE_SPEED = TILE_SIZE / STEP_MS;

/** Moves a number towards another one, but no further than it. */
const approach = (from: number, to: number, most: number): number =>
  from + Math.max(-most, Math.min(most, to - from));

/** Which page an event of a script opens. */
const PAGES = {
  shopOpened: 'shop',
  forgeOpened: 'forge',
  travelOpened: 'travel',
  spellOpened: 'spell',
  chapterBegan: 'chapter',
  creditsBegan: 'credits',
} as const;

/** Where somebody is on a walk. */
const strollAt = ({ places, way, elapsed }: Stroll): Point & Pick<Figure, 'facing' | 'frame'> => {
  const done = Math.min(Math.floor(elapsed / STEP_MS), way.length - 1);
  const progress = elapsed / STEP_MS - done;
  const [from, to] = [places[done], places[done + 1]] as readonly [Point, Point];
  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    facing: way[done] as Direction,
    frame: frameOf(done, progress),
  };
};

/**
 * Plays the rules out over time: steps take a moment, people speak one after
 * the other, and doors wait for the screen to fade.
 */
export class FieldModel {
  /** The box people speak in. */
  readonly dialogue: DialogueModel;

  /** The map on the screen, which the rules leave a moment before the hero does. */
  #mapId: string;
  #queue: GameEvent[];
  #step: Step | null = null;
  /** What is left of a moment after the end of a step, for the next one. */
  #spare = 0;
  /** Whether the latest step was a slide, which makes a sound only where it begins. */
  #wasSliding = false;
  /** The squares that the hero has left, the latest one first. The companions stand on them. */
  #trail: readonly Point[] = [];
  #waiting = 0;
  /** Whether a script is waiting for the pause to end. */
  #isScriptWaiting = false;
  /** Whether a message is on the screen that nobody has confirmed yet. */
  #isReading = false;
  #travelling = false;
  /** Whether a battle or another page is open instead. */
  #isAway = false;
  #isSaveDue = false;
  #turned: Readonly<Record<string, Direction>> = {};
  #stroll: Stroll | null = null;
  /** Where the story has led people who usually stand somewhere else. */
  #moved: Readonly<Record<string, Point>> = {};
  /** The song that the story plays instead of the one that belongs to the map. */
  #song: { readonly id: string | null } | null = null;
  /** How far the camera is from the hero right now, in pixels, and where it is going. */
  #glance: Point = AT_HERO;
  #goal: Point = AT_HERO;
  #bumped: Direction | null = null;
  /** A button pressed during a step, which counts when the step is over. */
  #wish: Wish | null = null;

  constructor(
    private readonly session: Session,
    /** What has happened already and is still to be shown, such as the opening. */
    events: readonly GameEvent[],
    dialogue: DialogueModel,
  ) {
    this.#mapId = session.state.position.mapId;
    this.#queue = [...events];
    this.dialogue = dialogue;
  }

  /** The state of the game. */
  get state(): GameState {
    return this.session.state;
  }

  /** The map to draw. */
  get map(): WorldMap {
    return lookup(this.session.content.maps, this.#mapId, 'map');
  }

  /** The song to play, or null for silence. */
  get music(): string | null {
    return this.#song === null ? musicOf(this.map, this.state.flags) : this.#song.id;
  }

  /** Whether the player can walk right now. */
  get isFree(): boolean {
    return this.isQuiet && this.#step === null && this.#stroll === null;
  }

  /** Whether a sign may come: nothing goes on but walking, and the story is not just coming to its end. */
  get hasTimeForSigns(): boolean {
    if (!this.isQuiet) {
      return false;
    }
    for (const { now } of this.session.content.endings) {
      if (this.state.flags[now] === true) {
        return false;
      }
    }
    return true;
  }

  /** Whether nothing goes on but walking. */
  get isQuiet(): boolean {
    return (
      isFree(this.state) &&
      this.#queue.length === 0 &&
      !this.dialogue.isOpen &&
      !this.#travelling &&
      this.#waiting <= 0
    );
  }

  /** Whether the hero is between two maps. Nothing on the screen moves until `arrive`. */
  get isTravelling(): boolean {
    return this.#travelling;
  }

  /** The hero, or the ship at sea, part of the way between two squares while moving. */
  get hero(): Figure {
    const { position, steps } = this.state;
    const progress = progressOf(this.#step);
    const { from, to } = this.#step ?? { from: position, to: position };
    return {
      id: 'hero',
      sprite:
        this.map.travel === 'ship'
          ? SHIP
          : spriteOf(this.session.content, leaderOf(this.state)),
      x: (from.x + (to.x - from.x) * progress) * TILE_SIZE,
      y: (from.y + (to.y - from.y) * progress) * TILE_SIZE,
      facing: position.facing,
      frame: this.#step === null || this.#step.isSlide ? 0 : frameOf(steps, progress),
      ...(this.map.travel === 'ship' ? { isAfloat: true } : {}),
    };
  }

  /**
   * The companions, each on the square that the one in front has just left. Those who have
   * not left the square of the one in front yet cannot be seen. Aboard a ship, nobody can.
   */
  get followers(): readonly Figure[] {
    if (this.map.travel === 'ship') {
      return [];
    }
    const { position, steps } = this.state;
    const party = everybody(this.state);
    const progress = progressOf(this.#step);
    return this.#trail.slice(0, party.length - 1).map((to, index) => {
      const from = this.#trail[index + 1] ?? to;
      const front = this.#trail[index - 1] ?? position;
      const isWalking = this.#step !== null && from !== to && !this.#isIce(from);
      const hero = party[index + 1] as Hero;
      return {
        id: `follower-${hero.id}`,
        sprite: spriteOf(this.session.content, hero),
        x: (from.x + (to.x - from.x) * progress) * TILE_SIZE,
        y: (from.y + (to.y - from.y) * progress) * TILE_SIZE,
        facing: from === to ? directionTo(to, front) : directionTo(from, to),
        frame: isWalking ? frameOf(steps, progress) : 0,
      };
    });
  }

  /** Whether somebody slides away from a square. */
  #isIce(at: Point): boolean {
    return isSlippery(this.session.content, this.map, at);
  }

  /** Everyone else on the map. */
  get actors(): readonly Figure[] {
    return visibleActors(this.map, this.state.flags).map((actor) => {
      const stroll = this.#stroll?.actorId === actor.id ? strollAt(this.#stroll) : null;
      const { x, y } = stroll ?? this.#moved[actor.id] ?? actor;
      return {
        id: actor.id,
        sprite: actor.sprite,
        x: x * TILE_SIZE,
        y: y * TILE_SIZE,
        facing: stroll?.facing ?? this.#turned[actor.id] ?? actor.facing,
        frame: stroll?.frame ?? 0,
      };
    });
  }

  /** The person the hero could talk to by pressing the button. */
  get listener(): Figure | null {
    if (!this.isFree) {
      return null;
    }
    const person = personInFront(this.session.content, this.state);
    return this.actors.find(({ id }) => id === person?.id) ?? null;
  }

  /** The upper left corner of what the camera sees, in pixels. */
  get scroll(): Point {
    return this.#scrollFrom(this.#glance);
  }

  /**
   * Whether the dialogue box goes to the top. When the camera looks at something else,
   * the box stays where it is, or it would cover what there is to see.
   */
  get isBoxOnTop(): boolean {
    return isBoxOnTop(this.#heroScreenY);
  }

  /** Whether a sign goes to the bottom, or it would cover the hero. */
  get isSignBelow(): boolean {
    return isSignBelow(this.#heroScreenY);
  }

  get #heroScreenY(): number {
    return this.hero.y - this.#scrollFrom(AT_HERO).y;
  }

  /** What the camera sees when it is a little way from the hero. */
  #scrollFrom(glance: Point): Point {
    const { map, hero } = this;
    return cameraScroll(
      { x: hero.x + TILE_SIZE / 2 + glance.x, y: hero.y + TILE_SIZE / 2 + glance.y },
      { width: map.width * TILE_SIZE, height: map.height * TILE_SIZE },
    );
  }

  /** The map whose name can be shown: null while it is dark, or someone is about to speak. */
  get place(): WorldMap | null {
    const isAboutToSpeak = this.state.script !== null && !this.dialogue.isOpen;
    return this.#travelling || isAboutToSpeak ? null : this.map;
  }

  /** Tells the model that the new map is on the screen. */
  arrive(): void {
    this.#travelling = false;
  }

  /**
   * Goes on after a battle or another page. The party may be somewhere else now, because a
   * lost battle ends at the last shrine, and one shrine leads to another. A word that was
   * spelled has already led the story on, so that only the rest of it is left to show.
   *
   * @param events What is left to show.
   */
  comeBack(events: readonly GameEvent[] = []): void {
    this.#isAway = false;
    const isElsewhere = events.some(({ type }) => type === 'mapChanged');
    if (isElsewhere || this.#mapId !== this.state.position.mapId) {
      this.#mapId = this.state.position.mapId;
      this.#trail = [];
      this.#forgetScene();
    }
    this.#queue.push(...events.filter(({ type }) => type !== 'mapChanged'));
    this.#isSaveDue = true;
    if (!events.some(({ type }) => type === 'spelled')) {
      this.#do({ type: 'continue' });
    }
  }

  /** Lets time pass and reacts to the player. */
  update(ms: number, input: FieldInput, pace: Pace): readonly FieldSignal[] {
    const signals: FieldSignal[] = [];
    if (this.#travelling || this.#isAway) {
      return signals;
    }

    if (this.#step !== null) {
      this.#wish = wishOf(input) ?? this.#wish;
    }
    const isPausing = this.#waiting > 0;
    this.#walk(ms);
    this.#lead(ms);
    this.#glance = {
      x: approach(this.#glance.x, this.#goal.x, ms * GLANCE_SPEED),
      y: approach(this.#glance.y, this.#goal.y, ms * GLANCE_SPEED),
    };
    this.#play(signals);

    if (isPausing) {
      this.#waiting -= ms;
      if (this.#waiting <= 0) {
        if (this.#isScriptWaiting) {
          this.#isScriptWaiting = false;
          this.#do({ type: 'continue' });
        }
        this.#play(signals);
      }
    } else if (this.dialogue.isOpen) {
      this.#talk(ms, input, pace.lettersPerSecond, signals);
    } else if (this.isFree) {
      if (this.#isSaveDue) {
        this.#isSaveDue = false;
        signals.push({ type: 'saveDue' });
      }
      this.#act(input, pace.encounterRate, signals);
    }
    if (this.#step === null) {
      this.#wish = null;
      this.#wasSliding = false;
    }
    this.#spare = 0;
    return signals;
  }

  /** Moves the hero along. The time left over after a step goes into the next one, so that it stays smooth. */
  #walk(ms: number): void {
    const step = this.#step;
    if (step === null) {
      return;
    }
    step.elapsed += ms;
    if (step.elapsed >= step.ms) {
      this.#spare = step.elapsed - step.ms;
      this.#step = null;
    }
  }

  /** Moves somebody else along. The script goes on when they have arrived. */
  #lead(ms: number): void {
    const stroll = this.#stroll;
    if (stroll === null) {
      return;
    }
    stroll.elapsed += ms;
    if (stroll.elapsed >= stroll.way.length * STEP_MS) {
      const { actorId, places, way } = stroll;
      this.#stroll = null;
      this.#moved = { ...this.#moved, [actorId]: places.at(-1) as Point };
      this.#turned = { ...this.#turned, [actorId]: way.at(-1) as Direction };
      this.#do({ type: 'continue' });
    }
  }

  /** Puts everybody back in their place, and leaves the music to the map. */
  #forgetScene(): void {
    this.#turned = {};
    this.#moved = {};
    this.#song = null;
    this.#goal = AT_HERO;
  }

  #act(input: FieldInput, encounterRate: number, signals: FieldSignal[]): void {
    const wish = wishOf(input) ?? this.#wish;
    if (wish === 'menu' || wish === 'map') {
      signals.push({ type: 'menuOpened', page: wish });
      return;
    }
    if (wish === 'talk') {
      this.#do({ type: 'interact' });
    } else if (input.direction !== null) {
      this.#do({ type: 'move', direction: input.direction, encounterRate });
    } else {
      this.#bumped = null;
      return;
    }
    this.#play(signals);
  }

  #talk(
    ms: number,
    input: FieldInput,
    lettersPerSecond: number,
    signals: FieldSignal[],
  ): void {
    if (this.dialogue.update(ms, lettersPerSecond) && this.dialogue.speaker !== null) {
      signals.push({ type: 'sound', soundId: 'speak' });
    }
    const step = input.pressed === 'up' ? -1 : input.pressed === 'down' ? 1 : 0;
    if (step !== 0 && this.dialogue.menu?.move(step) === true) {
      signals.push({ type: 'sound', soundId: 'cursor' });
    }
    // Going back reads on as well, but a question has to be answered.
    if (!input.confirm && !(input.cancel && this.dialogue.menu === null)) {
      return;
    }
    // Turning a page has no sound of its own, because the letters that follow do.
    const outcome = this.dialogue.confirm();
    if (outcome.type === 'finished') {
      this.#isReading = false;
      this.dialogue.close();
      this.#play(signals);
      if (this.#canPlay) {
        // Everything has been shown, so the script may go on.
        this.#do({ type: 'continue' });
        this.#play(signals);
      }
    } else if (outcome.type === 'chosen') {
      signals.push({ type: 'sound', soundId: 'confirm' });
      this.#isReading = false;
      this.#do({ type: 'choose', option: outcome.option });
      this.#play(signals);
    }
  }

  #do(command: Command): void {
    this.#queue.push(...this.session.do(command));
  }

  /** Whether nothing on the screen has to end before the next event is shown. */
  get #canPlay(): boolean {
    return (
      this.#step === null &&
      this.#stroll === null &&
      !this.#travelling &&
      !this.#isAway &&
      !this.#isReading &&
      this.#waiting <= 0
    );
  }

  /** Plays events until one of them takes time. */
  #play(signals: FieldSignal[]): void {
    while (this.#canPlay) {
      const event = this.#queue.shift();
      if (event === undefined) {
        return;
      }
      this.#show(event, signals);
    }
  }

  #show(event: GameEvent, signals: FieldSignal[]): void {
    switch (event.type) {
      case 'moved': {
        const { from, to } = event;
        const isSlide = this.#isIce(from);
        const ms = isSlide ? SLIDE_MS : STEP_MS;
        this.#bumped = null;
        this.#trail = [from, ...this.#trail].slice(0, everybody(this.state).length);
        this.#step = { from, to, ms, isSlide, elapsed: Math.min(this.#spare, ms - 1) };
        if (isSlide && !this.#wasSliding) {
          signals.push({ type: 'sound', soundId: 'slide' });
        }
        this.#wasSliding = isSlide;
        break;
      }
      case 'blocked':
        // One bump for each time the player walks into something.
        if (this.#bumped !== event.direction) {
          signals.push({ type: 'sound', soundId: 'bump' });
        }
        this.#bumped = event.direction;
        break;
      case 'mapChanged':
        this.#travelling = true;
        this.#isSaveDue = true;
        if (event.to.mapId !== this.#mapId) {
          signals.push({ type: 'sound', soundId: 'door' });
        }
        this.#mapId = event.to.mapId;
        this.#trail = [];
        this.#forgetScene();
        this.#glance = AT_HERO;
        signals.push({ type: 'mapChanged' });
        break;
      case 'actorTurned':
        this.#turned = { ...this.#turned, [event.actorId]: event.direction };
        break;
      case 'actorWalked': {
        this.dialogue.close();
        const { actorId, way } = event;
        const start = this.actors.find(({ id }) => id === actorId) as Figure;
        const places = way.reduce<Point[]>(
          (squares, direction) => [...squares, stepFrom(squares.at(-1) as Point, direction)],
          [{ x: start.x / TILE_SIZE, y: start.y / TILE_SIZE }],
        );
        this.#stroll = { actorId, places, way, elapsed: 0 };
        break;
      }
      case 'musicChanged':
        this.#song = { id: event.songId };
        signals.push({ type: 'musicChanged' });
        break;
      case 'looked': {
        const { x, y } = event.way.reduce<Point>(stepFrom, AT_HERO);
        this.#goal = { x: x * TILE_SIZE, y: y * TILE_SIZE };
        break;
      }
      case 'shook':
      case 'flashed':
        signals.push(event);
        break;
      case 'said':
      case 'asked':
      case 'itemGained':
      case 'bagFull':
      case 'goldGained':
      case 'xpGained':
      case 'reforged':
      case 'repellentFaded':
        this.dialogue.show(messageOf(event, this.session.content) as Message);
        this.#isReading = true;
        break;
      case 'joined':
      case 'levelGained':
        signals.push({ type: 'sound', soundId: 'level-up' });
        this.dialogue.show(messageOf(event, this.session.content, this.state.party) as Message);
        this.#isReading = true;
        break;
      case 'goldPaid':
        signals.push({ type: 'sound', soundId: 'coin' });
        break;
      case 'rested':
        this.dialogue.close();
        this.#isSaveDue = true;
        this.#waiting = REST_MS;
        signals.push({ type: 'rested' });
        break;
      case 'battleStarted':
        this.dialogue.close();
        this.#isAway = true;
        signals.push({ type: 'battleOpened', start: event });
        break;
      case 'shopOpened':
      case 'forgeOpened':
      case 'travelOpened':
      case 'spellOpened':
      case 'chapterBegan':
      case 'creditsBegan':
        this.dialogue.close();
        this.#isAway = true;
        signals.push({ type: 'pageOpened', page: PAGES[event.type] });
        break;
      case 'flagChanged':
        signals.push({ type: 'propsChanged' });
        break;
      case 'soundPlayed':
        signals.push({ type: 'sound', soundId: event.soundId });
        break;
      case 'waited':
        this.dialogue.close();
        this.#waiting = event.ms;
        this.#isScriptWaiting = true;
        break;
      case 'scriptEnded':
        this.dialogue.close();
        if (this.#song !== null) {
          signals.push({ type: 'musicChanged' });
        }
        this.#forgetScene();
        break;
      default:
        // The rest belongs to other screens.
        break;
    }
  }
}
