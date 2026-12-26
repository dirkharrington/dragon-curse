import { BLOB_MASKS } from '../../src/core/world/autotile';
import { Canvas } from './canvas';
import type { Colour } from './palette';

/** The width and height of a tile in pixels. */
export const TILE = 16;

const GRASS_TUFTS: readonly (readonly [number, number, 0 | 1][])[] = [
  [[3, 4, 0], [11, 10, 1]],
  [[8, 3, 1], [2, 11, 0], [12, 13, 0]],
  [[12, 5, 0]],
  [[5, 8, 1], [13, 2, 0]],
  [],
  [[9, 11, 0], [3, 2, 1]],
];

/** Plain grass, which soft-edged ground lies on. */
export const grass = (variant: number): Canvas => {
  const canvas = new Canvas(TILE, TILE).rect(0, 0, TILE, TILE, 'leaf2');
  for (const [x, y, light] of GRASS_TUFTS[variant] as (typeof GRASS_TUFTS)[number]) {
    const colour: Colour = light === 1 ? 'leaf3' : 'leaf1';
    canvas.set(x, y, colour).set(x + 1, y + 1, colour).set(x + 2, y, colour);
    canvas.set(x - 1, y - 1, light === 1 ? 'leaf3' : 'leaf2');
  }
  return canvas;
};

/** The numbers of the different pictures of grass. */
export const GRASS_VARIANTS: readonly number[] = GRASS_TUFTS.map((_, index) => index);

/** A gentle wobble that lines up with itself from one tile to the next. */
const wobble = (along: number, seed: number): number =>
  Math.sin(((along + 0.5) / TILE) * Math.PI * 2 + seed) * 0.8 +
  Math.sin(((along + 0.5) / TILE) * Math.PI * 6 + seed * 2) * 0.5;

/** How far a pixel lies inside a shape, given which neighbours belong to it. */
export const depthInside = (x: number, y: number, mask: number): number => {
  const north = y + 0.5 + wobble(x, 0);
  const south = TILE - y - 0.5 + wobble(x, 2);
  const west = x + 0.5 + wobble(y, 4);
  const east = TILE - x - 0.5 + wobble(y, 1);
  const has = (bit: number): boolean => (mask & bit) !== 0;
  let depth = Infinity;
  if (!has(1)) depth = Math.min(depth, north);
  if (!has(4)) depth = Math.min(depth, east);
  if (!has(16)) depth = Math.min(depth, south);
  if (!has(64)) depth = Math.min(depth, west);

  const corner = (a: number, b: number, bitA: number, bitB: number, bitCorner: number): void => {
    const radius = 6;
    if (!has(bitA) && !has(bitB) && a < radius && b < radius) {
      depth = Math.min(depth, radius - Math.hypot(radius - a, radius - b));
    } else if (has(bitA) && has(bitB) && !has(bitCorner)) {
      depth = Math.min(depth, Math.hypot(a, b));
    }
  };
  corner(north, west, 1, 64, 128);
  corner(north, east, 1, 4, 2);
  corner(south, west, 16, 64, 32);
  corner(south, east, 16, 4, 8);
  return depth;
};

/** Colours a pixel that lies inside a shape. */
export type Fill = (x: number, y: number, depth: number, mask: number) => Colour;

/** A shape with soft edges. `edge` is how far it stays away from its neighbours. */
export const blob =
  (
    edge: number,
    fill: Fill,
    rim: (depth: number, y: number, mask: number) => Colour | null,
    ground: () => Canvas = () => grass(4),
    shade: Colour = 'leaf1',
  ) =>
  (mask: number): Canvas =>
    ground().paint((x, y, under) => {
      const depth = depthInside(x, y, mask);
      if (depth < edge) {
        return depth > edge - 1.1 ? shade : under;
      }
      return rim(depth - edge, y, mask) ?? fill(x, y, depth - edge, mask);
    });

/** The top of a wall seen from above: darkness, with a rim where the wall ends. */
export const wallTop = (line: Colour) => (mask: number): Canvas => {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  return new Canvas(TILE, TILE).paint((x, y) => {
    const rim =
      (!has(1) && y < 2) ||
      (!has(4) && x > 13) ||
      (!has(16) && y > 13) ||
      (!has(64) && x < 2) ||
      (has(1) && has(64) && !has(128) && x < 2 && y < 2) ||
      (has(1) && has(4) && !has(2) && x > 13 && y < 2) ||
      (has(16) && has(64) && !has(32) && x < 2 && y > 13) ||
      (has(16) && has(4) && !has(8) && x > 13 && y > 13);
    return rim ? line : 'ink';
  });
};

/** One picture for each of the 47 ways neighbours can lie. */
export const eachMask = (draw: (mask: number) => Canvas): Canvas[] => BLOB_MASKS.map(draw);

/** The pictures of one terrain. */
export interface Drawing {
  readonly tiles: readonly Canvas[];
  /** How many of the tiles belong to one moment of an animation. */
  readonly perFrame: number;
}

/** Pictures that do not move. */
export const still = (tiles: readonly Canvas[]): Drawing => ({ tiles, perFrame: tiles.length });
