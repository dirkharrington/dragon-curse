/**
 * Seeded randomness.
 *
 * Every roll in the game comes from here, so a saved game always replays the
 * same way. Each system has its own stream: walking an extra step changes the
 * next encounter, never the next battle.
 */

/** The independent streams of randomness. */
export const RNG_STREAMS = ['battle', 'loot', 'encounter'] as const;

/** The name of one stream. */
export type RngStream = (typeof RNG_STREAMS)[number];

/** The position of every stream, as plain numbers so that it can be saved. */
export type RngState = Readonly<Record<RngStream, number>>;

const UINT32 = 0x1_0000_0000;

/** Mixes one 32-bit number into another that looks unrelated to it. */
const scramble = (value: number): number => {
  let z = value >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
  z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
  return (z ^ (z >>> 15)) >>> 0;
};

/** Makes a fresh set of streams from one seed. */
export function createRng(seed: number): RngState {
  return {
    battle: scramble(seed + 0x9e3779b9),
    loot: scramble(seed + 0x3c6ef372),
    encounter: scramble(seed + 0xdaa66d2b),
  };
}

/** Rolls numbers from an `RngState`. Read `state` afterwards and store it. */
export class Dice {
  #state: Record<RngStream, number>;

  constructor(state: RngState) {
    this.#state = { ...state };
  }

  /** Where every stream has got to. */
  get state(): RngState {
    return { ...this.#state };
  }

  /** A number from 0 up to, but not including, 1. */
  fraction(stream: RngStream): number {
    const next = (this.#state[stream] + 0x9e3779b9) >>> 0;
    this.#state[stream] = next;
    return scramble(next) / UINT32;
  }

  /** A whole number from `min` to `max`, both included. */
  int(stream: RngStream, min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`Cannot roll a whole number from ${min} to ${max}`);
    }
    return min + Math.floor(this.fraction(stream) * (max - min + 1));
  }

  /** True with the given probability, where 0 is never and 1 is always. */
  chance(stream: RngStream, probability: number): boolean {
    return this.fraction(stream) < probability;
  }

  /** One entry of a list, all equally likely. */
  pick<T>(stream: RngStream, list: readonly T[]): T {
    if (list.length === 0) {
      throw new RangeError('Cannot pick from an empty list');
    }
    return list[this.int(stream, 0, list.length - 1)] as T;
  }

  /** One entry of a list, where twice the weight is twice as likely. */
  weighted<T extends { readonly weight: number }>(stream: RngStream, list: readonly T[]): T {
    const total = list.reduce((sum, { weight }) => sum + weight, 0);
    let left = this.fraction(stream) * total;
    const found = list.find(({ weight }) => (left -= weight) < 0);
    if (found === undefined) {
      throw new RangeError('Cannot pick from a list without any weight');
    }
    return found;
  }
}
