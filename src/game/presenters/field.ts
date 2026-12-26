import type { Command, GameEvent } from '../../core/state/events';
import { lookup } from '../../core/state/lookup';
import { isFree, leaderOf, type GameState } from '../../core/state/state';
import type { Direction, Point } from '../../core/world/direction';
import { personInFront, visibleActors } from '../../core/world/explore';
import type { WorldMap } from '../../core/world/map';
import type { GameContent } from '../../content/types';
import type { DialogueModel, Message } from './dialogue';
import type { Session } from './session';
import { cameraScroll, TILE_SIZE } from './view';

/** How long one step takes. */
export const STEP_MS = 160;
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
}

/** What the settings decide about the walk. */
export interface Pace {
  readonly lettersPerSecond: number;
  /** How much each step counts towards the next battle. */
  readonly encounterRate: number;
}

/** Something the screen or the speakers have to do. */
export type FieldSignal =
  | { readonly type: 'sound'; readonly soundId: string }
  /** The map has to be drawn again. Call `arrive` when it is visible. */
  | { readonly type: 'mapChanged' }
  /** Props may have appeared or gone, such as an opened chest. */
  | { readonly type: 'propsChanged' }
  /** The player wants to see the menu. */
  | { readonly type: 'menuOpened' }
  /** A battle begins. Nothing moves until `comeBack`. */
  | { readonly type: 'battleOpened'; readonly start: GameEvent }
  /** A shop opens. Nothing moves until `comeBack`. */
  | { readonly type: 'shopOpened' }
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
}

/** What the dialogue box shows for an event, or null when it shows nothing. */
export function messageOf(event: GameEvent, items: GameContent['items']): Message | null {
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
    case 'repellentFaded':
      return { speaker: null, text: 'The smell of bitterroot has worn off.' };
    default:
      return null;
  }
}

const WALK_CYCLE = [1, 0, 2, 0] as const;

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
  #step: { readonly from: Point; readonly to: Point; elapsed: number } | null = null;
  #waiting = 0;
  /** Whether a script is waiting for the pause to end. */
  #isScriptWaiting = false;
  /** Whether a message is on the screen that nobody has confirmed yet. */
  #isReading = false;
  #travelling = false;
  /** Whether a battle or a shop is open instead. */
  #isAway = false;
  #isSaveDue = false;
  #turned: Readonly<Record<string, Direction>> = {};
  #bumped: Direction | null = null;
  /** A button pressed during a step, which counts when the step is over. */
  #wish: 'talk' | 'menu' | null = null;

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

  /** Whether the player can walk right now. */
  get isFree(): boolean {
    return (
      isFree(this.state) &&
      this.#queue.length === 0 &&
      !this.dialogue.isOpen &&
      this.#step === null &&
      !this.#travelling &&
      this.#waiting <= 0
    );
  }

  /** Whether the hero is between two maps. Nothing on the screen moves until `arrive`. */
  get isTravelling(): boolean {
    return this.#travelling;
  }

  /** The hero, part of the way between two squares while walking. */
  get hero(): Figure {
    const { position, steps } = this.state;
    const progress = this.#step === null ? 1 : Math.min(1, this.#step.elapsed / STEP_MS);
    const { from, to } = this.#step ?? { from: position, to: position };
    const cycle = (steps % 2) * 2 + (progress < 0.5 ? 0 : 1);
    return {
      id: 'hero',
      sprite: lookup(this.session.content.heroes, leaderOf(this.state).id, 'hero').sprite,
      x: (from.x + (to.x - from.x) * progress) * TILE_SIZE,
      y: (from.y + (to.y - from.y) * progress) * TILE_SIZE,
      facing: position.facing,
      frame: this.#step === null ? 0 : (WALK_CYCLE[cycle] as 0 | 1 | 2),
    };
  }

  /** Everyone else on the map. */
  get actors(): readonly Figure[] {
    return visibleActors(this.map, this.state.flags).map((actor) => ({
      id: actor.id,
      sprite: actor.sprite,
      x: actor.x * TILE_SIZE,
      y: actor.y * TILE_SIZE,
      facing: this.#turned[actor.id] ?? actor.facing,
      frame: 0,
    }));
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
    const { map, hero } = this;
    return cameraScroll(
      { x: hero.x + TILE_SIZE / 2, y: hero.y + TILE_SIZE / 2 },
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
   * Goes on after a battle or a shop. The map may be another one now, because a
   * lost battle ends at the last shrine.
   *
   * @param events What is left to show.
   */
  comeBack(events: readonly GameEvent[] = []): void {
    this.#isAway = false;
    this.#mapId = this.state.position.mapId;
    this.#queue.push(...events.filter(({ type }) => type !== 'mapChanged'));
    this.#isSaveDue = true;
    this.#do({ type: 'continue' });
  }

  /** Lets time pass and reacts to the player. */
  update(ms: number, input: FieldInput, pace: Pace): readonly FieldSignal[] {
    const signals: FieldSignal[] = [];
    if (this.#travelling || this.#isAway) {
      return signals;
    }

    if (this.#step !== null && (input.confirm || input.cancel)) {
      this.#wish = input.cancel ? 'menu' : 'talk';
    }
    const isPausing = this.#waiting > 0;
    const spare = this.#walk(ms);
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
      this.#act(input, pace.encounterRate, spare, signals);
    }
    if (this.#step === null) {
      this.#wish = null;
    }
    return signals;
  }

  /** Moves the hero along. Returns the time left over after finishing a step. */
  #walk(ms: number): number {
    if (this.#step === null) {
      return 0;
    }
    this.#step.elapsed += ms;
    if (this.#step.elapsed < STEP_MS) {
      return 0;
    }
    const spare = this.#step.elapsed - STEP_MS;
    this.#step = null;
    return spare;
  }

  #act(input: FieldInput, encounterRate: number, spare: number, signals: FieldSignal[]): void {
    if (input.cancel || this.#wish === 'menu') {
      signals.push({ type: 'menuOpened' });
      return;
    }
    if (input.confirm || this.#wish === 'talk') {
      this.#do({ type: 'interact' });
    } else if (input.direction !== null) {
      this.#do({ type: 'move', direction: input.direction, encounterRate });
    } else {
      this.#bumped = null;
      return;
    }
    this.#play(signals);
    if (this.#step !== null) {
      // Carry the spare time over, so that walking on stays smooth.
      (this.#step as { elapsed: number }).elapsed = Math.min(spare, STEP_MS - 1);
    }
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
      case 'moved':
        this.#bumped = null;
        this.#step = { from: event.from, to: event.to, elapsed: 0 };
        break;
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
        this.#mapId = event.to.mapId;
        this.#turned = {};
        signals.push({ type: 'sound', soundId: 'door' }, { type: 'mapChanged' });
        break;
      case 'actorTurned':
        this.#turned = { ...this.#turned, [event.actorId]: event.direction };
        break;
      case 'said':
      case 'asked':
      case 'itemGained':
      case 'bagFull':
      case 'goldGained':
      case 'repellentFaded':
        this.dialogue.show(messageOf(event, this.session.content.items) as Message);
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
        this.dialogue.close();
        this.#isAway = true;
        signals.push({ type: 'shopOpened' });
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
        this.#turned = {};
        break;
      default:
        // The rest belongs to other screens.
        break;
    }
  }
}
