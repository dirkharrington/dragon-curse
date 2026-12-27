import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { cindermaw } from './bosses';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { freed } from './spireProps';
import { nothingAt } from './spireTiles';

const { width, height } = VIEW;
const HEATH: Ramp = ['ink', 'bark0', 'leaf0', 'leaf1', 'leaf2'];
const BOARDS: Ramp = ['ink', 'dusk', 'plum0', 'plum1'];
const SLATE: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];

/** The moor, in the late light. The Spire stands on it like something that somebody has underlined. */
const moor = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    const hill = 74 + Math.sin(x / 41) * 5 + Math.sin(x / 17 + 2) * 2;
    if (y < hill) {
      const cloud = smooth(x / 40, y / 8, 3301) * 0.7 + smooth(x / 13, y / 4, 3302) * 0.3;
      const down = y / 78;
      if (cloud > 0.62) return shade(['plum0', 'plum1', 'fire1', 'fire3'], down * 0.8 + (cloud - 0.62) * 0.6, x, y);
      return shade(['sky0', 'plum0', 'plum1', 'fire2', 'fire4'], down * 0.92, x, y);
    }
    if (y < FLOOR + 2) return shade(HEATH, 0.24 + (y - hill) * 0.012 + (smooth(x / 9, y / 3, 3303) - 0.5) * 0.3, x, y);
    const [u, v] = onFloor(x, Math.max(FLOOR, y));
    const heather = smooth(u / 2.4, v / 2.4, 3304);
    if (heather > 0.62 && noise(x, y, 3305) > 0.6) return noise(x, y, 3306) > 0.7 ? 'plum2' : 'plum1';
    return shade(HEATH, 0.42 + (smooth(u / 4, v / 4, 3307) - 0.5) * 0.6 + (y - FLOOR) * 0.0012, x, y);
  });
  // The tower, a long way off, with one light in it
  canvas.polygon([[298, 34], [306, 12], [314, 34]], 'ink').rect(300, 34, 12, 42, 'ink').rect(297, 70, 18, 8, 'ink').rect(305, 40, 2, 3, 'fire4');
  for (const [x, y] of [[270, 30], [276, 27], [336, 22]] as const) canvas.line(x, y, x + 2, y + 1, 'ink').line(x + 2, y + 1, x + 4, y - 1, 'ink');
  return canvas;
};

/** A room in the Spire: shelves up to the ceiling, and every jar on them has something to say. */
const shelves = (): Canvas => {
  const lights = [[64, 34, 120, 0.5], [320, 34, 120, 0.5]] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.16 + lit(x, y, lights);
    if (y >= FLOOR) {
      const [u, v] = onFloor(x, y);
      const isDark = (Math.floor(u / 4) + Math.floor(v / 4)) % 2 === 0;
      const isJoint = Math.abs(u / 4 - Math.round(u / 4)) < 0.03 || Math.abs(v / 4 - Math.round(v / 4)) < 0.05;
      return shade(BOARDS, light * 0.7 + (isDark ? 0.34 : 0.14) - (isJoint ? 0.2 : 0) - (y < FLOOR + 3 ? 0.14 : 0), x, y);
    }
    // A strip of wallpaper with writing on it, between two bookcases as wide as houses
    const across = Math.abs(x + 0.5 - 192);
    if (across < 34) {
      if (across > 31) return 'bark2';
      if (y > 14 && y < 76 && across < 22) {
        // A window, and nothing in particular outside
        if (across > 19 || y < 17 || y > 73 || across < 1 || Math.abs(y - 45) < 1) return 'bark1';
        return nothingAt(x, y);
      }
      return y % 5 === 2 && noise(x >> 1, y, 3310) > 0.42 ? 'plum0' : light > 0.36 ? 'bark4' : 'bark3';
    }
    const board = y % 17;
    if (board === 15) return light > 0.4 ? 'bark3' : 'bark2';
    if (board === 16) return 'bark0';
    const jar = Math.floor((x + 3) / 9);
    const [i, j] = [(x + 3) % 9, 14 - board];
    const row = Math.floor(y / 17);
    if (i > 6 || j > 10) return 'ink';
    if (j === 10 || j === 9) return i > 0 && i < 6 ? 'bark2' : 'ink';
    if (i === 0 || i === 6) return light > 0.5 ? 'stone2' : 'stone1';
    const word = noise(jar, row, 3311);
    const level = 2 + Math.floor(noise(jar, row, 3312) * 3);
    if (Math.abs(j - level) < 2) return (['plum2', 'sky2', 'fire2', 'leaf2', 'fire4', 'sky3'] as const)[Math.floor(word * 6) % 6] as Colour;
    return 'dusk';
  });
  for (const x of [64, 320]) canvas.rect(x - 1, 40, 3, 50, 'bark1').rect(x - 1, 40, 1, 50, 'bark3').box(x - 6, 18, 13, 23, 'fire4', 'bark0').rect(x - 3, 21, 7, 17, 'stone4').rect(x - 7, 16, 15, 3, 'bark2');
  return canvas;
};

