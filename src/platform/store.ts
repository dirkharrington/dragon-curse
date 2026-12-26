/** The part of the browser's storage that the game needs. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * Keeps small texts between visits. Browsers may refuse storage altogether, for
 * example in private windows, so nothing here ever throws.
 */
export class Store {
  readonly #storage: () => StorageLike;
  readonly #prefix: string;

  constructor(storage: () => StorageLike, prefix: string) {
    this.#storage = storage;
    this.#prefix = prefix;
  }

  /** The text kept under a name, or null when there is none or it cannot be read. */
  read(name: string): string | null {
    try {
      return this.#storage().getItem(this.#prefix + name);
    } catch {
      return null;
    }
  }

  /** Keeps a text. Tells whether that worked. */
  write(name: string, text: string): boolean {
    try {
      this.#storage().setItem(this.#prefix + name, text);
      return true;
    } catch {
      return false;
    }
  }
}
