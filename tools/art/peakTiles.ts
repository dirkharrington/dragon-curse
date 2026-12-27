import { BLOB_MASKS } from '../../src/core/world/autotile';
import { Canvas, noise } from './canvas';
import type { Colour } from './palette';
import { blob, depthInside, eachMask, still, TILE, wallTop, type Drawing } from './tileKit';

/** Ash, as soft as flour. Here and there something in it still glows. */
const ashAt = (x: number, y: number, variant: number): Colour => {
  const clump = noise(x >> 1, y >> 1, 1900 + variant);
  if (variant === 4 && Math.hypot(x - 10, y - 6) < 1.2) return 'fire1';
  if (clump > 0.93) return 'stone2';
  if (clump < 0.12) return 'dusk';
  return clump > 0.62 || noise(x, y, 1910 + variant) > 0.9 ? 'stone1' : 'stone0';
};

const ash = (variant: number): Canvas => new Canvas(TILE, TILE).paint((x, y) => ashAt(x, y, variant));

/** The first ash that comes down on the snow. It looks as if somebody had rubbed something out. */
const ashFall = blob(
  1.2,
  (x, y) => {
    const clump = noise(x >> 1, y >> 1, 1920);
    return clump > 0.86 ? 'stone3' : clump > 0.4 ? 'stone2' : 'stone1';
  },
  (depth) => (depth < 1.4 ? 'stone2' : null),
  () => new Canvas(TILE, TILE).paint((x, y) => (noise(x, y, 1921) > 0.93 ? 'stone3' : 'stone4')),
  'stone3',
);

/** A path that the keepers swept every morning. Nobody has swept it for fifty years. */
const cinderPath = blob(
  1.4,
  (x, y) => {
    const slab = (x + (y >> 3) * 6) % 12;
    if (y % 8 === 7 || slab === 0) return 'bark0';
    if (y % 8 === 0 || slab === 1) return 'bark3';
    return noise(x, y, 1930) > 0.84 ? 'bark1' : 'bark2';
  },
  (depth) => (depth < 1 ? 'bark0' : null),
  () => ash(1),
  'dusk',
);

/** One moment of the mountain's own river. It moves more slowly than water, and does not stop for anybody. */
const lavaAt = (frame: number): ((mask: number) => Canvas) =>
  blob(
    1.6,
    (x, y, depth) => {
      if (depth < 1.6) return 'fire4';
      const drifting = [0, 1, 3][frame] as number;
      const [across, down] = [((x + drifting) / TILE) * Math.PI * 2, (y / TILE) * Math.PI * 2];
      const flow = Math.sin(across + Math.sin(down * 2) * 0.9) * 0.5 + Math.sin(down + across * 2 + 1) * 0.5;
      // Here and there a skin has formed on it, and is carried along.
      if (flow < -0.72) return 'fire1';
      if (flow > 0.82) return 'fire4';
      return flow > 0.1 || noise((x + drifting) % TILE, y, 1940) > 0.92 ? 'fire3' : 'fire2';
    },
    (depth, y, mask) => {
      const isBelowEdge = (mask & 1) === 0 && y < 8;
      if (isBelowEdge && depth < 2.4) return depth < 1.2 ? 'ink' : 'fire0';
      return depth < 0.9 + (frame === 1 ? 0.5 : 0) ? 'fire1' : null;
    },
    () => ash(2),
    'ink',
  );

/** Basalt, in columns, as regular as if somebody had thought of it. Nobody did. */
const basaltFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const column = x >> 2;
    const top = [1, 3, 0, 2][column] as number;
    if (y < top) return 'dusk';
    if (y === top) return 'stone2';
    if (y > 14) return 'ink';
    const across = x % 4;
    if (across === 0) return 'ink';
    if ((y + column * 5) % 9 === 8) return 'ink';
    if (across === 1) return y > 10 ? 'stone0' : 'stone1';
    return y > 11 || across === 3 ? 'dusk' : 'stone0';
  });

/** The same columns from above, fitted together like a floor. */
const basaltTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'stone1';
    if (depth < 2) return 'stone0';
    const row = y >> 2;
    const isJoint = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 0;
    if (isJoint) return 'ink';
    return noise((x + (row % 2) * 4) >> 3, row, 1950) > 0.72 ? 'stone0' : 'dusk';
  });

/** The floor of the keepers' halls: slabs of red stone, worn down in the middle by people in felt slippers. */
const keeperFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y === 15 || x === (variant % 2 === 0 ? 0 : 8)) return 'ink';
    if (y === 0) return 'bark1';
    const worn = noise(x >> 1, y >> 1, 1960 + variant);
    if (variant === 5 && Math.abs(Math.sin(x * 0.6) * 2 + 8 - y) < 0.7) return 'ink';
    return worn > 0.9 ? 'bark1' : worn < 0.14 ? 'dusk' : 'bark0';
  });

/** Felt, as thick as a thumb, so that nobody up there hears a step. The hem is sewn with copper thread. */
const felt = blob(
  1.2,
  (x, y, depth) => {
    if (depth < 3) return 'leaf0';
    const wool = noise(x, y, 1980);
    if ((x + y) % 8 === 0 && (x - y + 16) % 8 === 0) return 'leaf2';
    return wool > 0.93 ? 'leaf1' : wool < 0.12 ? 'dusk' : 'leaf0';
  },
  (depth) => (depth < 1 ? 'ink' : depth < 2.2 ? 'bark3' : null),
  () => keeperFloor(0),
  'ink',
);

/** Their walls. A line of copper runs through all of them, up and down, with a stud wherever it turns. */
const keeperFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return y === 0 ? 'bark3' : 'bark2';
    if (y > 13) return y === 14 ? 'bark0' : 'ink';
    const line = 6.5 - Math.sin((x / TILE) * Math.PI * 2) * 2.4;
    if (Math.hypot(x - 4, y - 4) < 1.4 || Math.hypot(x - 12, y - 9) < 1.4) return 'fire4';
    if (Math.abs(y - line) < 0.75) return 'fire3';
    if (y === 12) return 'bark0';
    return noise(x >> 1, y >> 1, 1970) > 0.8 ? 'bark2' : 'bark1';
  });

/** Ground and walls of Ashen Peak, outside and inside. */
export const PEAK_TILES: Readonly<Record<string, Drawing>> = {
  ash: still([0, 1, 2, 3, 4, 5].map(ash)),
  'ash-fall': still(eachMask(ashFall)),
  'cinder-path': still(eachMask(cinderPath)),
  lava: { tiles: [0, 1, 2].flatMap((frame) => eachMask(lavaAt(frame))), perFrame: BLOB_MASKS.length },
  'basalt-wall': still([basaltFace(), ...eachMask(basaltTop)]),
  'keeper-floor': still([0, 1, 2, 3, 4, 5].map(keeperFloor)),
  felt: still(eachMask(felt)),
  'keeper-wall': still([keeperFace(), ...eachMask(wallTop('bark2'))]),
};
