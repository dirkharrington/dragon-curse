import { GALLERY_NUMBERS } from '../../src/content/props';
import { Canvas, dither, noise } from './canvas';
import { ironmaw } from './mineEnemies';
import type { Colour, Ramp } from './palette';
import { limb, sculpt } from './sculpt';

const SHALE: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const ORE: Ramp = ['bark0', 'fire1', 'bark2', 'fire3', 'fire4'];

/** An ore cart, seen from the end that one climbs in at. */
const oreCart = (isTipped: boolean): Canvas => {
  const canvas = new Canvas(26, 26);
  if (isTipped) {
    canvas.draw(sculpt(26, 26, [{ ramp: SHALE, balls: [[6, 21, 5], [12, 23, 4], [3, 24, 3]].map(([x = 0, y = 0, r = 0]) => ({ x, y, z: 0, r })), rough: 0.5 }]), 0, 0);
    canvas.polygon([[11, 4], [24, 8], [22, 23], [9, 19]], 'bark1').polygon([[11, 4], [14, 5], [12, 20], [9, 19]], 'ink').line(14, 5, 24, 8, 'stone3').line(12, 20, 22, 23, 'stone1');
    return canvas.ellipse(23, 12, 3, 3, 'stone1').ellipse(21, 21, 3, 3, 'stone1').set(23, 12, 'stone3').set(21, 21, 'stone3').outline('ink');
  }
  canvas.polygon([[2, 5], [24, 5], [21, 20], [5, 20]], 'bark1').rect(2, 5, 22, 2, 'stone2').rect(2, 5, 22, 1, 'stone4').rect(4, 7, 18, 4, 'ink').rect(4, 11, 18, 1, 'stone0');
  canvas.rect(7, 12, 2, 8, 'stone1').rect(17, 12, 2, 8, 'stone1').rect(10, 14, 6, 4, 'fire3').rect(10, 14, 6, 1, 'fire4').rect(12, 15, 1, 2, 'bark0');
  return canvas.ellipse(6, 21, 3, 3, 'stone1').ellipse(20, 21, 3, 3, 'stone1').set(6, 21, 'stone3').set(20, 21, 'stone3').outline('ink');
};

/** What holds up the mountain. One pats it when one goes past. */
const pitProp = (): Canvas =>
  new Canvas(16, 34).rect(1, 1, 14, 5, 'bark2').rect(1, 1, 14, 1, 'bark3').rect(1, 5, 14, 1, 'bark0').rect(5, 6, 6, 27, 'bark2').rect(5, 6, 2, 27, 'bark3').rect(9, 6, 2, 27, 'bark1').rect(3, 31, 10, 3, 'stone0').set(7, 14, 'bark0').set(8, 22, 'bark0').set(6, 27, 'bark1').line(2, 6, 5, 10, 'bark1').line(13, 6, 10, 10, 'bark1').outline('ink');

const pitLamp = (): Canvas => {
  const canvas = new Canvas(16, 26).paint((x, y) => (Math.hypot(x - 7.5, y - 10) < 8 && dither(x, y) > 0.4 + Math.hypot(x - 7.5, y - 10) / 18 ? 'fire3' : null));
  const lamp = new Canvas(16, 26).rect(6, 1, 4, 3, 'bark2').box(4, 4, 8, 12, 'fire4', 'bark1').rect(6, 8, 4, 7, 'stone4').rect(7, 10, 2, 5, 'fire3').rect(3, 16, 10, 3, 'bark2').rect(3, 16, 10, 1, 'fire3').rect(7, 19, 2, 6, 'stone0').rect(4, 24, 8, 2, 'stone1');
  return canvas.draw(lamp.outline('ink'), 0, 0);
};

/** The same lamp, on a hook. */
const wallLamp = (): Canvas => {
  const canvas = new Canvas(16, 22).paint((x, y) => (Math.hypot(x - 7.5, y - 11) < 8 && dither(x, y) > 0.4 + Math.hypot(x - 7.5, y - 11) / 18 ? 'fire3' : null));
  return canvas.draw(new Canvas(16, 22).rect(7, 1, 2, 4, 'stone1').box(4, 5, 8, 11, 'fire4', 'bark1').rect(6, 8, 4, 7, 'stone4').rect(7, 10, 2, 5, 'fire3').rect(3, 16, 10, 2, 'bark2').outline('ink'), 0, 0);
};

