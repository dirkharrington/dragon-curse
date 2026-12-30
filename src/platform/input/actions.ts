/** What menus and pages listen to. */
export const MENU_ACTIONS = ['up', 'down', 'left', 'right', 'confirm', 'cancel'] as const;

/** One of them. */
export type MenuAction = (typeof MENU_ACTIONS)[number];

/** Everything the player can do, whatever device they use. The last two move large text. */
export const ACTIONS = [...MENU_ACTIONS, 'map', 'textUp', 'textDown'] as const;

/** One thing the player can do. */
export type Action = (typeof ACTIONS)[number];

/** One of the four actions that point somewhere. */
export type DirectionAction = Extract<Action, 'up' | 'down' | 'left' | 'right'>;

const DIRECTIONS: readonly Action[] = ['up', 'down', 'left', 'right'];

const isDirection = (action: Action): action is DirectionAction => DIRECTIONS.includes(action);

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

  /** Whether an action is held down right now. */
  isHeld(action: Action): boolean {
    return (this.#holders.get(action)?.size ?? 0) > 0;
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
