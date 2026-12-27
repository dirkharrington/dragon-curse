import { cindermaw } from './bosses';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';
import { nothingAt } from './spireTiles';

const SHEET: Ramp = ['stone1', 'stone2', 'stone3', 'stone4', 'stone4'];
const CAT: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const GORSE: Ramp = ['ink', 'leaf0', 'leaf1', 'leaf2'];

/** Where the word was taken from. It is as wide as a step and as long as two, and that is all that can be said about it. */
const gap = (): Canvas =>
  new Canvas(36, 36).paint((x, y) => {
    const rim = Math.min(x, 35 - x);
    if (rim < 1) return 'ink';
    return rim < 2.4 ? 'stone2' : nothingAt(x, y);
  });

/** The same place, once somebody has said what it is. */
const gapBridge = (): Canvas =>
  gap().paint((x, y, current) => {
    if (x < 4 || x > 31) return current;
    if (x < 7 || x > 28) return x === 4 || x === 31 ? 'ink' : x === 5 || x === 29 ? 'bark3' : 'bark1';
    if (y % 6 === 5) return 'ink';
    if (y % 6 === 0) return 'bark4';
    return noise(x >> 2, Math.floor(y / 6), 3100) > 0.64 ? 'bark3' : 'bark2';
  });

/** Paper with lines on it, for whatever is drawn on a wall. */
const paper = (canvas: Canvas): Canvas =>
  canvas.paint((x, y) => (y % 6 === 2 && y > 4 && noise(x >> 1, y, 3110) > 0.42 ? 'plum0' : noise(x, y, 3111) > 0.94 ? 'bark3' : 'bark4'));

/** A wall on which somebody has drawn a door. It is a good drawing. */
const chalkDoor = (): Canvas => {
  const canvas = paper(new Canvas(16, 30)).rect(0, 0, 16, 1, 'bark3').rect(0, 1, 16, 1, 'bark1').rect(0, 27, 16, 1, 'bark2').rect(0, 28, 16, 2, 'ink');
  canvas.rect(2, 5, 12, 22, 'stone3');
  for (const [x, y, w, h] of [[2, 5, 12, 1], [2, 5, 1, 22], [13, 5, 1, 22], [4, 8, 8, 1], [4, 14, 8, 1], [4, 8, 1, 7], [11, 8, 1, 7], [4, 17, 8, 1], [4, 24, 8, 1], [4, 17, 1, 8], [11, 17, 1, 8]] as const) canvas.rect(x, y, w, h, 'sky0');
  return canvas.set(10, 15, 'sky0').set(10, 16, 'sky0');
};

/** A wall with nothing on it at all. Somebody has wiped it down rather often. */
const blankWall = (): Canvas => paper(new Canvas(16, 30)).rect(0, 0, 16, 1, 'bark3').rect(0, 1, 16, 1, 'bark1').rect(0, 27, 16, 1, 'bark2').rect(0, 28, 16, 2, 'ink');

/** A coat on a hook that is much too low for a grown man. */
const smallHook = (): Canvas => {
  const canvas = new Canvas(14, 18).rect(6, 0, 2, 4, 'stone2').polygon([[3, 3], [10, 3], [12, 15], [1, 15]], 'sky1').rect(3, 4, 2, 11, 'sky2').rect(7, 4, 1, 11, 'sky0');
  return canvas.rect(5, 3, 4, 1, 'stone4').set(8, 7, 'fire4').set(8, 10, 'fire4').set(8, 13, 'fire4').outline('ink');
};

/** It is pointed at the south-west, where there is a village with a smithy. */
const telescope = (): Canvas => {
  const canvas = new Canvas(26, 28).line(12, 14, 6, 26, 'bark1').line(13, 14, 13, 27, 'bark2').line(14, 14, 20, 26, 'bark1');
  canvas.polygon([[2, 14], [18, 4], [21, 9], [5, 18]], 'fire2').line(3, 14, 18, 5, 'fire4').polygon([[18, 2], [24, 4], [23, 10], [20, 11]], 'fire3').line(8, 11, 11, 15, 'bark1').line(13, 8, 16, 12, 'bark1');
  return canvas.outline('ink');
};

