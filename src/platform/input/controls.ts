import type { Action } from './actions';
import {
  jobOf,
  LETTER_KEYS,
  readControls,
  USUAL,
  writeControls,
  type Chosen,
  type Device,
  type Letters,
} from './keys';

/** The part of a browser that knows the letters on a keyboard. Only some browsers have it. */
export interface KeyboardLayout {
  getLayoutMap(): Promise<Iterable<readonly [code: string, letter: string]>>;
}

interface Listener {
  readonly device: Device;
  readonly hear: (part: string) => void;
}

/** What the browser says about a key that only puts an accent on the next letter. */
const DEAD = 'Dead';

/**
 * Knows what every key and button does. While somebody waits for one, the next
 * that is pressed goes to them and does nothing else.
 */
export class Controls {
  /** Whether a gamepad is in use that the browser does not know, so that nobody can tell where its buttons are. */
  hasUnknownPad = false;
  #chosen: Chosen = USUAL;
  readonly #letters = new Map<string, string>();
  #listener: Listener | null = null;

  /** What was chosen. */
  get chosen(): Chosen {
    return this.#chosen;
  }

  /** The letters that this keyboard writes, as far as they are known. */
  get letters(): Letters {
    return this.#letters;
  }

  /** Everything worth keeping for the next visit. */
  get text(): string {
    return writeControls(this.#chosen, this.#letters);
  }

  /** Uses what was kept at an earlier visit. */
  restore(text: string | null): void {
    const { chosen, letters } = readControls(text);
    this.#chosen = chosen;
    for (const [code, letter] of letters) {
      // What this keyboard has told in the meantime is newer.
      if (!this.#letters.has(code)) {
        this.#letters.set(code, letter);
      }
    }
  }

  /** Uses something else from now on. */
  choose(chosen: Chosen): void {
    this.#chosen = chosen;
  }

  /** What a key or a button does, if anything. */
  jobOf(device: Device, part: string): Action | undefined {
    return jobOf(this.#chosen[device], part);
  }

  /** Waits for the next key or button of a device, whatever it is. */
  listen(device: Device, hear: (part: string) => void): void {
    this.#listener = { device, hear };
  }

  /** Does not wait any more. */
  stopListening(): void {
    this.#listener = null;
  }

  /** Whether somebody waits for a key or a button of a device. */
  isListeningTo(device: Device): boolean {
    return this.#listener?.device === device;
  }

  /** Hands a key or a button to whoever waits for it. Tells whether anybody did. */
  hear(device: Device, part: string): boolean {
    const listener = this.#listener;
    if (listener?.device !== device) {
      return false;
    }
    this.#listener = null;
    listener.hear(part);
    return true;
  }

  /**
   * Learns what a key writes.
   *
   * @param code The place of the key.
   * @param key What the browser says was typed.
   */
  learn(code: string, key: string): void {
    if (LETTER_KEYS.includes(code) && (key === DEAD || Array.from(key).length === 1)) {
      this.#letters.set(code, key === DEAD ? '' : key);
    }
  }

  /** Learns all letters at once, if the browser can tell. Otherwise they are learned one by one. */
  async askFor(layout: KeyboardLayout | undefined): Promise<void> {
    try {
      for (const [code, letter] of (await layout?.getLayoutMap()) ?? []) {
        this.learn(code, letter);
      }
    } catch {
      // Browsers may refuse this, for example inside another page.
    }
  }
}
