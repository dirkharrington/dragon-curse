import type { Terrain } from '../../src/core/world/map';
import { TERRAINS } from '../../src/content/terrains';
import { BLOB_MASKS } from '../../src/core/world/autotile';
import type { TileSheet, TileRun } from '../../src/game/presenters/tiles';
import { Canvas, noise } from './canvas';
import type { Colour } from './palette';

/** The width and height of a tile in pixels. */
export const TILE = 16;
const COLUMNS = 16;

const GRASS_TUFTS: readonly (readonly [number, number, 0 | 1][])[] = [
  [[3, 4, 0], [11, 10, 1]],
  [[8, 3, 1], [2, 11, 0], [12, 13, 0]],
  [[12, 5, 0]],
  [[5, 8, 1], [13, 2, 0]],
  [],
  [[9, 11, 0], [3, 2, 1]],
];

const grass = (variant: number): Canvas => {
  const canvas = new Canvas(TILE, TILE).rect(0, 0, TILE, TILE, 'leaf2');
  for (const [x, y, light] of GRASS_TUFTS[variant] as (typeof GRASS_TUFTS)[number]) {
    const colour: Colour = light === 1 ? 'leaf3' : 'leaf1';
    canvas.set(x, y, colour).set(x + 1, y + 1, colour).set(x + 2, y, colour);
    canvas.set(x - 1, y - 1, light === 1 ? 'leaf3' : 'leaf2');
  }
  return canvas;
};

const meadow = (variant: number): Canvas => {
  const canvas = new Canvas(TILE, TILE).rect(0, 0, TILE, TILE, 'leaf2');
  for (let index = 0; index < 11; index += 1) {
    const x = Math.floor(noise(index, variant, 5) * 16);
    const y = Math.floor(noise(index, variant, 6) * 14) + 1;
    const colour: Colour = noise(index, variant, 7) > 0.4 ? 'leaf3' : 'leaf1';
    canvas.set(x, y, colour).set(x, y - 1, colour);
    if (noise(index, variant, 8) > 0.75) {
      canvas.set(x, y - 2, 'leaf4');
    }
  }
  return canvas;
};

/** A gentle wobble that lines up with itself from one tile to the next. */
const wobble = (along: number, seed: number): number =>
  Math.sin(((along + 0.5) / TILE) * Math.PI * 2 + seed) * 0.8 +
  Math.sin(((along + 0.5) / TILE) * Math.PI * 6 + seed * 2) * 0.5;

/** How far a pixel lies inside a shape, given which neighbours belong to it. */
const depthInside = (x: number, y: number, mask: number): number => {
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

type Fill = (x: number, y: number, depth: number, mask: number) => Colour;

const blob =
  (edge: number, fill: Fill, rim: (depth: number, y: number, mask: number) => Colour | null) =>
  (mask: number): Canvas =>
    grass(4).paint((x, y, under) => {
      const depth = depthInside(x, y, mask);
      if (depth < edge) {
        return depth > edge - 1.1 ? 'leaf1' : under;
      }
      return rim(depth - edge, y, mask) ?? fill(x, y, depth - edge, mask);
    });

const path = blob(
  2.2,
  (x, y) => {
    const grain = noise(x, y, 11);
    return grain > 0.94 ? 'bark2' : grain > 0.86 ? 'bark4' : 'bark3';
  },
  (depth) => (depth < 1 ? 'bark2' : null),
);

const soil = blob(
  1.4,
  (x, y) => {
    const row = y % 5;
    if (row === 0) return 'bark0';
    if (row === 1) return noise(x, y, 3) > 0.55 ? 'bark2' : 'bark1';
    return noise(x, y, 4) > 0.9 ? 'bark2' : 'bark1';
  },
  (depth) => (depth < 1 ? 'bark0' : null),
);

const COBBLES = [
  'jaaaaajbbbbbbjaa',
  'aabbbajbccbbbjab',
  'abcbbajbcbbbajab',
  'abbbbajbbbbaajaa',
  'aabbaajaaaaajjja',
  'jjjjjjjjjjjjjbbj',
  'bbbjaabbbbjabbbb',
  'ccbjabbccbajabcb',
  'cbbjabccbbajabbb',
  'bbajabbbbbajabba',
  'aajjaabbbaajjaaj',
  'jjbjjjjjjjjbbjjj',
  'jabbbbajabbbbbaj',
  'jabccbajabccbbaj',
  'jabcbbajabbbbaaj',
  'jjaaaajjjaaaajjj',
] as const;
const COBBLE_KEY: Readonly<Record<string, Colour>> = {
  j: 'stone1',
  a: 'stone2',
  b: 'stone2',
  c: 'stone3',
};

const cobble = blob(
  1.6,
  (x, y) => COBBLE_KEY[(COBBLES[y] as string)[x] as string] as Colour,
  (depth) => (depth < 1 ? 'stone0' : null),
);

/** Three pictures of moving water for every shape of shore. */
const water =
  (frame: number) =>
  (mask: number): Canvas =>
    blob(
      1.8,
      (x, y, depth) => {
        const shift = [0, 5, 10][frame] as number;
        const wave = (x + shift + (y >> 2) * 7) % 16;
        if (depth < 3.4) return 'sky2';
        if (y % 4 === 1 && wave < 5) return 'sky2';
        if (y % 8 === 5 && wave > 11 && wave < 14) return 'sky3';
        return 'sky1';
      },
      (depth, y, around) => {
        const underBank = (around & 1) === 0 && y < 8;
        if (depth < 1) return 'bark1';
        if (underBank && depth < 3.6) return depth < 2.4 ? 'bark2' : 'bark0';
        const foam = depth - (underBank ? 3.6 : 1);
        return foam < 0.9 + (frame === 1 ? 0.5 : 0) ? 'sky3' : null;
      },
    )(mask);

const planks = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const row = y >> 2;
    const seam = (row * 7 + variant * 5) % 16;
    if (y % 4 === 3) return 'bark1';
    if (x === seam) return 'bark1';
    if (y % 4 === 0 && x !== seam + 1) return noise(x >> 2, row, variant) > 0.35 ? 'bark3' : 'bark2';
    return noise(x, y, 20 + variant) > 0.93 ? 'bark1' : 'bark2';
  });

