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
  /** The first line in sight, for when only some of them fit. */
  #first = 0;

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

  /**
   * The first line to show when only some fit. The list moves just as far as it
   * has to, so that what is in sight can be pointed at without running away.
   */
  follow(fits: number): number {
    const last = Math.max(0, this.list.length - fits);
    this.#first = Math.min(Math.max(this.#first, this.#index - fits + 1), this.#index, last);
    return this.#first;
  }

  /** The same list with other lines. The cursor and what is in sight stay where they were. */
  with(items: readonly Item[]): MenuModel<Item> {
    const next = new MenuModel(items, this.#index);
    next.#first = this.#first;
    return next;
  }
}

/** A place in a list that goes on at the other end. */
export function wrapAround(index: number, count: number): number {
  return ((index % count) + count) % count;
}
