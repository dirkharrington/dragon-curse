import { Canvas, dither, noise } from './canvas';
import type { Colour } from './palette';
import { blob, depthInside, eachMask, still, TILE, type Drawing } from './tileKit';

/** Heather. It is brown for eleven months, and then it surprises everybody. */
const moorAt = (x: number, y: number, variant: number): Colour => {
  const clump = noise(x >> 1, y >> 1, 3000 + variant);
  const sprig = noise(x, y, 3010 + variant);
  if (variant > 2 && clump > 0.7 && sprig > 0.5) return sprig > 0.86 ? 'plum2' : 'plum1';
  if (sprig > 0.95) return 'plum1';
  if (clump > 0.78) return 'leaf1';
  if (clump < 0.16) return 'bark0';
  return sprig < 0.12 ? 'bark1' : 'leaf0';
};

const moor = (variant: number): Canvas => new Canvas(TILE, TILE).paint((x, y) => moorAt(x, y, variant));

/** Two ruts, from one cart that comes on Thursdays. */
const moorPath = blob(
  1.6,
  (x, y, depth) => {
    const pebble = noise(x >> 1, y >> 1, 3020);
    if (depth < 3 && dither(x, y) > 0.7) return 'bark1';
    if (pebble > 0.93) return 'stone2';
    return pebble < 0.2 ? 'bark1' : 'bark2';
  },
  (depth) => (depth < 1 ? 'bark0' : null),
  () => moor(0),
  'bark0',
);

/** Boards that somebody polishes every morning, and then walks round. */
const spireFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const isDark = (x < 8) !== (y < 8);
    const [i, j] = [x % 8, y % 8];
    if (i === 7 || j === 7) return 'ink';
    if (i === 0 && j === 0) return isDark ? 'plum1' : 'stone1';
    const shine = noise((x + y) >> 1, (x - y + 32) >> 3, 3030 + variant) > 0.88;
    if (isDark) return shine ? 'plum1' : 'plum0';
    return shine ? 'stone0' : 'dusk';
  });

/** A runner from door to door, as straight as if it had been drawn with a ruler. It was. */
const spireRug = blob(
  1,
  (x, y, depth) => {
    if (depth >= 2.4 && depth < 3.4) return 'stone3';
    if ((x + y) % 8 === 0 && (x - y + 16) % 8 === 0) return 'sky1';
    return noise(x, y, 3040) > 0.92 ? 'sky1' : 'sky0';
  },
  (depth) => (depth < 1 ? 'ink' : null),
  () => spireFloor(0),
  'ink',
);

/** Paper on the walls, in rows of small neat writing. One should not begin to read it. */
const spireFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return y === 0 ? 'bark3' : 'bark1';
    if (y > 12) return y === 13 ? 'bark2' : y === 14 ? 'bark1' : 'ink';
    if (y === 2) return 'stone2';
    const row = y - 4;
    if (row % 3 === 0 && row < 9) {
      const word = noise(x >> 1, y, 3050);
      return word > 0.42 && x > 0 ? 'plum0' : 'bark4';
    }
    return noise(x, y, 3051) > 0.94 ? 'bark3' : 'bark4';
  });

const spireTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'bark3';
    if (depth < 2) return 'bark1';
    return depth < 3 ? 'ink' : 'dusk';
  });

/** What is left of a place when somebody has taken its word away. It is not dark. It is not anything. */
export const nothingAt = (x: number, y: number): Colour => {
  const drift = Math.sin(x * 0.3 + Math.sin(y * 0.24) * 1.4) * 0.5 + Math.sin(y * 0.36 + 1) * 0.5;
  if (drift > 0.62) return dither(x, y) > 0.5 ? 'stone4' : 'stone3';
  return drift < -0.6 && dither(x, y) > 0.6 ? 'stone2' : 'stone3';
};

const nothing = blob(
  1.4,
  (x, y) => nothingAt(x, y),
  (depth) => (depth < 1.2 ? 'stone2' : null),
  () => spireFloor(1),
  'ink',
);

/** The roof of the Spire: slates, and a circle that has been drawn with a great deal of chalk. */
const spireRoof = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const row = y >> 2;
    if (y % 4 === 3 || (x + (row % 2) * 4) % 8 === 0) return 'ink';
    if (y % 4 === 0) return 'stone1';
    return noise((x + (row % 2) * 4) >> 3, row, 3060 + variant) > 0.7 ? 'stone1' : 'stone0';
  });

/** Ground and walls of the moor, and of the tower that stands on it. */
export const SPIRE_TILES: Readonly<Record<string, Drawing>> = {
  moor: still([0, 1, 2, 3, 1, 4].map(moor)),
  'moor-path': still(eachMask(moorPath)),
  'spire-floor': still([0, 1, 2].map(spireFloor)),
  'spire-rug': still(eachMask(spireRug)),
  'spire-wall': still([spireFace(), ...eachMask(spireTop)]),
  nothing: still(eachMask(nothing)),
  'spire-roof': still([0, 1, 2].map(spireRoof)),
};
