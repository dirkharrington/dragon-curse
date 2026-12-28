import { Canvas, noise } from './canvas';
import type { Colour } from './palette';
import { blob, depthInside, eachMask, still, TILE, type Drawing } from './tileKit';

/** Slabs that were dark before anybody ever dropped a coal on them. */
const forgeFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y): Colour => {
    const half = y >> 3;
    if (y % 8 === 7 || (x + half * 7 + variant * 3) % 16 === 0) return 'ink';
    if (y % 8 === 0) return 'stone1';
    // Filings, trodden in so deep that no broom ever got them out again
    if (noise(x, y, 3500 + variant) > 0.965) return 'stone2';
    if (variant === 3 && Math.hypot(x - 9, y - 4) < 2.2) return 'ink';
    return noise(x >> 1, y >> 1, 3510 + variant) > 0.8 ? 'dusk' : 'stone0';
  });

/** A grating of iron. Warm air used to come up through it, and people stood here in winter. */
const forgeGrate = blob(
  1.2,
  (x, y, depth) => {
    if (depth < 3) return 'stone1';
    if (x % 4 === 1) return y % 8 === 3 ? 'stone3' : 'stone2';
    return y % 8 === 3 ? 'stone1' : 'ink';
  },
  (depth) => (depth < 1 ? 'ink' : depth < 2 ? 'stone2' : null),
  () => forgeFloor(0),
  'ink',
);

/** Walls of blocks that no two people could lift, and an iron band with a rivet for every one of them. */
const forgeFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y): Colour => {
    if (y === 0) return 'stone1';
    if (y > 13) return y === 14 ? 'dusk' : 'ink';
    if (y >= 6 && y <= 9) {
      if (Math.hypot(x - 3.5, y - 7.5) < 1.6) return y < 8 ? 'fire4' : 'bark3';
      return y === 6 ? 'bark3' : y === 9 ? 'bark0' : 'bark1';
    }
    const joint = y < 6 ? x === 11 : x === 5;
    if (joint || y === 5 || y === 10) return 'ink';
    return noise(x >> 1, y >> 1, 3520) > 0.74 ? 'stone1' : y === 1 || y === 11 ? 'stone1' : 'stone0';
  });

const forgeTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y): Colour => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'stone1';
    if (depth < 2) return 'dusk';
    return noise(x >> 2, y >> 2, 3530) > 0.9 ? 'dusk' : 'ink';
  });

/** The ground and the walls of the First Forge. */
export const FORGE_TILES: Readonly<Record<string, Drawing>> = {
  'forge-floor': still([0, 1, 2, 3].map(forgeFloor)),
  'forge-grate': still(eachMask(forgeGrate)),
  'forge-wall': still([forgeFace(), ...eachMask(forgeTop)]),
};