/** The roof of the Spire, among the clouds. Somebody has drawn a circle on it, and has not been satisfied with it seven times. */
const roof = (mood: 'waiting' | 'bound' | 'free'): Canvas => {
  const sky: Ramp = mood === 'free' ? ['sky0', 'sky1', 'plum1', 'fire2', 'fire4'] : ['ink', 'dusk', 'sky0', 'plum0', 'plum1'];
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y < FLOOR - 6) {
      const cloud = smooth(x / 46 + y / 90, y / 9, 3320) * 0.64 + smooth(x / 15, y / 5, 3321) * 0.36;
      const down = y / (FLOOR - 6);
      if (cloud < 0.3 && mood !== 'free' && noise(x, y, 3322) > 0.985) return 'stone4';
      if (cloud > 0.58 + (1 - down) * 0.14) return shade(mood === 'free' ? ['plum1', 'fire2', 'fire3', 'stone4'] : ['dusk', 'plum0', 'stone0', 'stone1'], (cloud - 0.5) * 1.5 + down * 0.24, x, y);
      return shade(sky, down * 0.86 + (cloud - 0.5) * 0.2, x, y);
    }
    // A low wall, and then the slates
    if (y < FLOOR + 1) return y === FLOOR - 6 ? 'stone3' : y > FLOOR - 1 ? 'ink' : (x + (y > FLOOR - 3 ? 9 : 0)) % 18 === 0 ? 'ink' : 'stone1';
    const [u, v] = onFloor(x, y);
    const row = Math.floor(v / 1.6);
    const isJoint = Math.abs(v / 1.6 - Math.round(v / 1.6)) < 0.08 || Math.abs((u + (row % 2) * 1.4) / 2.8 - Math.round((u + (row % 2) * 1.4) / 2.8)) < 0.04;
    const far = Math.hypot((x - 192) / 2.9, y - 140);
    const ring = Math.abs(far - 38);
    if (ring < 1 || (ring > 3 && ring < 6 && noise(Math.floor(Math.atan2(y - 140, (x - 192) / 2.9) * 30), Math.floor(ring), 3323) > 0.46)) return mood === 'waiting' ? 'stone3' : mood === 'bound' ? 'plum2' : 'fire4';
    return shade(SLATE, 0.36 + (noise(row, Math.floor((u + (row % 2) * 1.4) / 2.8), 3324) - 0.5) * 0.2 - (isJoint ? 0.2 : 0) + (y - FLOOR) * 0.0014, x, y);
  });
  if (mood === 'waiting') {
    // It goes round and round, up there, and does not look down
    canvas.polygon([[70, 38], [84, 30], [98, 34], [108, 26], [106, 36], [118, 38], [104, 41], [98, 46], [92, 40], [82, 42]], 'ink').line(118, 38, 128, 33, 'ink').rect(68, 37, 4, 2, 'ink').set(71, 37, 'fire4');
    return canvas;
  }
  const dragon = mood === 'bound' ? cindermaw() : freed(cindermaw(false, false)).mirrored();
  canvas.draw(dragon, mood === 'bound' ? 250 : 2, 26);
  // Its shadow
  const middle = mood === 'bound' ? 318 : 66;
  return canvas.paint((x, y, colour) => (y > 132 && y < 146 && Math.hypot((x - middle) / 62, (y - 138) / 7) < 1 && dither(x, y) > 0.45 ? 'ink' : colour));
};

/** Where the last battles are fought. */
export function buildSpireBackdrops(): Record<string, Canvas> {
  return { moor: moor(), shelves: shelves(), summit: roof('waiting'), 'summit-bound': roof('bound'), 'summit-free': roof('free') };
}