/** Three rings of chalk, with small neat writing in between. It has been wiped away and drawn again, seven times. */
const chalkCircle = (): Canvas =>
  new Canvas(96, 64).paint((x, y) => {
    const far = Math.hypot((x - 47.5) / 1.5, y - 31.5);
    const angle = Math.atan2(y - 31.5, (x - 47.5) / 1.5);
    if (Math.abs(far - 30) < 0.8 || Math.abs(far - 20) < 0.7 || Math.abs(far - 6) < 0.6) return noise(x >> 1, y >> 1, 3150) > 0.12 ? 'stone4' : 'stone2';
    if (far > 22.5 && far < 27.5) return noise(Math.floor(angle * 24), Math.floor(far), 3151) > 0.58 ? 'stone3' : null;
    // Seven lines, from the middle to the rim, and the letters that they are for have been wiped away
    const line = (((angle + Math.PI) / (Math.PI * 2)) * 7) % 1;
    if (far > 6 && far < 20 && Math.abs(line - 0.5) < 0.4 / far) return 'stone2';
    return far < 30 && noise(x >> 2, y >> 1, 3152) > 0.82 && dither(x, y) > 0.6 ? 'stone1' : null;
  });

const wordDoor = (): Canvas => {
  const canvas = new Canvas(16, 30).rect(0, 0, 16, 30, 'bark2').rect(0, 0, 16, 1, 'bark4').rect(1, 2, 14, 28, 'ink');
  return canvas.rect(1, 2, 3, 28, 'bark3').rect(1, 2, 1, 28, 'bark4').rect(3, 14, 1, 2, 'fire4').rect(5, 26, 9, 4, 'dusk');
};

/** So dark that nobody can see where to put a foot. */
const theDark = (): Canvas =>
  new Canvas(40, 44).paint((x, y) => {
    const far = Math.max(Math.abs(x + 0.5 - 20) / 20, Math.abs(y + 0.5 - 24) / 21) + (noise(x >> 2, y >> 2, 3120) - 0.5) * 0.16;
    if (far > 1) return null;
    if (far > 0.84) return dither(x, y) > (far - 0.84) * 6 ? 'ink' : null;
    return noise(x >> 1, y >> 1, 3121) > 0.96 ? 'dusk' : 'ink';
  });

/** A hook for a lamp. There is a very small label on it. */
const lampHook = (isLit: boolean): Canvas => {
  const canvas = new Canvas(18, 34).rect(4, 6, 2, 27, 'stone0').rect(4, 6, 1, 27, 'stone2').rect(1, 31, 8, 2, 'stone1').rect(4, 5, 9, 2, 'stone1').rect(12, 6, 1, 4, 'stone1');
  canvas.rect(2, 19, 7, 5, 'stone4').rect(3, 21, 5, 1, isLit ? 'ink' : 'stone2');
  if (isLit) canvas.ellipse(12.5, 14, 5, 6, 'fire3').ellipse(12.5, 14, 3.4, 4.4, 'fire4').ellipse(12.5, 15, 1.6, 2, 'stone4').rect(10, 8, 5, 2, 'bark1').rect(10, 19, 5, 1, 'bark1');
  return canvas.outline('ink');
};

/** Something large under a sheet. It is heavy, and nobody has written down what it is. */
const dustSheet = (): Canvas => {
  const canvas = sculpt(36, 46, [
    { ramp: SHEET, balls: [...limb([9, 14, 0, 8], [27, 12, 0, 8]), ...limb([8, 28, 2, 9], [28, 28, 2, 9]), ...limb([8, 38, 4, 7.4], [28, 38, 4, 7.4])], rough: 0.1 },
    { ramp: SHEET, balls: [...limb([6, 18, 7, 3], [5, 40, 8, 3]), ...limb([17, 16, 8, 3], [16, 40, 9, 3.4]), ...limb([30, 18, 7, 3], [31, 40, 8, 3])], rough: 0.08 },
  ]).outline('ink');
  return canvas.rect(14, 24, 9, 6, 'bark4').rect(14, 24, 9, 1, 'stone4').line(20, 26, 20, 28, 'ink').line(16, 27, 18, 27, 'ink').set(18, 24, 'fire1');
};

