import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

const { width, height } = VIEW;
const SEA_SKY: Ramp = ['stone0', 'stone1', 'stone2', 'stone2', 'stone3'];
const WAVES: Ramp = ['sky0', 'sky0', 'sky1', 'sky1', 'sky2'];

/** A grey sky in long bands, with a pale place where the sun must be. */
const cloudy = (x: number, y: number, sunAt: number): Colour => {
  const cloud = smooth(x / 46 + y / 20, y / 9, 400) * 0.42 + smooth(x / 15, y / 5, 401) * 0.16;
  const sun = Math.max(0, 1 - Math.hypot(x - sunAt, (y - 44) * 1.8) / 130) * 0.3;
  return shade(SEA_SKY, 0.34 + (y / FLOOR) * 0.26 + sun + (cloud - 0.29) * 0.8, x, y);
};

/** Water that runs into the distance, with foam on what is near. */
const water = (x: number, y: number, horizon: number): Colour => {
  const depth = 620 / (y - horizon + 5);
  const [u, v] = [((x - width / 2) * depth) / 60 + 500, depth * 3];
  const swell = Math.sin(v * 1.2 + smooth(u / 4, v / 6, 402) * 5);
  const crest = swell > 0.86 && noise(Math.floor(u * 1.4), Math.floor(v * 0.4), 403) > 0.5;
  if (crest) return y > horizon + 26 ? 'stone4' : 'stone3';
  const far = Math.max(0, 1 - (y - horizon) / 40) * 0.24;
  return shade(WAVES, 0.4 + swell * 0.13 + far + (smooth(u / 2, v / 3, 404) - 0.5) * 0.16, x, y);
};

/** The coast below Saltwick, on a day that cannot make up its mind. */
const shore = (): Canvas => {
  const horizon = 52;
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y < horizon) return cloudy(x, y, 236);
    const edge = FLOOR - 4 + Math.sin(x / 31) * 3 + Math.sin(x / 11) * 1.2;
    if (y < edge - 2) return water(x, y, horizon);
    if (y < edge) return 'stone4';
    if (y < edge + 3) return dither(x, y) > 0.4 ? 'bark2' : 'bark3';
    const [u, v] = onFloor(x, y);
    const ripple = Math.sin(v * 0.9 + smooth(u / 7, v / 9, 405) * 6) * 0.09;
    const wet = Math.max(0, 1 - (y - edge) / 16) * 0.32;
    return shade(['bark2', 'bark3', 'bark3', 'bark4', 'bark4', 'fire4'], 0.6 + ripple - wet + (smooth(u / 2, v / 3, 406) - 0.5) * 0.12, x, y);
  });
  // A headland on either side, and the lighthouse on the one that is far
  const cliff = (from: number, to: number, top: (x: number) => number, foot: number, ramp: Ramp, seed: number): void => {
    canvas.paint((x, y, current) => {
      if (x < from || x > to || y < top(x) || y > foot) return current;
      if (y < top(x) + 3) return 'leaf1';
      const course = Math.floor((y + smooth(x / 12, 0, seed) * 9) / 6);
      const crack = noise(x >> 2, course, seed) > 0.86;
      return shade(ramp, 0.56 - ((x - from) / (to - from) - 0.5) * 0.3 + (noise(x >> 3, course, seed + 1) - 0.5) * 0.3 - (crack ? 0.3 : 0), x, y);
    });
  };
  cliff(282, 384, (x) => 40 - (x - 282) * 0.1 + smooth(x / 9, 0, 407) * 5, 58, ['stone0', 'stone1', 'stone1', 'stone2'], 408);
  canvas.polygon([[326, 32], [328, 12], [334, 12], [336, 32]], 'stone3').rect(327, 18, 9, 4, 'fire1').rect(326, 26, 11, 4, 'fire1').rect(327, 8, 8, 4, 'dusk').polygon([[326, 8], [331, 3], [336, 8]], 'fire1').rect(325, 12, 12, 1, 'stone0').rect(334, 13, 2, 19, 'stone1');
  cliff(0, 92, (x) => 14 + (x / 92) ** 2 * 44 + smooth(x / 8, 1, 409) * 7, FLOOR + 3, ['ink', 'dusk', 'stone0', 'stone1', 'stone2'], 410);
  // Gulls, a wreck, and what the tide leaves
  for (const [x, y] of [[146, 20], [168, 28], [190, 16], [262, 24]] as const) canvas.line(x - 4, y - 2, x, y, 'stone4').line(x, y, x + 4, y - 2, 'stone4');
  for (const [index, x] of [208, 218, 228, 238, 248].entries()) canvas.line(x, FLOOR + 3, x - 3 + index, FLOOR - 13 + Math.abs(index - 2) * 3, 'bark1').line(x + 1, FLOOR + 3, x - 2 + index, FLOOR - 13 + Math.abs(index - 2) * 3, 'bark0');
  canvas.line(200, FLOOR + 3, 258, FLOOR + 1, 'bark1').line(200, FLOOR + 4, 258, FLOOR + 2, 'bark0');
  for (let index = 0; index < 46; index += 1) {
    const [x, y] = [Math.floor(noise(index, 0, 411) * width), FLOOR + 8 + Math.floor(noise(index, 1, 411) ** 1.6 * 74)];
    if (index % 4 === 0) canvas.line(x, y, x - 2, y - 7, 'leaf2').line(x, y, x + 1, y - 9, 'leaf3').line(x, y, x + 4, y - 6, 'leaf2');
    else canvas.rect(x, y, 2 + (index % 2), 1, index % 3 === 0 ? 'stone4' : 'bark2');
  }
  return canvas;
};

