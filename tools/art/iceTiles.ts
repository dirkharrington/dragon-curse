import { BLOB_MASKS } from '../../src/core/world/autotile';
import { Canvas, noise } from './canvas';
import type { Colour } from './palette';
import { blob, depthInside, eachMask, still, TILE, type Drawing } from './tileKit';

/** Snow that nobody has walked on. The wind has, a little. */
const snowAt = (x: number, y: number, variant: number): Colour => {
  const ripple = Math.sin(((y + Math.sin((x / TILE) * Math.PI * 2) * 1.6) / TILE) * Math.PI * 2 + variant);
  if (variant % 3 === 0 && ripple > 0.985) return 'sky3';
  const grain = noise(x, y, 1500 + variant);
  return grain > 0.975 ? 'sky3' : grain > 0.94 ? 'stone3' : 'stone4';
};

const snow = (variant: number): Canvas => new Canvas(TILE, TILE).paint((x, y) => snowAt(x, y, variant));

/** Snow that a whole town has walked on. */
const trodden = blob(
  1.4,
  (x, y) => {
    const step = (x + (y >> 3) * 5) % 9;
    if (y % 8 > 2 && y % 8 < 6 && step < 2) return 'stone2';
    if (y % 8 === 6 && step < 2) return 'stone4';
    return noise(x, y, 1510) > 0.88 ? 'stone4' : 'stone3';
  },
  (depth) => (depth < 1 ? 'stone2' : null),
  () => snow(1),
  'sky3',
);

/** Deep snow, in waves as high as a dog. Something may be waiting underneath. */
const drift = blob(
  1.2,
  (x, y) => {
    const wave = (y + Math.sin((x / TILE) * Math.PI * 2) * 2.2 + 16) % 8;
    if (wave < 1) return 'sky2';
    if (wave < 2.4) return 'sky3';
    if (wave < 3.4) return 'stone3';
    return noise(x, y, 1520) > 0.95 ? 'stone3' : 'stone4';
  },
  (depth) => (depth < 1 ? 'sky3' : null),
  () => snow(2),
  'stone3',
);

/** Bare ice. Long scratches show how other people have got on. */
const iceFill = (x: number, y: number): Colour => {
  const gleam = (x + y * 2) % 32;
  if (gleam < 2) return 'stone4';
  if (gleam === 4) return 'stone4';
  const scratch = (x * 3 - y + 64) % 47;
  if (scratch < 1) return 'sky2';
  return noise(x >> 1, y >> 1, 1530) > 0.9 ? 'sky2' : 'sky3';
};

const ice = blob(1.4, iceFill, (depth) => (depth < 1.1 ? 'sky1' : depth < 2.2 ? 'sky2' : null), () => frosted(1), 'stone3');

/** The floor of the glacier where it is rough, and holds whoever stands on it. */
const frosted = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const crumb = noise(x >> 1, y >> 1, 1540 + variant);
    if (crumb > 0.96) return 'stone2';
    if (crumb > 0.78) return 'stone4';
    const crack = Math.abs((x + variant * 5) % 16 - 8 + Math.sin(y * 0.8 + variant) * 2.4);
    return variant % 3 === 1 && crack < 0.6 ? 'sky2' : crumb < 0.07 ? 'sky3' : 'stone3';
  });

/** A wall of old ice, blue all the way in. */
const iceFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return y === 0 ? 'stone4' : 'sky3';
    if (y > 14) return 'sky0';
    const slab = (x + (y >> 1)) % 16;
    if (slab === 0) return 'sky0';
    if (slab === 1) return 'sky3';
    if ((x * 2 + y * 3) % 23 === 0) return 'sky3';
    const tone = noise(x >> 2, y >> 3, 1550);
    return y > 11 ? 'sky1' : tone > 0.6 ? 'sky2' : tone > 0.3 && y < 7 ? 'sky2' : 'sky1';
  });

/** The inside of the glacier, seen from above: dark blue, with a rim that shines. */
const iceTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'stone4';
    if (depth < 2.2) return 'sky3';
    if (depth < 3.6) return 'sky1';
    return noise(x >> 1, y >> 2, 1560) > 0.9 ? 'dusk' : 'sky0';
  });

