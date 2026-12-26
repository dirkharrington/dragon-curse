import { Canvas, noise } from './canvas';
import { blob, eachMask, still, TILE, wallTop, type Drawing } from './tileKit';

/** Pale stone in a chequered pattern, worn smooth. */
const marble = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const isLight = (x < 8) === (y < 8);
    const [sx, sy] = [x % 8, y % 8];
    if (sx === 7 || sy === 7) return 'stone1';
    const vein = Math.abs(((x + y * 2 + variant * 5) % 23) - 11) < 0.6 && noise(x, y, 150 + variant) > 0.5;
    if (vein) return isLight ? 'stone3' : 'stone2';
    if (isLight) return sy === 0 ? 'stone3' : 'stone2';
    return sy === 0 ? 'stone2' : 'stone1';
  });

/** The king's carpet, red with a golden hem. */
const carpet = blob(
  1.6,
  (x, y, depth) => {
    if (depth < 3) return 'fire1';
    const weave = (Math.abs((x % 8) - 4) + Math.abs((y % 8) - 4)) | 0;
    return weave === 1 ? 'fire2' : weave === 4 ? 'fire0' : 'fire1';
  },
  (depth) => (depth < 1 ? 'fire0' : depth < 2.2 ? 'fire4' : null),
  () => marble(0),
  'stone0',
);

/** Large, well cut blocks. The band along the top shows that this is a castle. */
const castleFace = (hasBand: boolean): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y > 14) return 'ink';
    if (hasBand && y < 4) return y === 0 ? 'ink' : y === 1 ? 'fire4' : y === 3 ? 'sky0' : 'sky1';
    if (!hasBand && y < 4) return y === 3 ? 'stone1' : x === 15 ? 'stone1' : y === 0 || x === 0 ? 'stone4' : 'stone3';
    const course = (y - 4) < 5 ? 0 : 1;
    const inRow = course === 0 ? y - 4 : y - 9;
    const along = (x + course * 8) % 16;
    if (inRow === 4 + course || along === 15) return 'stone1';
    if (inRow === 0 || along === 0) return 'stone4';
    return noise(x, y, 160) > 0.95 ? 'stone2' : 'stone3';
  });

/** A town wall seen from outside, with a walkway on top. */
const rampartFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y > 14) return 'ink';
    const course = y >> 2;
    const along = (x + (course % 2) * 4) % 8;
    if (y % 4 === 3 || along === 7) return 'stone0';
    if (y === 0) return 'stone3';
    return noise((x + (course % 2) * 4) >> 3, course, 161) > 0.55 ? 'stone2' : y % 4 === 0 ? 'stone2' : 'stone1';
  });

const rampartTop = (mask: number): Canvas => {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  return new Canvas(TILE, TILE).paint((x, y) => {
    const along = (at: number): boolean => at % 8 < 5;
    // Battlements stand on every side that looks out.
    if (!has(1) && y < 4) return y === 3 ? 'stone0' : along(x) ? (y === 0 ? 'stone4' : 'stone3') : 'stone1';
    if (!has(64) && x < 3) return x === 2 ? 'stone0' : along(y) ? 'stone3' : 'stone1';
    if (!has(4) && x > 12) return x === 13 ? 'stone0' : along(y) ? 'stone3' : 'stone1';
    const [sx, sy] = [(x + (y < 8 ? 0 : 4)) % 8, y % 8];
    if (sx === 7 || sy === 7) return 'stone1';
    return noise(x, y, 162) > 0.94 ? 'stone3' : 'stone2';
  });
};

/** Slabs that nobody has swept for two hundred years. */
const cryptFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (x === 15 || y === 15) return 'ink';
    if (x === 0 || y === 0) return 'stone0';
    const crack = variant === 1 && Math.abs(x - 5 - Math.sin(y * 0.8) * 2 - y * 0.3) < 0.7;
    if (crack) return 'ink';
    if (variant === 2 && Math.hypot(x - 11, y - 12) < 4 && noise(x, y, 164) > 0.45) return 'leaf0';
    const grain = noise(x, y, 163 + variant);
    return grain > 0.93 ? 'stone0' : grain < 0.05 ? 'ink' : 'dusk';
  });

const cryptFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 1 || y > 14) return 'ink';
    const course = Math.floor((y - 1) / 5);
    const along = (x + (course % 2) * 8) % 16;
    if ((y - 1) % 5 === 4 || along === 15) return 'ink';
    if ((y - 1) % 5 === 0) return 'stone1';
    if (y > 10 && noise(x >> 1, y >> 1, 165) > 0.68) return 'leaf0';
    return noise(x >> 1, y, 166) > 0.72 ? 'sky0' : 'stone0';
  });

/** Ground and walls of the capital, the castle and what lies beneath it. */
export const CASTLE_TILES: Readonly<Record<string, Drawing>> = {
  marble: still([0, 1].map(marble)),
  carpet: still(eachMask(carpet)),
  'castle-wall': still([castleFace(true), ...eachMask(wallTop('stone1'))]),
  'castle-panel': still([castleFace(false)]),
  rampart: still([rampartFace(), ...eachMask(rampartTop)]),
  'crypt-floor': still([0, 3, 1, 0, 2, 3].map(cryptFloor)),
  'crypt-wall': still([cryptFace(), ...eachMask(wallTop('sky0'))]),
};