/** Where it stood. There is dust, and four clean squares in it. */
const dustMarks = (): Canvas => {
  const canvas = new Canvas(32, 32).paint((x, y) => (Math.hypot((x - 15.5) / 16, (y - 15.5) / 14) < 1 && dither(x, y) > 0.72 ? 'stone1' : null));
  for (const [x, y] of [[4, 6], [25, 6], [4, 23], [25, 23]] as const) canvas.box(x, y, 4, 4, 'dusk', 'stone2');
  return canvas;
};

/** A stand with a card. Whoever reads the card aloud says what the thing next to it is. */
const wordPlate = (isSaid: boolean): Canvas => {
  const canvas = new Canvas(16, 22).rect(7, 11, 2, 9, 'bark1').rect(7, 11, 1, 9, 'bark3').rect(4, 19, 8, 2, 'bark2');
  canvas.box(1, 2, 14, 10, isSaid ? 'fire4' : 'stone4', 'bark1').rect(2, 3, 12, 1, 'stone4');
  if (isSaid) canvas.rect(3, 6, 2, 3, 'ink').rect(6, 6, 2, 3, 'ink').rect(9, 6, 1, 3, 'ink').rect(11, 6, 2, 3, 'ink').rect(3, 7, 10, 1, 'bark0');
  else canvas.rect(3, 9, 10, 1, 'stone2');
  return canvas.outline('ink');
};

/** Coats, and a tag on every one. Nobody has come back for any of them. */
const coatRack = (hasBridge: boolean): Canvas => {
  const canvas = new Canvas(34, 36).rect(1, 4, 32, 2, 'bark2').rect(1, 4, 32, 1, 'bark3').rect(2, 5, 2, 29, 'bark1').rect(30, 5, 2, 29, 'bark1').rect(0, 33, 6, 2, 'bark1').rect(28, 33, 6, 2, 'bark1');
  for (const [index, [dark, light]] of ([['fire0', 'fire1'], ['leaf0', 'leaf1'], ['sky0', 'sky1'], ['bark0', 'bark1']] as const).entries()) {
    const x = 4 + index * 7;
    canvas.polygon([[x, 9], [x + 6, 9], [x + 7, 29], [x - 1, 29]], dark).rect(x + 1, 9, 2, 19, light).rect(x + 2, 6, 1, 3, 'stone2').rect(x + 4, 13, 3, 5, 'stone4').set(x + 5, 15, 'stone2');
  }
  if (hasBridge) canvas.rect(16, 11, 8, 6, 'fire4').rect(17, 13, 6, 1, 'ink').rect(17, 15, 4, 1, 'bark1');
  return canvas.outline('ink');
};

/** LOST AND FOUND, it says. The drawers are very well oiled. */
const lostDrawer = (): Canvas => {
  const canvas = new Canvas(34, 30).box(1, 7, 32, 22, 'bark2', 'bark0').rect(0, 5, 34, 3, 'bark3').rect(0, 5, 34, 1, 'bark4');
  for (const y of [10, 19]) for (const x of [3, 18]) canvas.box(x, y, 13, 8, 'bark1', 'bark0').rect(x + 1, y + 1, 11, 1, 'bark3').rect(x + 3, y + 2, 7, 3, 'stone4').rect(x + 4, y + 3, 5, 1, 'stone1').rect(x + 5, y + 6, 3, 1, 'fire4');
  return canvas.box(10, 0, 14, 6, 'stone4', 'bark0').rect(12, 2, 4, 1, 'ink').rect(18, 2, 4, 1, 'ink').outline('ink');
};

/** A lamp that has never flickered. It would not dare. */
const spireLamp = (): Canvas => {
  const canvas = new Canvas(14, 38).rect(6, 12, 2, 24, 'bark1').rect(6, 12, 1, 24, 'bark3').rect(3, 34, 8, 2, 'bark2').box(3, 2, 8, 11, 'fire4', 'bark1').rect(4, 1, 6, 1, 'bark2').rect(6, 5, 2, 5, 'stone4');
  return canvas.outline('ink');
};

