import { BLOB_MASKS } from '../../src/core/world/autotile';
import { Canvas, noise } from './canvas';
import type { Colour } from './palette';
import { blob, depthInside, eachMask, still, TILE, type Drawing } from './tileKit';

/** Sand with ripples that the wind has left. */
const ripples = (x: number, y: number): Colour => {
  const ripple = Math.sin(((y + Math.sin((x / TILE) * Math.PI * 2) * 1.4) / TILE) * Math.PI * 4);
  if (ripple > 0.96 && noise(x >> 2, y, 600) > 0.5) return 'bark3';
  return noise(x, y, 601) > 0.97 ? 'skin2' : 'bark4';
};

const sand = blob(1.8, ripples, (depth) => (depth < 1.2 ? 'bark3' : null));

/** One moment of the open sea: slow, grey and never quite asleep. */
const swell = (x: number, y: number, frame: number): 'sky0' | 'sky1' | 'sky2' | 'stone2' => {
  const drift = [0, 5, 11][frame] as number;
  const crest = (x + drift + ((y >> 2) % 4) * 5) % 16;
  if (y % 8 === 3 && crest < 6) return crest === 2 || crest === 3 ? 'stone2' : 'sky2';
  if (y % 8 === 4 && crest > 0 && crest < 7) return 'sky0';
  if (y % 8 === 7 && crest > 9 && crest < 13) return 'sky2';
  return 'sky1';
};

const seaAt = (frame: number): ((mask: number) => Canvas) =>
  blob(
    1.6,
    (x, y, depth) => {
      if (depth < 2.6) return 'sky3';
      if (depth < 5 && (x + y + frame) % 5 !== 0) return 'sky2';
      return swell(x, y, frame);
    },
    // Foam that comes a little further up the beach, and goes back again
    (depth) => (depth < 0.9 ? 'bark3' : depth < 1.9 + (frame === 1 ? 0.7 : 0) ? 'stone4' : null),
    () => new Canvas(TILE, TILE).paint(ripples),
    'bark3',
  );

/** Weathered boards above the water, with a dark edge and the piles below it. */
const quay = (mask: number): Canvas => {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  return new Canvas(TILE, TILE).paint((x, y) => {
    const isRim = (!has(1) && y < 1) || (!has(64) && x < 1) || (!has(4) && x > 14);
    if (isRim) return 'bark0';
    if (!has(16) && y > 10) {
      // Seen from the front: the edge of the boards, then piles and dark water
      if (y < 13) return y === 11 ? 'bark2' : 'bark0';
      return x % 8 > 1 && x % 8 < 5 ? 'bark0' : y === 15 ? 'sky0' : 'ink';
    }
    // Long boards, side by side
    const board = Math.floor(y / 5.4);
    if (y === 5 || y === 10) return 'bark0';
    if (x === (board * 7 + 3) % 16) return 'bark0';
    if (x === (board * 7 + 5) % 16 && y % 5 === 2) return 'stone0';
    const grain = noise(x >> 3, y, 620);
    return grain > 0.84 ? 'bark3' : grain < 0.14 ? 'bark1' : 'bark2';
  });
};

/** The front of a cliff: grey slabs, one on top of the other, wet at the foot. */
const cliffFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 2) return y === 0 ? 'leaf1' : 'leaf0';
    if (y > 14) return 'ink';
    const row = Math.floor((y - 2) / 4.4);
    const along = (x + row * 6) % 16;
    const step = (y - 2) - row * 4.4;
    if (along === 0 || along === 9) return step < 3.4 ? 'dusk' : 'ink';
    if (step >= 3.4) return 'dusk';
    const tone = noise(along > 9 ? 1 : 0, row, 631);
    if (y > 11) return tone > 0.5 ? 'stone0' : 'dusk';
    if (step < 1) return 'stone2';
    return tone > 0.5 || noise(x, y, 632) > 0.9 ? 'stone1' : 'stone0';
  });

/** The top of a cliff: short grass, bitten off by the wind. */
const cliffTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 0.8) return 'ink';
    if (depth < 2) return 'stone1';
    if (depth < 3) return 'leaf0';
    const tuft = noise(x, y >> 1, 640);
    return tuft > 0.93 ? 'leaf3' : tuft > 0.8 ? 'leaf1' : 'leaf2';
  });

/** Slate worn hollow by a hundred years of the same two boots. */
const slate = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const row = y >> 3;
    const along = (x + row * 8) % 16;
    if (y % 8 === 7 || along === 15) return 'dusk';
    if (variant === 2 && Math.hypot(x - 7, (y - 11) * 1.8) < 3) return y === 10 ? 'stone2' : 'sky0';
    if (variant === 1 && x - y * 1.4 > 3 && x - y * 1.4 < 4.2 && y < 7) return 'dusk';
    return noise(x, y, 652 + variant) > 0.96 ? 'stone1' : 'stone0';
  });

/** The wall of the lighthouse, whitewashed once a year until this one. */
const towerFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 1 || y > 14) return 'ink';
    const row = y >> 2;
    const along = (x + (row % 2) * 4) % 8;
    const isBare = noise((x + (row % 2) * 4) >> 3, row, 660) > 0.72;
    if (y % 4 === 3 || along === 7) return isBare ? 'dusk' : 'stone1';
    if (isBare) return 'stone0';
    if (y > 11) return noise(x, y, 661) > 0.5 ? 'leaf1' : 'stone1';
    return y % 4 === 0 ? 'stone4' : noise(x, y, 662) > 0.86 ? 'stone2' : 'stone3';
  });

const towerTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'stone3';
    return depth < 2.4 ? 'stone1' : 'ink';
  });

/** Ground and walls of the coast, the harbour and the lighthouse. */
export const COAST_TILES: Readonly<Record<string, Drawing>> = {
  sand: still(eachMask(sand)),
  sea: { tiles: [0, 1, 2].flatMap((frame) => eachMask(seaAt(frame))), perFrame: BLOB_MASKS.length },
  quay: still(eachMask(quay)),
  cliff: still([cliffFace(), ...eachMask(cliffTop)]),
  slate: still([0, 1, 0, 2, 1].map(slate)),
  'tower-wall': still([towerFace(), ...eachMask(towerTop)]),
};
