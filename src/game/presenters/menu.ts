/** One line of a menu. */
export interface MenuItem {
  readonly id: string;
  readonly label: string;
  /** Shown at the right end of the line, such as the value of a setting. */
  readonly value?: string;
}

/** A list with a cursor that wraps around at both ends. */
export class MenuModel {
  #index = 0;

  constructor(private readonly list: readonly MenuItem[]) {
    if (list.length === 0) {
      throw new RangeError('A menu needs at least one line');
    }
  }

  /** The lines, from top to bottom. */
  get items(): readonly MenuItem[] {
    return this.list;
  }

  /** The line the cursor is on, counted from 0. */
  get index(): number {
    return this.#index;
  }

  /** The line the cursor is on. */
  get selected(): MenuItem {
    return this.list[this.#index] as MenuItem;
  }

  /** Moves the cursor up (negative) or down. Tells whether it moved. */
  move(by: number): boolean {
    const before = this.#index;
    const count = this.list.length;
    this.#index = (((before + by) % count) + count) % count;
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