const oreRock = (hasCopper: boolean): Canvas => {
  const canvas = sculpt(20, 20, [
    { ramp: SHALE, balls: [{ x: 9, y: 12, z: 0, r: 7.4 }, { x: 14, y: 14, z: 2, r: 5 }, { x: 6, y: 16, z: 3, r: 4 }], rough: 0.5 },
    ...(hasCopper ? [{ ramp: ORE, balls: [{ x: 7, y: 9, z: 6, r: 3 }, { x: 13, y: 11, z: 7, r: 2.4 }, { x: 9, y: 15, z: 8, r: 2 }], rough: 0.3 }] : []),
  ]);
  return canvas.outline('ink');
};

const crystals = (): Canvas => {
  const canvas = new Canvas(18, 24).paint((x, y) => (dither(x, y) > 0.35 + Math.hypot(x - 9, y - 13) / 15 ? 'sky1' : null));
  const shards = new Canvas(18, 24);
  for (const [x, top, wide, foot] of [[3, 12, 4, 21], [7, 4, 5, 22], [12, 9, 4, 21]] as const) shards.polygon([[x, top + 4], [x + wide / 2, top], [x + wide, top + 4], [x + wide, foot], [x, foot]], 'sky2').rect(x, top + 4, 1, foot - top - 4, 'stone4').rect(x + wide - 1, top + 4, 1, foot - top - 4, 'sky1');
  return canvas.draw(shards.outline('ink'), 0, 0);
};

const DIGITS: Readonly<Record<string, readonly string[]>> = {
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['##.', '..#', '.#.', '#..', '###'],
  3: ['##.', '..#', '.#.', '..#', '##.'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '##.', '..#', '##.'],
  7: ['###', '..#', '.#.', '.#.', '.#.'],
  9: ['###', '#.#', '###', '..#', '##.'],
  0: ['###', '#.#', '#.#', '#.#', '###'],
};

/** The number of a gallery. */
const galleryBoard = (number: string): Canvas => {
  const canvas = new Canvas(16, 16).box(1, 3, 14, 10, 'bark3', 'bark0').rect(2, 4, 12, 1, 'bark4');
  const left = number.length === 1 ? 7 : 5;
  Array.from(number).forEach((digit, at) => canvas.letters(DIGITS[digit] as string[], { '#': 'bark0' }, left + at * 4, 6));
  return canvas.outline('ink');
};

/** Where a number used to hang. Two nails are left. */
const goneBoard = (): Canvas =>
  new Canvas(16, 16).rect(2, 4, 12, 8, 'dusk').set(3, 5, 'stone2').set(12, 5, 'stone2').rect(2, 11, 12, 1, 'ink');

/** Boards across a way that somebody would rather one did not take. */
const boarded = (): Canvas => {
  const canvas = new Canvas(18, 30).rect(1, 2, 16, 28, 'ink');
  for (const [y, lean, tone] of [[4, 1, 'bark2'], [11, -1, 'bark3'], [18, 1, 'bark2'], [24, -1, 'bark1']] as const) {
    canvas.polygon([[0, y + lean], [18, y - lean], [18, y - lean + 5], [0, y + lean + 5]], tone).line(0, y + lean, 17, y - lean, 'bark4').set(3, y + 2, 'stone2').set(14, y + 2, 'stone2');
  }
  return canvas.outline('ink');
};

