import type { Point } from './direction';

/**
 * Picks which picture of a terrain to draw from what lies around it.
 *
 * Of the 256 ways eight neighbours can match, only 47 look different, because a
 * corner only shows when both sides next to it match.
 */

const N = 1;
const NE = 2;
const E = 4;
const SE = 8;
const S = 16;
const SW = 32;
const W = 64;
const NW = 128;

const NEIGHBOURS: readonly (readonly [bit: number, x: number, y: number])[] = [
  [N, 0, -1],
  [NE, 1, -1],
  [E, 1, 0],
  [SE, 1, 1],
  [S, 0, 1],
  [SW, -1, 1],
  [W, -1, 0],
  [NW, -1, -1],
];

/** Drops corners that cannot be seen. */
const simplify = (mask: number): number => {
  const has = (bits: number): boolean => (mask & bits) === bits;
  return (
    (mask & (N | E | S | W)) |
    (has(N | NE | E) ? NE : 0) |
    (has(S | SE | E) ? SE : 0) |
    (has(S | SW | W) ? SW : 0) |
    (has(N | NW | W) ? NW : 0)
  );
};

/** The 47 different surroundings, in the order the tile sheet holds them. */
export const BLOB_MASKS: readonly number[] = [
  ...new Set(Array.from({ length: 256 }, (_, mask) => simplify(mask))),
].sort((a, b) => a - b);

const INDEX_OF_MASK = new Map(BLOB_MASKS.map((mask, index) => [mask, index]));

/** Which of the eight neighbours of a square match, as one bit each. */
export function neighbourMask(at: Point, matches: (point: Point) => boolean): number {
  return NEIGHBOURS.reduce(
    (mask, [bit, x, y]) => (matches({ x: at.x + x, y: at.y + y }) ? mask | bit : mask),
    0,
  );
}

/** The place in the tile sheet, from 0 to 46, for a neighbour mask. */
export function blobIndex(mask: number): number {
  return INDEX_OF_MASK.get(simplify(mask)) as number;
}

/** A number from 0 to `count - 1` that is always the same for a square. */
export function variantAt(at: Point, count: number): number {
  let mixed = Math.imul(at.x + 1, 0x1f1f1f1f) ^ Math.imul(at.y + 1, 0x5bd1e995);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x85ebca6b);
  return ((mixed ^ (mixed >>> 13)) >>> 0) % count;
}
