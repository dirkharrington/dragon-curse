import { Canvas, dither, noise } from './canvas';
import type { Colour } from './palette';
import { blob, depthInside, eachMask, grass, still, TILE, type Drawing } from './tileKit';

/** Sand with the marks of the wind in it. The waves run on from one tile into the next. */
const longSand = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const crest = Math.sin((x / TILE) * Math.PI * 2) * 1.3 + Math.sin((x / TILE) * Math.PI * 4 + 1) * 0.5;
    const wave = (y + Math.round(crest) + TILE) % 8;
    const isFaint = noise(x >> 2, y >> 2, 1000 + variant) > 0.62;
    if (noise(x, y, 1010 + variant) > 0.985) return 'bark3';
    if (wave === 0 && !isFaint) return 'skin2';
    if (wave === 1 && !isFaint) return 'bark3';
    return 'bark4';
  });

/** The steep side of a dune. Whoever tries to climb it is back at the bottom before they get to the top. */
const duneFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y > 14) return 'bark1';
    const slide = (x + Math.floor(y * 0.6) + Math.round(noise(x >> 2, 0, 1020) * 3)) % 6;
    const light = 1 - y / 15 + (slide < 2 ? 0.16 : 0) + (dither(x, y) - 0.5) * 0.3;
    return light > 0.86 ? 'bark4' : light > 0.44 ? 'bark3' : 'bark2';
  });

/** The back of a dune, with the light on one side of every ridge. */
const duneTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'bark2';
    if (depth < 2.2) return 'skin2';
    const ridge = (y + Math.round(Math.sin((x / TILE) * Math.PI * 2) * 2) + TILE) % 16;
    if (ridge < 2) return 'skin2';
    return ridge > 11 && dither(x, y) > 1.1 - (ridge - 11) * 0.16 ? 'bark2' : ridge > 6 ? 'bark3' : dither(x, y) > ridge / 7 ? 'bark4' : 'bark3';
  });

/** Sand that was once too close to a dragon. One sees oneself in it, and rather dark. */
const seaOfGlass = blob(
  1.4,
  (x, y) => {
    const across = (x + y + Math.round(Math.sin((y / TILE) * Math.PI * 2))) % 16;
    const crack = (y * 2 + 5 - x + TILE * 4) % 32;
    if (crack === 0 && x > 2 && x < 12) return 'dusk';
    if (across === 3) return y % 16 > 4 && y % 16 < 13 ? 'sky3' : 'sky2';
    if (across < 7) return dither(x, y) > 0.8 ? 'sky2' : 'sky1';
    if (across < 9) return dither(x, y) > 0.5 ? 'sky1' : 'stone0';
    return across === 12 && y > 7 ? 'stone1' : 'stone0';
  },
  (depth, y, mask) => (depth < 1 ? 'sky3' : depth < 2 && (mask & 16) === 0 && y > 9 ? 'dusk' : null),
  () => longSand(0),
  'bark2',
);

/** A wave of glass that has stood still for two hundred years, in front of the next one. */
const glassFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y > 14) return 'ink';
    const fold = Math.sin((x / TILE) * Math.PI * 2 + y * 0.16) + Math.sin((x / TILE) * Math.PI * 6 + 1) * 0.35;
    if (y < 2) return fold > 0 ? 'stone4' : 'sky3';
    if (fold > 1.05) return 'sky3';
    if (fold > 0.35) return y > 10 ? 'sky1' : 'sky2';
    return fold > -0.5 ? 'sky1' : y > 11 || fold < -1 ? 'dusk' : 'sky0';
  });

const glassTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'stone4';
    if (depth < 2.4) return 'sky3';
    const swell = (y + Math.round(Math.sin((x / TILE) * Math.PI * 2) * 2.4) + TILE) % 16;
    if (swell === 0) return 'stone4';
    if (swell < 3) return 'sky3';
    if (swell < 6) return dither(x, y) > (swell - 3) / 3 ? 'sky2' : 'sky1';
    return swell < 10 ? 'sky1' : dither(x, y) > (swell - 9) / 5 ? 'sky1' : 'sky0';
  });

/** Grass that nobody has to water, in the only place for miles where that is so. */
const oasisGrass = blob(
  1.4,
  (x, y) => grass(5).get(x, y) as Colour,
  (depth) => (depth < 1 ? 'leaf1' : depth < 1.8 ? 'leaf3' : null),
  () => longSand(0),
  'bark3',
);

/** Slabs of pale stone. A sun is cut into some of them, and has been walked on for a long time. */
const templeFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (x === 15 || y === 15) return 'bark1';
    if (x === 0 || y === 0) return 'bark4';
    if (variant === 0) {
      const far = Math.hypot(x - 7.5, y - 7.5);
      if (far < 1.6) return 'bark2';
      if (far > 2.6 && far < 3.7) return 'bark2';
      if (far > 4.2 && far < 6 && Math.abs(Math.sin(Math.atan2(y - 7.5, x - 7.5) * 4)) < 0.35) return 'bark2';
    }
    if (variant === 2 && Math.abs(x - 11 + Math.round(Math.sin(y) * 1.2) - (y >> 2)) < 1 && y > 3) return 'bark1';
    return noise(x >> 1, y >> 1, 1040 + variant) > 0.95 ? 'bark2' : 'bark3';
  });

/** Blocks as high as a person, with a band of blue along the top that has kept its colour in the dark. */
const templeFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 1 || y > 14) return 'ink';
    if (y < 4) return y === 1 ? 'fire4' : (x + 2) % 8 < 4 ? 'sky1' : 'sky2';
    if (y === 4) return 'fire3';
    const joint = y === 9 || (y < 9 ? x === 5 : x === 12);
    if (joint) return 'bark1';
    if (y === 5 || y === 10) return 'bark4';
    return noise(x >> 1, y >> 1, 1050) > 0.8 ? 'bark2' : 'bark3';
  });

const templeTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    return depth < 1.6 ? 'bark2' : depth < 2.6 ? 'bark0' : 'ink';
  });

/** What comes in when a temple stands under a desert for two thousand years. */
const sandDrift = blob(
  1.6,
  (x, y) => longSand(1).get(x, y) as Colour,
  (depth) => (depth < 1 ? 'skin2' : null),
  () => templeFloor(1),
  'bark1',
);

/** Ground and walls of the desert, and of the temple under it. */
export const TEMPLE_TILES: Readonly<Record<string, Drawing>> = {
  'long-sand': still([0, 1, 2, 3, 4, 5].map(longSand)),
  dune: still([duneFace(), ...eachMask(duneTop)]),
  'glass-sea': still(eachMask(seaOfGlass)),
  'glass-dune': still([glassFace(), ...eachMask(glassTop)]),
  'oasis-grass': still(eachMask(oasisGrass)),
  'temple-floor': still([1, 3, 2, 1, 0, 3].map(templeFloor)),
  'temple-wall': still([templeFace(), ...eachMask(templeTop)]),
  'sand-drift': still(eachMask(sandDrift)),
};