/** Jars, in rows, by the alphabet. There is a word in every one of them, and most of them are trying to get out. */
const jarShelf = (special: 'none' | 'jar' | 'open' = 'none'): Canvas => {
  const canvas = new Canvas(32, 42).box(0, 1, 32, 40, 'bark0', 'ink').rect(0, 1, 32, 2, 'bark3');
  for (const y of [14, 27, 39]) canvas.rect(1, y, 30, 2, 'bark2').rect(1, y, 30, 1, 'bark3');
  for (const [row, y] of [14, 27, 39].entries()) {
    for (const [at, x] of [3, 10, 17, 24].entries()) {
      const glow = (['plum1', 'sky2', 'leaf2', 'fire2', 'plum2', 'sky1'] as const)[(row * 4 + at * 3) % 6] as Colour;
      if (special !== 'none' && row === 1 && at === 2) continue;
      canvas.rect(x, y - 8, 5, 8, 'stone1').rect(x + 1, y - 7, 3, 6, 'dusk').rect(x + 1, y - 4 - ((row + at) % 3), 3, 2, glow).rect(x, y - 9, 5, 1, 'bark3').set(x, y - 7, 'stone3');
    }
  }
  if (special === 'jar') canvas.rect(16, 17, 7, 10, 'stone2').rect(17, 18, 5, 8, 'stone4').rect(16, 16, 7, 1, 'bark3').set(16, 18, 'stone4');
  if (special === 'open') canvas.rect(16, 17, 7, 10, 'stone2').rect(17, 18, 5, 8, 'fire4').rect(18, 20, 3, 6, 'stone4').rect(16, 16, 7, 1, 'bark3').rect(20, 20, 1, 6, 'bark2');
  return canvas;
};

/** A piece of a very long table, laid for somebody who has not come. */
const laidTable = (isLast: boolean): Canvas => {
  const canvas = new Canvas(32, 30).rect(0, 4, 32, 18, 'stone4').rect(0, 4, 32, 1, 'stone3').rect(0, 20, 32, 5, 'stone2').rect(0, 25, 32, 1, 'ink');
  for (let x = 2; x < 32; x += 5) canvas.rect(x, 21, 1, 4, 'stone3');
  for (const x of [8, 24]) {
    canvas.ellipse(x, 9, 4.6, 2.8, 'stone2').ellipse(x, 9, 3, 1.6, 'stone3').rect(x - 7, 7, 1, 5, 'stone1').rect(x + 6, 7, 1, 5, 'stone1');
    canvas.ellipse(x, 17, 4.6, 2.8, 'stone2').ellipse(x, 17, 3, 1.6, 'stone3').rect(x - 7, 15, 1, 5, 'stone1').rect(x + 6, 15, 1, 5, 'stone1');
  }
  canvas.rect(15, 5, 2, 8, 'stone1').rect(13, 4, 6, 1, 'stone1').rect(13, 1, 1, 3, 'stone3').rect(18, 1, 1, 3, 'stone3').set(13, 0, 'fire4').set(18, 0, 'fire4');
  if (isLast) canvas.rect(30, 4, 2, 22, 'stone2').rect(31, 4, 1, 22, 'ink');
  return canvas;
};

const spireChair = (): Canvas =>
  new Canvas(14, 26).box(2, 1, 10, 15, 'plum0', 'bark1').rect(3, 2, 8, 1, 'plum1').rect(1, 15, 12, 4, 'plum1').rect(1, 18, 12, 1, 'bark1').rect(2, 19, 2, 6, 'bark1').rect(10, 19, 2, 6, 'bark1').outline('ink');

/** A hatch in the wall, with a rope. It goes up, it goes down, and it has never said a word. */
const dumbWaiter = (hasSoup: boolean): Canvas => {
  const canvas = new Canvas(20, 24).box(0, 0, 20, 22, 'bark2', 'bark0').rect(1, 1, 18, 1, 'bark4').rect(3, 4, 14, 14, 'ink').rect(3, 17, 14, 1, 'bark3').rect(9, 3, 1, 6, 'bark3').rect(17, 6, 2, 3, 'fire4');
  if (hasSoup) canvas.ellipse(10, 15, 5, 2, 'stone3').ellipse(10, 14, 4, 1.4, 'fire3').set(8, 10, 'stone3').set(9, 8, 'stone3').set(12, 9, 'stone3').set(11, 11, 'stone3');
  else canvas.box(6, 9, 8, 6, 'stone4', 'stone2').rect(8, 11, 4, 1, 'stone1');
  return canvas;
};

