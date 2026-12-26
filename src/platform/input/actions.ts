/** Everything the player can do, whatever device they use. */
export const ACTIONS = ['up', 'down', 'left', 'right', 'confirm', 'cancel'] as const;

/** One thing the player can do. */
export type Action = (typeof ACTIONS)[number];

/** One of the four actions that point somewhere. */
export type DirectionAction = Extract<Action, 'up' | 'down' | 'left' | 'right'>;

/** Which keys do what, by their place on the keyboard rather than their letter. */
export const KEYS: Readonly<Record<string, Action>> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Enter: 'confirm',
  Space: 'confirm',
  KeyZ: 'confirm',
  KeyE: 'confirm',
  Escape: 'cancel',
  Backspace: 'cancel',
  KeyX: 'cancel',
};

const isDirection = (action: Action): action is DirectionAction =>
  action !== 'confirm' && action !== 'cancel';

const FIRST_REPEAT_MS = 340;
const NEXT_REPEAT_MS = 110;

/**
 * Remembers what is held down. Two devices can hold the same action, and it is
 * only let go once both have released it.
 */
export class ActionState {
  readonly #holders = new Map<Action, Set<string>>();
  readonly #fresh = new Set<Action>();
  #order: DirectionAction[] = [];
  /** A direction that may be over before the frame is, as with a quick tap. */
  #tapped: DirectionAction | null = null;
  #untilRepeat = 0;
  #repeated = false;
  /** Whether the direction held was meant for something other than a cursor. */
  #isStale = false;

  /** The direction held down. The one pressed last wins. */
  get direction(): DirectionAction | null {
    return this.#order.at(-1) ?? this.#tapped;
  }

  /** Whether an action was pressed since the last frame. */
  isFresh(action: Action): boolean {
    return this.#fresh.has(action);
  }

  /** The direction for moving a cursor: once at first, then again while held. */
  get cursor(): DirectionAction | null {
    const direction = this.direction;
    return direction !== null && (this.#fresh.has(direction) || (this.#repeated && !this.#isStale))
      ? direction
      : null;
  }

  /** A key, button or finger goes down. */
  press(source: string, action: Action): void {
    const holders = this.#holders.get(action) ?? new Set<string>();
    if (holders.has(source)) {
      return;
    }
    if (holders.size === 0) {
      this.#fresh.add(action);
      if (isDirection(action)) {
        this.#order.push(action);
        this.#tapped = action;
        this.#untilRepeat = FIRST_REPEAT_MS;
        this.#isStale = false;
      }
    }
    this.#holders.set(action, holders.add(source));
  }

  /** A key, button or finger goes up. */
  release(source: string, action: Action): void {
    const holders = this.#holders.get(action);
    if (holders?.delete(source) === true && holders.size === 0) {
      this.#order = this.#order.filter((held) => held !== action);
    }
  }

  /**
   * Keeps the direction held right now from moving a cursor until it is pressed
   * again. Call this when a menu opens, or it would run off while the player
   * still means to walk.
   */
  stopRepeating(): void {
    this.#isStale = true;
  }

  /** Lets go of everything, for example when the window loses focus. */
  releaseAll(): void {
    this.#holders.clear();
    this.#order = [];
    this.#tapped = null;
  }

  /** Call once at the end of every frame. */
  endFrame(ms: number): void {
    this.#fresh.clear();
    this.#tapped = null;
    this.#repeated = false;
    if (this.direction !== null) {
      this.#untilRepeat -= ms;
      if (this.#untilRepeat <= 0) {
        this.#repeated = true;
        this.#untilRepeat = NEXT_REPEAT_MS;
      }
    }
  }
}

/** The parts of a gamepad that matter here. */
export interface PadLike {
  readonly buttons: readonly { readonly pressed: boolean }[];
  readonly axes: readonly number[];
}

const PAD_BUTTONS: readonly (readonly [index: number, action: Action])[] = [
  [0, 'confirm'],
  [1, 'cancel'],
  [9, 'cancel'],
  [12, 'up'],
  [13, 'down'],
  [14, 'left'],
  [15, 'right'],
];
const DEAD_ZONE = 0.5;

/** What is held down on a gamepad with the standard layout. */
export function padActions(pad: PadLike): ReadonlySet<Action> {
  const held = new Set<Action>();
  for (const [index, action] of PAD_BUTTONS) {
    if (pad.buttons[index]?.pressed === true) {
      held.add(action);
    }
  }
  const [x = 0, y = 0] = pad.axes;
  if (Math.abs(x) > DEAD_ZONE && Math.abs(x) >= Math.abs(y)) {
    held.add(x < 0 ? 'left' : 'right');
  } else if (Math.abs(y) > DEAD_ZONE) {
    held.add(y < 0 ? 'up' : 'down');
  }
  return held;
}