const flagstone = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const shift = y < 8 ? 0 : 8;
    const sx = (x + shift) % 16;
    const sy = y % 8;
    if (sy === 7 || sx === 15) return 'stone0';
    if (sy === 0 || sx === 0) return 'stone2';
    const grain = noise(x, y, 30 + variant);
    return grain > 0.98 ? 'stone0' : grain > 0.95 ? 'stone2' : 'stone1';
  });

const bridge = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2 || y > 13) return y === 0 || y === 14 ? 'bark3' : 'bark0';
    if (x % 5 === 4) return 'bark0';
    if (x % 5 === 0) return 'bark4';
    return noise(x, y, 41) > 0.9 ? 'bark2' : 'bark3';
  });

const wallFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return y === 0 ? 'bark0' : 'bark1';
    if (y > 13) return y === 14 ? 'bark2' : 'bark0';
    if (y === 13) return 'bark3';
    if (y === 2) return 'bark3';
    return noise(x, y, 50) > 0.985 ? 'bark3' : 'bark4';
  });

const brickFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return 'ink';
    if (y > 14) return 'ink';
    const course = (y - 2) >> 2;
    const along = (x + (course % 2) * 4) % 8;
    if ((y - 2) % 4 === 3 || along === 7) return 'dusk';
    if ((y - 2) % 4 === 0) return noise(x >> 3, course, 55) > 0.4 ? 'stone2' : 'stone1';
    return noise((x + (course % 2) * 4) >> 3, course, 56) > 0.6 ? 'stone0' : 'stone1';
  });

const rockFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return 'ink';
    if (y > 14) return 'ink';
    const lump = Math.sin(((x + 0.5) / TILE) * Math.PI * 4 + Math.floor(y / 5) * 2) * 0.5 + 0.5;
    const shade = lump * 0.6 + (1 - y / 16) * 0.45 + (noise(x, y, 57) - 0.5) * 0.3;
    if (y % 5 === 4 && lump < 0.6) return 'dusk';
    return shade > 0.86 ? 'bark2' : shade > 0.42 ? 'bark1' : 'bark0';
  });

const earth = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const clod = noise(x >> 1, y >> 1, 60 + variant);
    if (clod > 0.95) return 'bark2';
    if (clod < 0.07) return 'bark0';
    return noise(x, y, 70 + variant) > 0.965 ? 'bark2' : 'bark1';
  });

/** The top of a wall seen from above: darkness, with a rim where the wall ends. */
const wallTop = (line: Colour) => (mask: number): Canvas => {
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

const eachMask = (draw: (mask: number) => Canvas): Canvas[] => BLOB_MASKS.map(draw);

interface Drawing {
  readonly tiles: readonly Canvas[];
  /** How many of the tiles belong to one moment of an animation. */
  readonly perFrame: number;
}

const still = (tiles: readonly Canvas[]): Drawing => ({ tiles, perFrame: tiles.length });

const DRAWINGS: Readonly<Record<string, Drawing>> = {
  grass: still(GRASS_TUFTS.map((_, index) => grass(index))),
  meadow: still([0, 1, 2, 3].map(meadow)),
  path: still(eachMask(path)),
  cobble: still(eachMask(cobble)),
  soil: still(eachMask(soil)),
  water: { tiles: [0, 1, 2].flatMap((frame) => eachMask(water(frame))), perFrame: BLOB_MASKS.length },
  planks: still([0, 1, 2].map(planks)),
  flagstone: still([0, 1].map(flagstone)),
  bridge: still([bridge()]),
  // The front of a wall comes first, then its top in every shape.
  wall: still([wallFace(), ...eachMask(wallTop('bark1'))]),
  'brick-wall': still([brickFace(), ...eachMask(wallTop('stone0'))]),
  'rock-wall': still([rockFace(), ...eachMask(wallTop('bark0'))]),
  earth: still([0, 1, 2, 3].map(earth)),
  void: still([new Canvas(TILE, TILE).rect(0, 0, TILE, TILE, 'ink')]),
};

/** Draws every ground tile, and lists where each terrain begins. */
export function buildTiles(terrains: readonly Terrain[] = TERRAINS): { canvas: Canvas; sheet: TileSheet } {
  const all: Canvas[] = [];
  const runs: Record<string, TileRun> = {};
  for (const { id, kind } of terrains) {
    const drawing = DRAWINGS[id];
    if (drawing === undefined) {
      throw new Error(`Nobody has drawn the terrain "${id}"`);
    }
    runs[id] = {
      kind,
      first: all.length,
      count: drawing.perFrame,
      frames: drawing.tiles.length / drawing.perFrame,
    };
    all.push(...drawing.tiles);
  }
  const canvas = new Canvas(COLUMNS * TILE, Math.ceil(all.length / COLUMNS) * TILE);
  all.forEach((tile, index) => {
    canvas.draw(tile, (index % COLUMNS) * TILE, Math.floor(index / COLUMNS) * TILE);
  });
  return { canvas, sheet: runs };
}