/** Rock with snow on it, as high as the snow and the rock could agree on. */
const snowCliffFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const cap = 3.4 + Math.sin((x / TILE) * Math.PI * 4) * 1.3;
    if (y < cap) return y > cap - 1.2 ? 'sky3' : 'stone4';
    if (y > 14) return 'ink';
    const row = Math.floor((y - 2) / 4.4);
    const along = (x + row * 6) % 16;
    const step = y - 2 - row * 4.4;
    if (along === 0 || along === 9 || step >= 3.4) return 'dusk';
    if (step < 1) return noise(x >> 1, row, 1571) > 0.55 ? 'stone4' : 'stone2';
    return noise(x, y, 1570) > 0.88 ? 'stone0' : 'stone1';
  });

const snowCliffTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 0.8) return 'stone1';
    if (depth < 2) return 'sky3';
    return snowAt(x, y, 0) === 'stone4' ? 'stone4' : 'stone3';
  });

/** One sheet of the ice that lies on the sea, with others leaning against it. */
const floeAt = (x: number, y: number): Colour => {
  const crack = Math.abs(((x + (y >> 1)) % 16) - 8 - Math.sin(y * 0.4) * 2);
  if (crack < 0.6) return 'sky2';
  if (crack < 1.6) return 'sky3';
  return noise(x >> 2, y >> 1, 1580) > 0.93 ? 'sky3' : noise(x, y, 1581) > 0.96 ? 'stone3' : 'stone4';
};

const packIce = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const ridge = variant % 2 === 1 ? Math.abs(y - 8 - Math.sin((x / TILE) * Math.PI * 2 + variant) * 3) : 9;
    if (ridge < 1) return 'stone4';
    if (ridge < 2.2 && y > 8) return 'sky2';
    return floeAt(x + variant * 3, y + variant * 7);
  });

/** One moment of the northern sea. It is darker than the other one, and moves as if it were tired. */
const coldSwell = (x: number, y: number, frame: number): Colour => {
  const drifting = [0, 3, 7][frame] as number;
  const crest = (x + drifting + ((y >> 2) % 4) * 7) % 16;
  if (y % 8 === 2 && crest < 5) return 'sky1';
  if (y % 8 === 6 && crest > 9 && crest < 12) return 'sky2';
  // Pieces of ice, too small to have a name
  if (y % 16 === 11 && crest > 1 && crest < 4) return 'stone3';
  return 'sky0';
};

const coldSeaAt = (frame: number): ((mask: number) => Canvas) =>
  blob(
    1.6,
    (x, y, depth) => (depth < 2 ? 'sky2' : depth < 4 && (x + y + frame) % 4 !== 0 ? 'sky1' : coldSwell(x, y, frame)),
    // The edge of the ice stands a little above the water.
    (depth, y, mask) => {
      const isBelowEdge = (mask & 1) === 0 && y < 8;
      if (isBelowEdge && depth < 2.6) return depth < 1.4 ? 'sky3' : 'sky1';
      return depth < 1 + (frame === 1 ? 0.6 : 0) ? 'sky3' : null;
    },
    () => new Canvas(TILE, TILE).paint(floeAt),
    'stone4',
  );

/** Ground and walls of the north: the sea in front of it, the snow, and the glacier. */
export const ICE_TILES: Readonly<Record<string, Drawing>> = {
  snow: still([0, 1, 2, 3, 4, 5].map(snow)),
  'snow-path': still(eachMask(trodden)),
  drift: still(eachMask(drift)),
  ice: still(eachMask(ice)),
  'ice-floor': still([0, 1, 2, 3, 4, 5].map(frosted)),
  'ice-wall': still([iceFace(), ...eachMask(iceTop)]),
  'snow-cliff': still([snowCliffFace(), ...eachMask(snowCliffTop)]),
  'pack-ice': still([0, 1, 2, 3].map(packIce)),
  'cold-sea': { tiles: [0, 1, 2].flatMap((frame) => eachMask(coldSeaAt(frame))), perFrame: BLOB_MASKS.length },
};
