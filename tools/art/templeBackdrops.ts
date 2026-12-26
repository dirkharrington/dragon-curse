import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

const { width, height } = VIEW;
const SKY: Ramp = ['sky1', 'sky2', 'sky3', 'stone4', 'skin2'];
const DUNES: Ramp = ['bark1', 'bark2', 'bark3', 'bark4', 'skin2'];
const GLASS: Ramp = ['ink', 'dusk', 'sky0', 'stone0', 'sky1', 'sky2', 'sky3'];
const STONE: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3', 'bark4'];

/** How high a line of dunes stands at a point along the horizon. */
const crest = (x: number, base: number, tall: number, seed: number): number =>
  base - tall * (0.5 + 0.5 * Math.sin(x / 47 + seed)) - tall * 0.5 * Math.sin(x / 21 + seed * 2.3);

/** Sky down to the horizon, with a sun that means it. */
const noonSky = (canvas: Canvas): Canvas =>
  canvas.paint((x, y, current) => {
    if (current !== null) return current;
    const sun = Math.hypot(x - 296, y - 20);
    if (sun < 11) return 'stone4';
    if (sun < 14) return 'fire4';
    return shade(SKY, 0.16 + (y / FLOOR) * 0.62 + Math.max(0, 1 - sun / 90) * 0.4, x, y);
  });

/** The Long Sand, with one dune behind another until nobody counts any more. */
const longSand = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y >= FLOOR) {
      const [u, v] = onFloor(x, y);
      const ripple = Math.sin(v * 1.9 + Math.sin(u * 0.35) * 1.8);
      return shade(DUNES, 0.62 + ripple * 0.13 + (smooth(u / 5, v / 4, 1300) - 0.5) * 0.22 + (noise(x, y, 1301) - 0.5) * 0.06, x, y);
    }
    for (const [base, tall, seed, tone] of [[94, 14, 1.2, 0.68], [80, 18, 3.9, 0.56], [66, 14, 5.4, 0.7]] as const) {
      const top = crest(x, base, tall, seed);
      if (y < top) continue;
      // The side away from the sun lies in its own shadow.
      const isShade = crest(x + 3, base, tall, seed) < top;
      return shade(DUNES, tone + (isShade ? 0.16 : -0.14) - (y - top) * 0.004 + (y - top < 1.4 ? 0.2 : 0), x, y);
    }
    return null;
  });
  noonSky(canvas);
  // Table hills, so far away that they have gone blue
  return canvas.paint((x, y, current) => {
    const isHill = (x > 62 && x < 104 && y > 36 + Math.abs(x - 83) * 0.08) || (x > 112 && x < 128 && y > 42);
    return isHill && y < 58 && (current === 'sky2' || current === 'sky3' || current === 'stone4' || current === 'skin2' || current === 'sky1') ? (dither(x, y) > 0.5 ? 'stone2' : y < 46 ? 'sky2' : 'stone3') : current;
  });
};

/** A sea that stands still. Whoever looks into it sees the sky, and the bottom, and no difference. */
const seaOfGlass = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y >= FLOOR) {
      const [u, v] = onFloor(x, y);
      // Long cracks, as straight as if somebody had ruled them. Far away they are too fine to see.
      const isCrack = [[0.5, 1, 19], [-0.8, 1, 27], [0.12, 1, 14]].some(([a, b, gap]) => {
        const along = u * (a as number) + v * (b as number);
        return Math.abs(along - Math.round(along / (gap as number)) * (gap as number)) < 0.13;
      });
      if (isCrack && y > FLOOR + 9) return y > FLOOR + 30 ? 'sky3' : 'sky2';
      const gleam = Math.max(0, 1 - Math.abs(x - 292 + (y - FLOOR) * 0.5) / (16 + (y - FLOOR) * 0.4));
      return shade(GLASS, 0.36 + (smooth(u / 4, v / 3, 1311) - 0.5) * 0.4 + gleam * 0.55, x, y);
    }
    for (const [base, tall, seed] of [[95, 16, 0.4], [78, 26, 2.8]] as const) {
      const wave = (((x + seed * 30) / 62) % 1 + 1) % 1;
      // Waves that lean over, and have been about to break for two hundred years
      const top = base - tall * Math.sin(wave ** 0.62 * Math.PI) ** 1.4;
      if (y < top) continue;
      const depth = (y - top) / (base - top + 8);
      if (y - top < 1.6) return 'stone4';
      const fold = Math.sin(wave * 24 + depth * 5);
      return shade(GLASS, 0.88 - depth * 0.62 + fold * 0.1 - (seed > 1 ? 0.04 : 0), x, y);
    }
    return null;
  });
  return noonSky(canvas);
};