/** As large as a sofa. It is asleep, and the whole tower hums with it. */
const bigCat = (): Canvas => {
  const stripe = (x: number): Part => ({ ramp: ['ink', 'ink', 'dusk'], balls: limb([x, 9, 8, 2], [x + 2, 17, 13, 2]) });
  const canvas = sculpt(68, 44, [
    { ramp: CAT, balls: [...limb([22, 26, 0, 15], [44, 25, 0, 17]), ...limb([20, 34, 4, 8], [50, 34, 4, 8])], rough: 0.32 },
    { ramp: CAT, balls: limb([56, 32, 4, 7], [46, 39, 12, 5], [28, 40, 14, 4.4], [16, 38, 15, 3.6]), rough: 0.3, glow: 0.06 },
    { ramp: CAT, balls: [{ x: 15, y: 25, z: 14, r: 10 }, ...limb([7, 17, 14, 3], [6, 11, 14, 1]), ...limb([20, 16, 14, 3], [22, 10, 14, 1])], rough: 0.28, glow: 0.06 },
    stripe(32),
    stripe(41),
    stripe(50),
  ]).outline('ink');
  // Asleep, and pleased about it
  canvas.line(8, 25, 11, 26, 'ink').line(16, 26, 19, 25, 'ink').rect(12, 28, 3, 2, 'skin1').line(11, 31, 13, 32, 'ink').line(14, 32, 16, 31, 'ink');
  return canvas.line(2, 28, 7, 29, 'stone3').line(2, 31, 7, 30, 'stone3').line(20, 29, 25, 28, 'stone3').line(20, 30, 25, 31, 'stone3');
};

/** The same cat, now that somebody has told it what it is. */
const smallCat = (): Canvas => {
  const canvas = sculpt(20, 20, [
    { ramp: CAT, balls: limb([11, 15, 0, 4], [11, 10, 1, 3]), rough: 0.2 },
    { ramp: CAT, balls: [{ x: 8, y: 6, z: 4, r: 4 }], rough: 0.2 },
    { ramp: CAT, balls: limb([14, 16, 0, 1.6], [18, 14, 0, 1.4], [18, 9, 0, 1]) },
  ]).outline('ink');
  return canvas.polygon([[5, 3], [5, 0], [8, 2]], 'ink').polygon([[10, 2], [12, 0], [12, 4]], 'ink').set(6, 6, 'leaf4').set(10, 6, 'leaf4').set(8, 8, 'skin1');
};

const catBowl = (hasWord: boolean): Canvas => {
  const canvas = new Canvas(14, 10).ellipse(7, 5, 6, 3.4, 'sky1').ellipse(7, 4, 4.6, 2, 'sky0').ellipse(7, 4, 3, 1.2, 'stone3').outline('ink');
  return hasWord ? canvas.rect(3, 6, 8, 2, 'fire4').rect(4, 7, 6, 1, 'ink') : canvas;
};

/** A door for two, with a knocker in the shape of a question. */
const lastDoor = (isOpen: boolean): Canvas => {
  const canvas = new Canvas(36, 46).rect(0, 0, 36, 46, 'bark1').rect(0, 0, 36, 2, 'bark4').rect(1, 2, 34, 1, 'bark3').rect(3, 4, 30, 42, 'ink');
  if (isOpen) return canvas.rect(3, 4, 4, 42, 'plum0').rect(29, 4, 4, 42, 'plum0').rect(9, 38, 18, 2, 'stone0').rect(8, 41, 20, 2, 'stone0').rect(7, 44, 22, 2, 'stone0');
  for (const x of [4, 18]) {
    canvas.rect(x, 5, 14, 41, 'plum0').rect(x, 5, 14, 1, 'plum1');
    for (const y of [9, 27]) canvas.box(x + 2, y, 10, 14, 'plum0', 'plum1').rect(x + 3, y + 1, 8, 1, 'ink');
  }
  // The knocker
  canvas.ellipse(18, 22, 4, 4, 'fire4').ellipse(18, 22, 2.2, 2.2, 'plum0').rect(13, 22, 5, 5, 'plum0').rect(17, 25, 2, 3, 'fire4').rect(17, 30, 2, 2, 'fire4');
  return canvas;
};