/** The stairwell of the lighthouse, with the shutters of the lamp open or closed. */
const tower = (isLit: boolean): Canvas => {
  const lights = isLit
    ? ([[192, -10, 210, 0.86], [192, 120, 210, 0.5]] as const)
    : ([[192, 30, 150, 0.34], [24, 74, 130, 0.42], [360, 74, 130, 0.42], [192, 140, 230, 0.36]] as const);
  const wallRamp: Ramp = isLit ? ['stone0', 'bark2', 'stone2', 'bark4', 'stone4', 'fire4'] : ['ink', 'dusk', 'sky0', 'stone0', 'sky1'];
  const floorRamp: Ramp = isLit ? ['dusk', 'stone0', 'stone1', 'stone2', 'bark4', 'fire4'] : ['ink', 'dusk', 'sky0', 'stone0', 'sky1'];
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.08 + lit(x, y, lights);
    if (y < FLOOR) {
      // The wall goes round: its stones get narrower to the sides.
      const across = (x + 0.5 - width / 2) / (width / 2);
      const round = Math.asin(Math.max(-1, Math.min(1, across * 0.96))) * 150;
      const course = Math.floor(y / 9);
      const along = (((round + (course % 2) * 13) % 26) + 26) % 26;
      const isJoint = y % 9 === 8 || along < 1;
      const stone = noise(Math.floor((round + (course % 2) * 13 + 400) / 26), course, 420);
      return shade(wallRamp, light + stone * 0.13 - Math.abs(across) ** 3 * 0.24 - (isJoint ? 0.2 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const isJoint = v % 11 < 0.09 * v ** 0.5 + 0.4 || (u + Math.floor(v / 11) * 9) % 20 < 0.5;
    const beam = isLit && Math.hypot(x - 192, (y - 128) * 2.2) < 92 ? 0.2 : 0;
    return shade(floorRamp, light * 0.9 + beam + noise(Math.floor((u + Math.floor(v / 11) * 9) / 20), Math.floor(v / 11), 421) * 0.12 - (isJoint ? 0.2 : 0), x, y);
  });
  // A stair winds up along the wall.
  for (let step = 0; step < 15; step += 1) {
    const [x, y] = [262 + step * 9, 84 - step * 6];
    canvas.rect(x, y, 13, 3, isLit ? 'stone3' : 'stone0').rect(x, y + 3, 13, 4, isLit ? 'stone0' : 'ink').rect(x, y, 13, 1, isLit ? 'fire4' : 'stone1');
    canvas.rect(x + 2, y - 15, 1, 15, isLit ? 'bark1' : 'ink');
  }
  canvas.line(264, 69, 384, -11, isLit ? 'bark2' : 'dusk').line(264, 70, 384, -10, isLit ? 'bark1' : 'ink');
  // Windows, with a sea behind them that is never quite calm
  for (const cx of [58, 150]) {
    canvas.ellipse(cx, 44, 15, 19, isLit ? 'bark2' : 'dusk').ellipse(cx, 44, 12, 16, 'ink');
    canvas.paint((x, y, current) => {
      if (Math.hypot((x - cx) / 11, (y - 44) / 15) > 1) return current;
      if (y > 50) return isLit ? ((x + y * 3) % 11 < 3 ? 'sky2' : 'sky1') : (x + y * 3) % 11 < 2 ? 'sky1' : 'sky0';
      return isLit ? (y > 47 ? 'stone4' : 'stone3') : noise(x, y, 422) > 0.97 ? 'stone3' : 'ink';
    });
    canvas.rect(cx, 29, 1, 31, isLit ? 'bark1' : 'dusk').rect(cx - 11, 44, 23, 1, isLit ? 'bark1' : 'dusk').rect(cx - 16, 62, 33, 3, isLit ? 'stone3' : 'stone0');
  }
  // Where the light comes down, or where only two candles are left
  if (isLit) {
    canvas.paint((x, y, current) => {
      const half = 26 + y * 0.46;
      const edge = 1 - Math.abs(x + 0.5 - 192) / half;
      return y < FLOOR + 40 && edge > 0 && dither(x, y) < edge * 0.5 * (1 - y / (FLOOR + 40)) + 0.04 ? 'fire4' : current;
    });
    return canvas;
  }
  for (const [cx, cy] of [[16, FLOOR - 4], [30, FLOOR + 2], [352, FLOOR + 2], [368, FLOOR - 4]] as const) {
    canvas.paint((x, y, current) => (Math.hypot(x - cx, y - cy + 12) < 15 && dither(x, y) > 0.35 + Math.hypot(x - cx, y - cy + 12) / 22 ? 'sky1' : current));
    canvas.box(cx - 3, cy - 8, 6, 14, 'bark4', 'ink').rect(cx - 2, cy - 7, 2, 12, 'stone4').rect(cx - 5, cy + 5, 10, 2, 'bark3').ellipse(cx, cy - 12, 2, 3.4, 'sky2').set(cx, cy - 11, 'stone4').set(cx - 1, cy - 11, 'stone4');
  }
  return canvas;
};

/** The deck of the Homeward, with nothing but water around it. */
const deck = (): Canvas => {
  const horizon = 46;
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y < horizon) return cloudy(x, y, 120);
    if (y < FLOOR + 2) return water(x, y, horizon);
    // Planks that run towards the bow
    const depth = (y - FLOOR + 30) / 30;
    const across = (x + 0.5 - width / 2) / depth + 600;
    const plank = Math.floor(across / 11);
    const isSeam = across % 11 < 0.9;
    const isButt = Math.floor(noise(plank, 0, 430) * 60 + y * (2.4 / depth)) % 46 === 0;
    const wet = smooth(x / 24, y / 5, 431) > 0.7 ? 0.16 : 0;
    return shade(['bark0', 'bark1', 'bark2', 'bark3', 'bark4'], 0.6 + (noise(plank, 1, 430) - 0.5) * 0.22 - (isSeam || isButt ? 0.36 : 0) + wet + (noise(x >> 3, y, 432) - 0.5) * 0.08, x, y);
  });
  // The island they came from, small already
  canvas.paint((x, y, current) => (y <= horizon && y > horizon - 7 * Math.max(0, 1 - ((x - 300) / 44) ** 2) - smooth(x / 5, 0, 433) * 2 && Math.abs(x - 300) < 44 ? (y > horizon - 2 ? 'stone1' : 'leaf0') : current));
  // Rail, posts and ropes
  canvas.rect(0, FLOOR - 16, width, 4, 'bark2').rect(0, FLOOR - 16, width, 1, 'bark4').rect(0, FLOOR - 12, width, 1, 'ink');
  for (let x = 6; x < width; x += 18) canvas.rect(x, FLOOR - 12, 4, 15, 'bark2').rect(x, FLOOR - 12, 1, 15, 'bark3').rect(x + 4, FLOOR - 12, 1, 15, 'ink');
  canvas.rect(0, FLOOR + 1, width, 4, 'bark1').rect(0, FLOOR + 1, width, 1, 'bark3').rect(0, FLOOR + 5, width, 1, 'ink');
  const rope = (x0: number, y0: number, x1: number, y1: number): void => void canvas.line(x0, y0, x1, y1, 'bark1').line(x0 + 1, y0, x1 + 1, y1, 'bark0');
  for (const x of [330, 345, 360, 375]) rope(x, FLOOR - 16, 384, -40 + (x - 330) * 2);
  for (const y of [64, 50, 36, 22]) canvas.line(330 + (FLOOR - 16 - y) * 0.45, y, 384, y - 2, 'bark0');
  // The mast, and the foot of a sail
  canvas.rect(28, 0, 15, FLOOR + 30, 'bark1').rect(30, 0, 5, FLOOR + 30, 'bark2').rect(31, 0, 2, FLOOR + 30, 'bark3').rect(27, 0, 1, FLOOR + 30, 'ink').rect(43, 0, 1, FLOOR + 30, 'ink');
  for (const y of [32, 78, 108]) canvas.rect(26, y, 19, 4, 'stone0').rect(26, y, 19, 1, 'stone2');
  canvas.paint((x, y, current) => {
    const bottom = 20 + Math.sin(((x - 44) / 150) * Math.PI) * 9;
    if (x < 46 || x > 194 || y > bottom) return current;
    if (y > bottom - 1.5) return 'bark3';
    return (x - 46) % 30 === 0 ? 'stone2' : shade(['stone2', 'stone3', 'stone4', 'stone4'], 0.9 - (x - 46) / 260 - y / 90, x, y);
  });
  rope(194, 20, 230, FLOOR - 16);
  // A coil of rope and a bucket, as on every ship there is
  for (const [r, tone] of [[13, 'ink'], [12, 'bark4'], [9, 'bark1'], [8, 'bark3'], [5, 'bark0']] as const) canvas.ellipse(72, FLOOR + 14, r, r * 0.42, tone);
  canvas.box(346, FLOOR - 2, 16, 15, 'bark2', 'ink').rect(347, FLOOR + 2, 14, 2, 'stone0').rect(347, FLOOR + 9, 14, 2, 'stone0').rect(348, FLOOR - 1, 12, 2, 'sky2');
  return canvas;
};

/** Where battles are fought on the coast, in the lighthouse, and at sea. */
export function buildCoastBackdrops(): Record<string, Canvas> {
  return { shore: shore(), 'lamp-lit': tower(true), 'lamp-dark': tower(false), sea: deck() };
}