/** The halls of Qasr, where the only light has come a long way round to get here. */
const temple = (isNoon: boolean): Canvas => {
  const lights = isNoon ? ([[192, 60, 210, 0.78]] as const) : ([[96, 40, 130, 0.5], [288, 40, 130, 0.5], [192, 130, 230, 0.4]] as const);
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.12 + lit(x, y, lights);
    if (y < FLOOR) {
      const row = Math.floor(y / 17);
      const joint = y % 17 === 16 || (x + (row % 2) * 21) % 42 === 0;
      return shade(STONE, light + (noise(Math.floor((x + (row % 2) * 21) / 42), row, 1320) - 0.5) * 0.12 - (joint ? 0.24 : 0) + (y % 17 === 0 ? 0.1 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const joint = (((u % 12) + 12) % 12) < 0.4 || v % 7 < 0.36;
    return shade(STONE, light * 0.98 + (noise(Math.floor(u / 12), Math.floor(v / 7), 1321) - 0.5) * 0.12 - (joint ? 0.2 : 0) - (y < FLOOR + 3 ? 0.2 : 0), x, y);
  });
  // A frieze of people who all have somewhere to be
  canvas.rect(0, 22, width, 2, 'fire3').rect(0, 58, width, 2, 'fire3').rect(0, 24, width, 3, 'sky0').rect(0, 55, width, 3, 'sky0');
  for (let x = 2; x < width; x += 8) canvas.rect(x, 24, 4, 3, 'sky1').rect(x, 55, 4, 3, 'sky1');
  for (let at = 0; at < 24; at += 1) {
    const x = 6 + at * 16;
    const [skin, cloth]: readonly [Colour, Colour] = at % 3 === 0 ? ['fire1', 'fire4'] : at % 3 === 1 ? ['bark1', 'sky2'] : ['fire1', 'stone4'];
    canvas.ellipse(x + 3, 33, 2.4, 2.4, 'ink').rect(x + 1, 33, 3, 2, skin).rect(x + 1, 36, 5, 6, skin).rect(x + 1, 41, 5, 6, cloth).rect(x + 1, 47, 1, 7, skin).rect(x + 5, 47, 1, 6, skin).rect(x - 1, 53, 3, 1, skin).rect(x + 4, 53, 3, 1, skin);
    if (at % 2 === 0) canvas.rect(x + 6, 37, 4, 1, skin).rect(x + 9, 34, 2, 3, 'fire4');
    else canvas.line(x + 6, 37, x + 9, 41, skin).line(x + 9, 31, x + 9, 53, 'fire3');
  }
  // Pillars, with the tops still blue
  for (const x of isNoon ? [22, 96, 266, 340] : [-6, 82, 170, 258, 346]) {
    canvas.paint((px, py, current) => {
      const across = px - x;
      if (across < 0 || across > 27 || py > FLOOR + 10) return current;
      if (across === 0 || across === 27 || py === FLOOR + 10) return 'ink';
      if (py > FLOOR + 3 || py < 12) return py < 4 ? 'fire4' : py < 9 ? ((across >> 2) % 2 === 0 ? 'sky1' : 'sky2') : shade(STONE, 0.72 - across * 0.02, px, py);
      if (across < 3 || across > 24) return current;
      if (across === 3 || across === 24) return 'ink';
      return shade(STONE, 0.3 + lit(px, py, lights) * 0.6 + Math.cos((across - 9) / 7) * 0.26 - (py % 26 === 25 ? 0.24 : 0) - (across % 5 === 0 ? 0.1 : 0), px, py);
    });
  }
  if (isNoon) {
    // One beam, straight down from the roof
    canvas.paint((x, y, current) => {
      const half = 15 + y * 0.13;
      const across = Math.abs(x + 0.5 - 192);
      const foot = Math.hypot((x - 192) / 62, (y - 128) / 17);
      if (foot < 1) return dither(x, y) > foot * 0.9 ? (foot < 0.6 ? 'fire4' : 'fire3') : current;
      return y < 128 && across < half && dither(x, y) > 0.42 + (across / half) * 0.4 ? 'fire4' : current;
    });
  }
  return canvas;
};

/** Where battles are fought in the desert, and under it. */
export function buildTempleBackdrops(): Record<string, Canvas> {
  return { 'long-sand': longSand(), 'glass-sea': seaOfGlass(), temple: temple(false), 'temple-noon': temple(true) };
}
