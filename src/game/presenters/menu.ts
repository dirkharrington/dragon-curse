/** One line of a menu. */
export interface MenuItem {
  readonly id: string;
  readonly label: string;
  /** Shown at the right end of the line, such as the value of a setting. */
  readonly value?: string;
  /** Why the line cannot be picked right now. It is shown in grey. */
  readonly reason?: string | undefined;
}

/** A list with a cursor that wraps around at both ends. */
export class MenuModel<Item extends MenuItem = MenuItem> {
  #index: number;

  /**
   * Makes a list.
   *
   * @param start The line the cursor begins on, or the last one if there are fewer.
   */
  constructor(
    private readonly list: readonly Item[],
    start = 0,
  ) {
    if (list.length === 0) {
      throw new RangeError('A menu needs at least one line');
    }
    this.#index = Math.min(start, list.length - 1);
  }

  /** The lines, from top to bottom. */
  get items(): readonly Item[] {
    return this.list;
  }

  /** The line the cursor is on, counted from 0. */
  get index(): number {
    return this.#index;
  }

  /** The line the cursor is on. */
  get selected(): Item {
    return this.list[this.#index] as Item;
  }

  /** Moves the cursor up (negative) or down. Tells whether it moved. */
  move(by: number): boolean {
    const before = this.#index;
    this.#index = wrapAround(before + by, this.list.length);
    return this.#index !== before;
  }

  /** Puts the cursor on a line. Lines that do not exist are ignored. */
  select(index: number): boolean {
    if (this.list[index] === undefined || index === this.#index) {
      return false;
    }
    this.#index = index;
    return true;
  }
}

/** A place in a list that goes on at the other end. */
export function wrapAround(index: number, count: number): number {
  return ((index % count) + count) % count;
}

/** The first line to show when only some fit, so that the cursor stays in sight. */
export function firstShown(index: number, count: number, fits: number): number {
  return Math.max(0, Math.min(count - fits, index - Math.floor(fits / 2)));
}
