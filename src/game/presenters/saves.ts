import type { GameContent } from '../../content/types';
import { readSave, writeSave, type Save, type SaveReading } from '../../core/save/save';

/** The places a game can be saved in. The last one is filled by the game itself. */
export const SLOTS = ['save-1', 'save-2', 'save-3', 'autosave'] as const;

/** One of the places for a saved game. */
export type Slot = (typeof SLOTS)[number];

/** The slot that the game fills by itself. */
export const AUTOSAVE = 'autosave' satisfies Slot;

/** What is in a slot. Null when it is empty. */
export type SlotReading = SaveReading | null;

/** Where texts are kept between visits. */
export interface TextStore {
  read(name: string): string | null;
  write(name: string, text: string): boolean;
}

/**
 * The saved games. Some browsers refuse to keep anything, so the saves of this
 * visit are remembered here as well.
 */
export class SaveSlots {
  readonly #kept = new Map<Slot, string>();
  #isKeeping = true;

  constructor(
    private readonly content: GameContent,
    private readonly store: TextStore,
  ) {}

  /** Whether saves will still be there on the next visit, as far as the last one tells. */
  get isKeeping(): boolean {
    return this.#isKeeping;
  }

  /** Reads a slot. */
  read(slot: Slot): SlotReading {
    const text = this.#kept.get(slot) ?? this.store.read(slot);
    return text === null ? null : readSave(this.content, text);
  }

  /** Fills a slot. Tells whether the browser agreed to keep it. */
  write(slot: Slot, save: Save): boolean {
    const text = writeSave(save);
    this.#kept.set(slot, text);
    this.#isKeeping = this.store.write(slot, text);
    return this.#isKeeping;
  }

  /** Whether there is anything in any slot, even if it is damaged. */
  get isEmpty(): boolean {
    return SLOTS.every((slot) => this.read(slot) === null);
  }

  /** Whether a story flag is set in any of the games. */
  hasEver(flag: string): boolean {
    return this.#games.some(({ state }) => state.flags[flag] === true);
  }

  /** The game that was saved last, or null when there is none that can be read. */
  get newest(): Save | null {
    return this.#games.reduce<Save | null>(
      (best, save) => (best === null || save.savedAt > best.savedAt ? save : best),
      null,
    );
  }

  /** Every game that can be read. */
  get #games(): readonly Save[] {
    return SLOTS.map((slot) => this.read(slot)).flatMap((reading) =>
      reading?.isOk === true ? [reading.save] : [],
    );
  }
}

const LINE = 64;

/** A save as text that survives being copied, mailed and pasted. */
export function toTransfer(save: Save): string {
  const letters = Array.from(new TextEncoder().encode(writeSave(save)), (byte) =>
    String.fromCharCode(byte),
  );
  return (btoa(letters.join('')).match(new RegExp(`.{1,${LINE}}`, 'g')) as string[]).join('\n');
}

/** Reads a save from text that a player has pasted. */
export function fromTransfer(content: GameContent, text: string): SaveReading {
  try {
    const bytes = Uint8Array.from(atob(text.replaceAll(/\s/g, '')), (letter) => letter.charCodeAt(0));
    return readSave(content, new TextDecoder().decode(bytes));
  } catch {
    return { isOk: false, why: 'damaged' };
  }
}