/** The Spire from the outside. It is a little too straight. */
const spire = (): Canvas => {
  const [width, height] = [116, 190] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const across = Math.abs(x + 0.5 - 58);
    if (y < 44) {
      const roof = ((y - 2) / 42) * 30;
      if (y < 2 || across > roof) return null;
      if (y > 41) return 'bark1';
      return (y + Math.floor(across / 5) * 2) % 6 === 0 ? 'ink' : x < 54 ? 'plum1' : x < 64 ? 'plum0' : 'dusk';
    }
    const half = y > 172 ? 50 : y > 164 ? 40 : 26 + Math.max(0, y - 44) * 0.06;
    if (across > half) return null;
    const row = y >> 3;
    const joint = y % 8 === 7 || (x + (row % 2) * 7) % 14 === 0;
    if (y % 40 < 2) return x < 60 ? 'stone4' : 'stone2';
    const light = 0.75 - (x - 58 + half) / (half * 2) + (noise((x + (row % 2) * 7) >> 3, row, 3130) - 0.5) * 0.16;
    if (joint) return light > 0.35 ? 'stone1' : 'dusk';
    return light > 0.55 ? 'stone3' : light > 0.3 ? 'stone2' : light > 0.02 ? 'stone1' : 'stone0';
  });
  // Windows, all of them clean, and all but one of them dark
  for (const [row, y] of [54, 78, 100, 122, 146].entries()) {
    for (const x of [44, 58, 72]) canvas.rect(x - 4, y, 9, 13, 'ink').rect(x - 3, y + 1, 7, 11, row === 0 && x === 58 ? 'fire4' : 'sky0').rect(x, y + 1, 1, 11, 'ink').rect(x - 5, y + 13, 11, 1, 'stone4');
  }
  canvas.rect(48, 160, 20, 30, 'bark0').rect(50, 162, 16, 28, 'plum0').rect(50, 162, 16, 1, 'plum1').rect(57, 162, 2, 28, 'ink').rect(54, 176, 2, 2, 'fire4').rect(44, 188, 28, 2, 'stone3');
  canvas.box(70, 172, 12, 9, 'stone4', 'bark1').rect(72, 175, 8, 1, 'stone1').rect(72, 177, 5, 1, 'stone1');
  return canvas.outline('ink');
};

/** Yellow in every month of the year, and sharp in all of them. */
const gorse = (): Canvas => {
  const canvas = sculpt(20, 18, [{ ramp: GORSE, balls: [{ x: 7, y: 11, z: 0, r: 6 }, { x: 13, y: 12, z: 1, r: 5 }, { x: 10, y: 7, z: 1, r: 4.6 }], rough: 0.7 }]).outline('ink');
  for (let at = 0; at < 14; at += 1) {
    const [x, y] = [3 + Math.floor(noise(at, 1, 3140) * 14), 3 + Math.floor(noise(at, 2, 3140) * 12)];
    if (canvas.get(x, y) !== null) canvas.rect(x, y, 1 + (at % 2), 1, 'fire4');
  }
  return canvas;
};

/** A heap of paper, with its corners straightened. */
const paperStack = (): Canvas => {
  const canvas = new Canvas(16, 18);
  for (let at = 0; at < 6; at += 1) canvas.rect(2 + (at % 2), 14 - at * 2, 11, 3, 'stone3').rect(2 + (at % 2), 14 - at * 2, 11, 1, 'stone4').rect(2 + (at % 2), 16 - at * 2, 11, 1, 'stone1');
  return canvas.rect(5, 5, 6, 1, 'stone1').outline('ink');
};