/** Rails that end in the air, bent up like the horns of something. */
const tornTrack = (): Canvas =>
  new Canvas(34, 20).rect(1, 6, 6, 3, 'bark1').rect(2, 13, 7, 3, 'bark2').rect(26, 5, 7, 3, 'bark2').rect(28, 14, 5, 3, 'bark1').line(0, 5, 9, 5, 'stone3').line(9, 5, 14, 0, 'stone3').line(0, 15, 8, 15, 'stone3').line(8, 15, 12, 11, 'stone3').line(33, 5, 26, 5, 'stone3').line(26, 5, 21, 1, 'stone3').line(33, 15, 24, 15, 'stone3').line(24, 15, 21, 18, 'stone3').line(0, 6, 9, 6, 'stone1').line(0, 16, 8, 16, 'stone1').line(33, 6, 26, 6, 'stone1').line(33, 16, 24, 16, 'stone1').rect(14, 9, 5, 2, 'bark0').rect(16, 14, 3, 2, 'stone0');

/** A new piece of rail. It is the straightest thing down here. */
const mendedTrack = (): Canvas => {
  const canvas = new Canvas(32, 16);
  for (const x of [1, 7, 13, 19, 25]) canvas.rect(x, 1, 3, 14, 'bark3').rect(x, 1, 1, 14, 'bark4').rect(x + 2, 1, 1, 14, 'bark1');
  for (const y of [4, 11]) canvas.rect(0, y, 32, 1, 'stone4').rect(0, y + 1, 32, 1, 'stone2');
  return canvas.rect(14, 3, 4, 3, 'fire3').rect(14, 10, 4, 3, 'fire3').rect(15, 3, 1, 1, 'fire4').rect(15, 10, 1, 1, 'fire4');
};

/** A wall that is much older than the mine, with writing on it that somebody has washed. */
const oldWriting = (): Canvas => {
  const canvas = new Canvas(16, 26).paint((x, y) => {
    const isJoint = y % 13 === 12 || (x === 7 && y < 13);
    return isJoint ? 'bark2' : noise(x >> 1, y >> 1, 970) > 0.9 ? 'bark3' : y % 13 === 0 ? 'stone4' : 'bark4';
  });
  const signs = ['#.#..##.', '.#..#...', '#.#..##.', '........', '.##.#..#', '#..#.##.', '.##.#..#'];
  return canvas.letters(signs, { '#': 'bark0' }, 0, 2).letters(signs, { '#': 'fire1' }, 8, 15).letters(signs, { '#': 'bark0' }, 0, 15).ellipse(12, 6, 3, 3, 'fire3').ellipse(12, 6, 1.6, 1.6, 'fire4');
};

/** Water that comes out of the rock, clean and cold, and lit from below by nothing that anybody has found. */
const mineSpring = (): Canvas => {
  const canvas = new Canvas(34, 26).paint((x, y) => {
    const far = Math.hypot((x - 16.5) / 16, (y - 17) / 8) + (noise(x >> 2, y >> 2, 980) - 0.5) * 0.18;
    if (far > 1) return null;
    if (far > 0.8) return (x + y) % 6 === 0 ? 'stone2' : 'stone0';
    return far > 0.6 ? 'sky1' : far > 0.3 ? 'sky2' : 'sky3';
  });
  canvas.rect(15, 1, 4, 13, 'sky2').rect(16, 1, 1, 14, 'stone4').rect(13, 0, 8, 3, 'stone1').set(12, 15, 'stone4').set(21, 16, 'stone4').set(17, 18, 'stone4');
  return canvas.outline('ink');
};

const tagHeap = (): Canvas => {
  const canvas = new Canvas(18, 14);
  for (let index = 0; index < 22; index += 1) {
    const x = 2 + Math.floor(noise(index, 0, 990) * 12);
    const y = 11 - Math.floor(noise(index, 1, 990) * (8 - Math.abs(x - 8)));
    canvas.rect(x, y, 3, 2, index % 4 === 0 ? 'stone3' : 'fire3').set(x, y, 'fire4').set(x + 2, y + 1, 'bark1');
  }
  return canvas.outline('ink');
};

const kettle = (): Canvas => {
  const canvas = new Canvas(18, 24).rect(5, 17, 8, 6, 'bark1').rect(6, 18, 6, 4, 'fire3').rect(8, 19, 2, 3, 'fire4').ellipse(9, 12, 6, 5, 'stone1').ellipse(8, 11, 4, 3, 'stone2').line(14, 11, 17, 8, 'stone1').line(4, 8, 9, 4, 'bark1').line(9, 4, 13, 8, 'bark1').rect(8, 6, 2, 2, 'stone3');
  return canvas.outline('ink').set(16, 4, 'stone3').set(15, 2, 'stone4').set(17, 1, 'stone3');
};

