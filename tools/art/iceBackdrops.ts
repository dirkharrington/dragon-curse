import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

const { width, height } = VIEW;
const NIGHT: Ramp = ['dusk', 'sky0', 'stone0', 'stone1', 'stone2'];
const SNOW: Ramp = ['sky1', 'sky2', 'stone2', 'stone3', 'stone4', 'stone4'];
const ICE: Ramp = ['ink', 'dusk', 'sky0', 'sky1', 'sky2', 'sky3', 'stone4'];

/** How high a line of mountains stands at a point along the horizon. */
const ridge = (x: number, seed: number, tall: number): number => {
  const saw = (gap: number, off: number): number => Math.abs((((x + off) / gap) % 2 + 2) % 2 - 1);
  return tall * (saw(43, seed * 17) * 0.7 + saw(17, seed * 5) * 0.24 + noise(x >> 1, seed, 1800) * 0.06);
};

/** The land behind Frostgate. The sky has a green edge, as if somebody had left a door open in it. */
const snowfield = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y >= FLOOR - 4 + Math.sin(x / 40) * 3) {
      const [u, v] = onFloor(x, Math.max(FLOOR, y));
      const wind = Math.sin(v * 1.4 + Math.sin(u * 0.3) * 2.2);
      return shade(SNOW, 0.7 + wind * 0.1 + (smooth(u / 5, v / 5, 1801) - 0.5) * 0.3 + (y - FLOOR) * 0.001, x, y);
    }
    for (const [seed, tall, base, tone] of [[3, 34, FLOOR + 2, 0.6], [7, 52, FLOOR - 4, 0.4]] as const) {
      const top = base - ridge(x, seed, tall);
      if (y < top) continue;
      const isShade = ridge(x + 2, seed, tall) < ridge(x, seed, tall);
      const isBare = noise(x >> 2, y >> 1, 1802 + seed) > 0.78 && y > top + 7;
      return isBare ? 'stone0' : shade(SNOW, tone + (isShade ? -0.16 : 0.16) + (y - top) * 0.003, x, y);
    }
    const glow = Math.sin(x / 38 + Math.sin(x / 17) * 0.8) * 7 + 26;
    const band = Math.max(0, 1 - Math.abs(y - glow) / 13);
    if (band > 0.1 && dither(x, y >> 2) < band * 0.75) return band > 0.7 ? 'leaf3' : 'leaf1';
    if (noise(x, y, 1803) > 0.996 && y < 60) return 'stone4';
    return shade(NIGHT, 0.12 + (y / FLOOR) * 0.62, x, y);
  });
  // A few pines that got there first
  for (const [x, foot, tall] of [[20, 96, 40], [44, 92, 27], [352, 98, 46], [327, 92, 26], [372, 91, 24]] as const) {
    canvas.paint((px, py, current) => {
      const up = (foot - py) / tall;
      if (up < 0 || up > 1) return current;
      const half = (1 - up) * tall * 0.27 * (0.62 + 0.38 * (1 - ((foot - py) % 9) / 9)) + 0.6;
      const across = (px - x) / half;
      if (Math.abs(across) > 1) return current;
      return (foot - py) % 9 > 5 && across < 0.5 ? 'stone4' : across > 0.4 ? 'ink' : 'leaf0';
    });
  }
  return canvas;
};

/** Inside the ice. The light comes from everywhere, and it is blue, and nobody knows whose it is. */
const glacier = (): Canvas => {
  const lights = [[192, 20, 190, 0.6], [40, 70, 110, 0.26], [350, 60, 120, 0.3]] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.2 + lit(x, y, lights);
    if (y < FLOOR) {
      const fold = Math.sin(x / 13 + Math.sin(y / 17) * 1.6 + smooth(x / 30, y / 22, 1810) * 4);
      const layer = Math.sin(y / 5 + Math.sin(x / 50) * 2) * 0.05;
      return shade(ICE, light + fold * 0.13 + layer + (smooth(x / 7, y / 9, 1811) - 0.5) * 0.12, x, y);
    }
    const [u, v] = onFloor(x, y);
    const isCrack = [[0.7, 1, 23], [-0.6, 1, 31]].some(([a, b, gap]) => {
      const along = u * (a as number) + v * (b as number);
      return Math.abs(along - Math.round(along / (gap as number)) * (gap as number)) < 0.12;
    });
    if (isCrack && y > FLOOR + 8) return 'sky3';
    return shade(ICE, light * 0.8 + 0.12 + (smooth(u / 5, v / 4, 1812) - 0.5) * 0.3 - (y < FLOOR + 3 ? 0.2 : 0), x, y);
  });
  // People in the wall, some way in. One only sees them when one has stopped looking.
  for (const [x, foot, tall] of [[72, 82, 38], [118, 80, 34], [150, 78, 20], [246, 81, 37], [292, 80, 35], [318, 78, 26]] as const) {
    canvas.paint((px, py, current) => {
      const up = (foot - py) / tall;
      if (up < 0 || up > 1 || current === null) return current;
      const across = Math.abs(px + 0.5 - x) / tall;
      const isBody = up > 0.8 ? Math.hypot(across, up - 0.89) < 0.1 : across < 0.17 - up * 0.07;
      return isBody && dither(px, py) > 0.22 ? (up > 0.8 && dither(px, py) > 0.6 ? 'sky2' : 'sky0') : current;
    });
  }
  // What hangs from above
  for (let at = 0; at < 26; at += 1) {
    const x = Math.floor(noise(at, 1, 1813) * width);
    const long = 8 + noise(at, 2, 1813) * 26;
    canvas.paint((px, py, current) => {
      const half = 3.4 * (1 - py / long);
      if (py > long || Math.abs(px - x) > half) return current;
      return px < x ? 'stone4' : 'sky2';
    });
  }
  return canvas;
};