/** NOTHING TO SEE HERE. Once somebody has taken a word off it, it says rather the opposite. */
const nothingSign = (isWhole: boolean): Canvas => {
  const canvas = new Canvas(30, 26).rect(6, 14, 2, 11, 'bark1').rect(22, 14, 2, 11, 'bark1').box(1, 1, 28, 14, 'stone4', 'bark1');
  if (isWhole) canvas.rect(4, 4, 22, 2, 'ink').rect(8, 4, 1, 2, 'stone4').rect(14, 4, 1, 2, 'stone4').rect(20, 4, 1, 2, 'stone4');
  else canvas.rect(4, 5, 22, 1, 'stone3');
  return canvas.rect(4, 9, 5, 2, 'stone1').rect(11, 9, 6, 2, 'stone1').rect(19, 9, 7, 2, 'stone1').outline('ink');
};

/** What the dragon looks like without the ring, and with its name: the colour of a copper kettle in the morning. */
const FREE: Readonly<Partial<Record<Colour, Colour>>> = {
  plum0: 'bark0',
  fire0: 'bark1',
  fire1: 'bark2',
  fire2: 'bark3',
};
export const freed = (dragon: Canvas): Canvas => dragon.paint((_x, _y, colour) => (colour === null ? null : (FREE[colour] ?? colour)));

/** What the people of Aldercrest have put down for it: a candle each, and somebody's bell. */
const candlesForIt = (): Canvas => {
  const canvas = new Canvas(34, 20).ellipse(17, 16, 16, 3.4, 'dusk');
  for (const [x, y, tall] of [[4, 14, 5], [9, 16, 8], [14, 14, 4], [23, 16, 7], [28, 14, 5]] as const) canvas.rect(x, y - tall, 3, tall, 'stone4').rect(x + 2, y - tall, 1, tall, 'stone2').rect(x + 1, y - tall - 3, 1, 2, 'fire4').set(x + 1, y - tall - 1, 'fire2');
  return canvas.polygon([[17, 8], [20, 8], [22, 15], [15, 15]], 'fire3').rect(18, 6, 1, 2, 'fire4').rect(18, 15, 1, 1, 'bark0');
};

/** Everything that stands on the moor and in the Spire, and what is left of it the day after. */
export function buildSpireProps(): Record<string, Canvas> {
  return {
    gap: gap(),
    'gap-bridge': gapBridge(),
    'chalk-door': chalkDoor(),
    'word-door': wordDoor(),
    'blank-wall': blankWall(),
    'small-hook': smallHook(),
    telescope: telescope(),
    'chalk-circle': chalkCircle(),
    'the-dark': theDark(),
    'lamp-hook': lampHook(false),
    'lamp-hook-lit': lampHook(true),
    'dust-sheet': dustSheet(),
    'dust-marks': dustMarks(),
    'word-plate': wordPlate(false),
    'word-plate-said': wordPlate(true),
    'coat-rack': coatRack(false),
    'coat-rack-bridge': coatRack(true),
    'lost-drawer': lostDrawer(),
    'spire-lamp': spireLamp(),
    'jar-shelf': jarShelf(),
    'jar-shelf-ajar': jarShelf('jar'),
    'jar-shelf-open': jarShelf('open'),
    'laid-table': laidTable(false),
    'laid-table-end': laidTable(true),
    'spire-chair': spireChair(),
    'dumb-waiter': dumbWaiter(false),
    'dumb-waiter-soup': dumbWaiter(true),
    'big-cat': bigCat(),
    'small-cat': smallCat(),
    'cat-bowl': catBowl(false),
    'cat-bowl-word': catBowl(true),
    'last-door': lastDoor(false),
    'last-door-open': lastDoor(true),
    spire: spire(),
    gorse: gorse(),
    'paper-stack': paperStack(),
    'nothing-sign': nothingSign(true),
    'nothing-sign-after': nothingSign(false),
    'cindermaw-loose': cindermaw(false, false),
    'cindermaw-asleep': cindermaw(true, false),
    'aurelis-landed': freed(cindermaw(false, false)),
    'aurelis-bowed': freed(cindermaw(true, false)),
    'candles-for-it': candlesForIt(),
  };
}