/** What the engine looks like from far enough away: the same, but smaller. */
const smaller = (big: Canvas, share: number): Canvas =>
  new Canvas(Math.round(big.width * share), Math.round(big.height * share)).paint((x, y): Colour | null => {
    const [left, top] = [Math.floor(x / share), Math.floor(y / share)];
    // Of the pixels that fall together, the brightest line wins over the ground behind it.
    const near = [big.get(left, top), big.get(left + 1, top), big.get(left, top + 1), big.get(left + 1, top + 1)];
    return near.filter((colour) => colour !== null && colour !== 'ink').length > 1 ? (near.find((colour) => colour !== null && colour !== 'ink') as Colour) : (near[0] as Colour | null);
  });

/** A hut for the person who works the winding wheel. */
const smoke = (canvas: Canvas): Canvas => {
  for (const [x, y] of [[60, 4], [64, 2], [68, 5], [72, 1]] as const) canvas.rect(x, y, 3, 2, 'stone1');
  return canvas;
};

/** Everything that stands in the mines of Dunmarrow. */
export function buildMineProps(): Record<string, Canvas> {
  return {
    'ore-cart': oreCart(false),
    'ore-cart-tipped': oreCart(true),
    'pit-prop': pitProp(),
    'pit-lamp': pitLamp(),
    'wall-lamp': wallLamp(),
    'copper-rock': oreRock(true),
    'shale-rock': oreRock(false),
    crystals: crystals(),
    ...Object.fromEntries(GALLERY_NUMBERS.map((number) => [`gallery-${number}`, galleryBoard(number)])),
    'gallery-board-gone': goneBoard(),
    'boarded-up': boarded(),
    'torn-track': tornTrack(),
    'mended-track': mendedTrack(),
    'old-writing': oldWriting(),
    'mine-spring': mineSpring(),
    'tag-heap': tagHeap(),
    kettle: kettle(),
    'ironmaw-working': smoke(smaller(ironmaw(4), 0.62)),
    'ironmaw-at-rest': smaller(ironmaw(0), 0.62),
    'pick-in-rock': new Canvas(20, 26).draw(oreRock(false), 0, 6).line(9, 14, 16, 1, 'bark3').line(10, 14, 17, 1, 'bark1').line(10, 0, 19, 5, 'stone3').line(10, 1, 19, 6, 'stone1'),
    'rope-lift': new Canvas(18, 34).rect(4, 0, 1, 24, 'bark3').rect(13, 0, 1, 24, 'bark3').box(2, 20, 14, 12, 'bark2', 'bark0').rect(3, 21, 12, 2, 'ink').rect(3, 26, 12, 1, 'bark0').rect(2, 23, 14, 1, 'stone2').outline('ink'),
    'tool-rack': new Canvas(32, 26).rect(0, 4, 32, 3, 'bark2').rect(0, 4, 32, 1, 'bark3').line(5, 6, 5, 23, 'bark3').line(2, 8, 9, 6, 'stone2').line(13, 6, 13, 23, 'bark3').rect(10, 18, 7, 6, 'stone1').line(21, 6, 21, 23, 'bark3').line(18, 6, 25, 9, 'stone2').rect(27, 8, 3, 14, 'bark1').rect(26, 7, 5, 4, 'stone2').outline('ink'),
    'warm-stone': new Canvas(20, 20).draw(oreRock(false), 0, 0).rect(7, 9, 4, 4, 'fire2').rect(8, 10, 2, 2, 'fire4'),
    sleepers: sculpt(30, 18, [{ ramp: ['ink', 'bark0', 'bark1', 'bark2', 'bark3'], balls: [...limb([5, 13, 0, 3.4], [25, 13, 0, 3.4]), ...limb([8, 7, 1, 3.4], [22, 7, 1, 3.4])], rough: 0.2 }]).outline('ink'),
  };
}