/** The hall of somebody who meant well. It has been tidied every day for forty years. */
const winterHall = (): Canvas => {
  const lights = [[192, 40, 150, 0.62], [70, 60, 80, 0.24], [314, 60, 80, 0.24]] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.16 + lit(x, y, lights);
    if (y < FLOOR) {
      const across = Math.abs(x + 0.5 - 192);
      // A window of ice in the middle, and the sky behind it
      const isWindow = across < 34 && y > 8 && y < 74 && Math.hypot(across, Math.max(0, 42 - y)) < 34;
      if (isWindow) {
        const spoke = Math.atan2(y - 42, across + 0.01);
        const isBar = Math.abs(Math.sin(spoke * 6)) < 0.1 || Math.abs(Math.hypot(across, y - 42) - 17) < 0.8;
        return isBar ? 'sky1' : shade(['sky2', 'sky3', 'stone4'], 0.9 - y / 110 + (smooth(x / 9, y / 9, 1820) - 0.5) * 0.4, x, y);
      }
      const row = Math.floor(y / 14);
      const joint = y % 14 === 13 || (x + (row % 2) * 17) % 34 === 0;
      return shade(ICE, light + (noise(Math.floor((x + (row % 2) * 17) / 34), row, 1821) - 0.5) * 0.12 - (joint ? 0.12 : 0) + (y % 14 === 0 ? 0.08 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const isDark = (Math.floor(u / 8) + Math.floor(v / 5)) % 2 === 0;
    const gleam = Math.max(0, 1 - Math.abs(x - 192) / (30 + (y - FLOOR))) * 0.2;
    return shade(ICE, light * 0.8 + 0.16 + gleam - (isDark ? 0.12 : 0) - (y < FLOOR + 3 ? 0.18 : 0), x, y);
  });
  // Beds along both walls, all of them made
  for (const x of [8, 46, 84, 270, 308, 346]) {
    canvas.rect(x, 74, 30, 16, 'sky0').rect(x, 73, 30, 2, 'stone4').rect(x + 1, 76, 28, 6, 'stone4').rect(x + 2, 76, 7, 4, 'stone3');
    const quilt: Colour = x % 3 === 0 ? 'plum1' : x % 3 === 1 ? 'fire1' : 'leaf2';
    canvas.rect(x + 10, 76, 19, 7, quilt).rect(x + 10, 76, 19, 1, 'stone4');
    for (let at = 0; at < 4; at += 1) canvas.rect(x + 12 + at * 5, 78, 2, 3, 'fire4');
    canvas.rect(x, 88, 2, 4, 'sky1').rect(x + 28, 88, 2, 4, 'sky1');
  }
  // Pillars that have grown, and not been built
  for (const x of [128, 240]) {
    canvas.paint((px, py, current) => {
      const half = 8 + ((py - 46) / 46) ** 2 * 7;
      const across = (px + 0.5 - x - 8) / half;
      if (Math.abs(across) > 1 || py > FLOOR + 6) return current;
      return Math.abs(across) > 0.88 ? 'sky0' : shade(ICE, 0.62 - across * 0.2 + (smooth(px / 3, py / 11, 1822) - 0.5) * 0.3, px, py);
    });
  }
  return canvas;
};

/** The sea in the north, which has not quite decided to be a sea. */
const northSea = (): Canvas => {
  const horizon = 50;
  return new Canvas(width, height).paint((x, y) => {
    if (y < horizon) {
      const peak = horizon - ridge(x, 5, 20) * (x < 150 || x > 250 ? 1 : 0.2);
      if (y > peak) return ridge(x + 2, 5, 20) < ridge(x, 5, 20) ? 'sky2' : 'sky3';
      return shade(['stone1', 'stone2', 'stone3', 'stone3', 'stone4'], 0.2 + (y / horizon) * 0.7 + (smooth(x / 40, y / 8, 1830) - 0.5) * 0.4, x, y);
    }
    if (y >= FLOOR + 2) {
      // The deck, with snow that nobody has swept yet
      const [u, v] = onFloor(x, y);
      const board = (((u % 5) + 5) % 5) < 0.4;
      if (smooth(u / 6, v / 5, 1831) > 0.6) return shade(['stone3', 'stone4', 'stone4'], 0.6 + (dither(x, y) - 0.5) * 0.4, x, y);
      return shade(['bark0', 'bark1', 'bark2', 'bark3'], 0.56 - (board ? 0.3 : 0) + (noise(Math.floor(u / 5), v >> 3, 1832) - 0.5) * 0.24, x, y);
    }
    if (y >= FLOOR - 7) return y === FLOOR - 7 || y === FLOOR + 1 ? 'ink' : y < FLOOR - 4 ? 'stone4' : x % 24 < 3 ? 'bark1' : 'bark2';
    const depth = 560 / (y - horizon + 5);
    const [u, v] = [((x - width / 2) * depth) / 60 + 500, depth * 3];
    // Plates of ice, all of them drifting a little closer
    const plate = smooth(u / 3, v / 3.4, 1833);
    if (plate > 0.56) return plate > 0.6 ? 'stone4' : 'sky3';
    return plate > 0.52 ? 'sky1' : shade(['dusk', 'sky0', 'sky0', 'sky1'], 0.45 + Math.sin(v * 1.3) * 0.16, x, y);
  });
};

/** Where battles are fought in the north. */
export function buildIceBackdrops(): Record<string, Canvas> {
  return { 'north-sea': northSea(), snowfield: snowfield(), glacier: glacier(), 'winter-hall': winterHall() };
}
