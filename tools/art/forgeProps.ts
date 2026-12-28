import { BOWL_SIZES } from '../../src/content/props';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, sculpt } from './sculpt';

const IRON: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const PALE: Ramp = ['stone0', 'stone1', 'stone2', 'stone3', 'stone4'];
const LEATHER: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];

/** One coal that has never gone out. */
const coal = (canvas: Canvas, x: number, y: number): Canvas =>
  canvas.ellipse(x, y, 2.4, 2, 'fire1').ellipse(x, y, 1.6, 1.3, 'fire3').set(Math.floor(x), Math.floor(y) - 1, 'fire4');

/** A door of iron. When it is cold it sits in its frame as if it had grown there. */
const ironDoor = (): Canvas => {
  const canvas = new Canvas(16, 32).rect(0, 0, 16, 32, 'stone0').rect(0, 0, 16, 1, 'ink').rect(0, 1, 1, 30, 'stone2').rect(15, 1, 1, 30, 'ink').rect(0, 30, 16, 2, 'ink');
  for (const y of [4, 14, 24]) canvas.rect(1, y, 14, 3, 'stone1').rect(1, y, 14, 1, 'stone2').set(3, y + 1, 'stone4').set(8, y + 1, 'stone4').set(13, y + 1, 'stone4');
  // Frost, although it is not cold down here
  return canvas.paint((x, y, colour) => (noise(x, y, 3600) > 0.93 && y > 1 && y < 30 ? 'sky3' : colour)).ellipse(11, 20, 1.6, 1.6, 'ink').rect(7, 2, 1, 27, 'ink');
};

/** The same door, warm. It has grown a little, and remembered that it has hinges. */
const ironDoorOpen = (): Canvas =>
  new Canvas(16, 32).rect(0, 0, 3, 32, 'fire1').rect(0, 0, 1, 32, 'fire3').rect(3, 0, 1, 32, 'ink').rect(14, 0, 2, 32, 'stone0').rect(13, 0, 1, 32, 'ink').rect(0, 0, 16, 2, 'stone1').rect(3, 2, 11, 1, 'ink').set(1, 6, 'fire4').set(1, 16, 'fire4').set(1, 26, 'fire4');

/** A bowl beside a door, with a hollow for every coal that it takes to warm it. */
const coalBowl = (hollows: number, isWarm: boolean): Canvas => {
  const canvas = new Canvas(24, 28).rect(9, 14, 6, 10, 'stone0').rect(9, 14, 2, 10, 'stone1').rect(6, 24, 12, 3, 'stone1').rect(6, 24, 12, 1, 'stone2');
  canvas.polygon([[1, 7], [23, 7], [18, 16], [6, 16]], 'stone1').line(2, 8, 7, 15, 'stone2').ellipse(12, 7, 11, 4.4, 'stone2').ellipse(12, 7, 9.6, 3.4, 'stone0');
  for (let at = 0; at < hollows; at += 1) {
    const rows = hollows > 4 ? 2 : 1;
    const inRow = Math.ceil(hollows / rows);
    const row = Math.floor(at / inRow);
    const count = row === 0 ? inRow : hollows - inRow;
    const x = 12 + ((at % inRow) - (count - 1) / 2) * (inRow > 3 ? 4.2 : 5);
    const y = rows === 1 ? 7 : 5.6 + row * 3;
    if (isWarm) coal(canvas, x, y);
    else canvas.ellipse(x, y, 1.5, 1.1, 'ink');
  }
  return canvas.outline('ink');
};

/** The hearth that every other fire in the kingdom was lit from. There are twenty hollows in it. */
const greatHearth = (isLit: boolean): Canvas => {
  const canvas = new Canvas(80, 62).paint((x, y): Colour | null => {
    const across = Math.abs(x + 0.5 - 40);
    const isHood = y < 26 && across < 20 + y * 0.72;
    const isStone = y >= 26 && across < 39;
    if (!isHood && !isStone) return null;
    // The mouth of it
    if (y > 24 && y < 52 && across < 29 && (y > 32 || Math.hypot(across / 29, (y - 33) / 9) < 1)) {
      if (!isLit) return noise(x >> 1, y >> 1, 3610) > 0.9 ? 'dusk' : 'ink';
      const flame = 50 - (12 + Math.sin(x * 0.44) * 3 + Math.sin(x * 0.19 + 1) * 5 + noise(x >> 1, 0, 3611) * 5) * (1.24 - across / 40);
      if (y < flame) return dither(x, y) > 0.7 ? 'fire1' : 'fire0';
      return y < flame + 3 ? 'fire2' : y < flame + 8 ? 'fire3' : 'fire4';
    }
    const [bx, by] = [Math.floor((x + (Math.floor(y / 7) % 2) * 6) / 12), Math.floor(y / 7)];
    if (y % 7 === 6 || (x + (by % 2) * 6) % 12 === 0) return 'ink';
    if (y % 7 === 0) return isLit && y > 24 ? 'bark3' : 'stone2';
    return noise(bx, by, 3612) > 0.6 ? 'stone1' : 'stone0';
  });
  canvas.rect(0, 51, 80, 4, 'stone2').rect(0, 51, 80, 1, 'stone4').rect(0, 54, 80, 1, 'ink');
  for (let at = 0; at < 20; at += 1) {
    const [x, y] = [15 + (at % 10) * 5.6, 45 + Math.floor(at / 10) * 4];
    if (isLit) coal(canvas, x, y);
    else canvas.ellipse(x, y, 1.6, 1.2, 'dusk');
  }
  // UNA, over the fire, no larger than a hand. Nobody has ever looked for it.
  canvas.rect(35, 20, 1, 3, 'ink').rect(37, 20, 1, 3, 'ink').rect(35, 23, 3, 1, 'ink').rect(40, 20, 1, 4, 'ink').rect(42, 20, 1, 4, 'ink').set(41, 21, 'ink').rect(44, 20, 1, 4, 'ink').rect(46, 20, 1, 4, 'ink').set(45, 20, 'ink').set(45, 22, 'ink');
  return canvas.outline('ink');
};

/** An anvil as large as a table for six. It is worn down in the middle, like a step. */
const firstAnvil = (isBright: boolean): Canvas => {
  const ramp: Ramp = isBright ? ['stone0', 'stone1', 'stone2', 'stone3', 'stone4'] : IRON;
  const canvas = new Canvas(48, 38).draw(sculpt(48, 38, [{ ramp, balls: [...limb([11, 13, 0, 5], [36, 13, 0, 6]), ...limb([11, 13, 0, 4.4], [2, 10, 0, 1.6]), ...limb([24, 16, 0, 6], [24, 27, 0, 6.4])], rough: 0.1 }]).outline('ink'), 0, 0);
  canvas.rect(12, 7, 26, 2, isBright ? 'stone4' : 'stone2').rect(20, 8, 9, 1, isBright ? 'stone3' : 'stone1').box(7, 29, 34, 8, 'bark2', 'ink').rect(8, 30, 32, 1, 'bark3');
  return isBright ? canvas.rect(27, 6, 7, 2, 'fire3').rect(29, 6, 3, 1, 'stone4') : canvas;
};

/** As large as a cow, and breathing about as often. */
const greatBellows = (): Canvas => {
  const canvas = sculpt(40, 34, [{ ramp: LEATHER, balls: limb([14, 20, 0, 9], [28, 18, 0, 11]), rough: 0.12 }, { ramp: IRON, balls: limb([7, 22, 2, 4], [1, 24, 2, 2.4]) }]).outline('ink');
  for (const x of [15, 20, 25, 30]) canvas.line(x, 8, x, 28, 'bark0');
  return canvas.polygon([[12, 9], [36, 3], [39, 6], [13, 13]], 'bark3').line(12, 9, 36, 3, 'bark4').polygon([[12, 30], [38, 28], [38, 32], [12, 33]], 'bark1').outline('ink');
};

/** Hammers, from the smallest to the largest. One hook is empty, and has been for a very long time. */
const hammerWall = (): Canvas => {
  const canvas = new Canvas(32, 22).rect(0, 2, 32, 2, 'bark2').rect(0, 2, 32, 1, 'bark4');
  for (const [index, x] of [2, 8, 15, 27].entries()) {
    const long = 9 + index * 2;
    canvas.rect(x + 1, 4, 1, long, 'bark3').rect(x + 2, 4, 1, long, 'bark1').box(x - 1, 3 + long, 5 + (index >> 1), 4, 'stone1', 'ink').rect(x, 4 + long, 3, 1, 'stone3');
  }
  return canvas.rect(22, 4, 1, 3, 'stone3').rect(20, 9, 1, 8, 'dusk').rect(25, 9, 1, 8, 'dusk');
};

/** Water that has not hissed for nine hundred years. */
const quenchTrough = (): Canvas => {
  const canvas = new Canvas(34, 22).box(1, 5, 32, 16, 'stone1', 'ink').rect(2, 6, 30, 1, 'stone3').rect(4, 8, 26, 7, 'ink').rect(5, 9, 24, 5, 'sky0').rect(7, 10, 8, 1, 'sky1').rect(18, 12, 6, 1, 'sky1').rect(2, 17, 30, 1, 'stone0');
  return canvas.line(26, 2, 22, 12, 'stone3').line(28, 2, 24, 12, 'stone1').outline('ink');
};

/** Coals on their way somewhere, in a row, the largest in front. */
const coalTrail = (): Canvas => {
  const canvas = new Canvas(16, 16);
  coal(canvas, 3, 9);
  coal(canvas, 8, 7);
  return coal(canvas, 13, 9);
};

/** The coals in a heap, close together. They do not like draughts. */
const coalHeap = (): Canvas => {
  const canvas = new Canvas(20, 18).ellipse(10, 13, 9, 3.4, 'dusk');
  for (const [x, y] of [[6, 13], [10, 14], [14, 13], [8, 10], [12, 10], [10, 7]] as const) coal(canvas, x, y);
  return canvas;
};

/** Swords, all the same, all in a row, and every one of them has a mark on it. */
const swordRack = (): Canvas => {
  const canvas = new Canvas(34, 34).rect(1, 27, 32, 5, 'bark2').rect(1, 27, 32, 1, 'bark4').rect(1, 12, 32, 2, 'bark1');
  for (let at = 0; at < 6; at += 1) canvas.rect(4 + at * 5, 3 + (at % 3), 1, 25, 'stone4').rect(5 + at * 5, 3 + (at % 3), 1, 25, 'stone1').rect(3 + at * 5, 22, 4, 1, 'bark3').set(4 + at * 5, 18, 'fire1');
  return canvas.outline('ink');
};

/** The lantern beside the collector's door. It came with the house. */
const doorLamp = (isLit: boolean): Canvas => {
  const canvas = new Canvas(14, 22).rect(3, 5, 8, 12, 'ink').rect(4, 6, 6, 10, isLit ? 'fire3' : 'stone0').rect(2, 4, 10, 2, 'bark1').rect(2, 4, 10, 1, 'bark3').rect(2, 17, 10, 3, 'bark1').rect(2, 17, 10, 1, 'bark3').rect(5, 1, 4, 3, 'stone1').rect(6, 0, 2, 1, 'stone2');
  if (isLit) coal(canvas.ellipse(7, 12, 2.6, 3.4, 'fire4'), 7, 14);
  return canvas.rect(3, 6, 1, 11, 'bark2').rect(10, 6, 1, 11, 'bark2').outline('ink');
};

/** The First Smith in stone, as people imagined it. */
const statue = (hasBeard: boolean): Canvas => {
  const canvas = sculpt(28, 52, [
    { ramp: PALE, balls: limb([14, 34, 0, 6.4], [14, 24, 0, 5.6], [14, 18, 0, 4]), rough: 0.1 },
    { ramp: PALE, balls: [{ x: 14, y: 11, z: 3, r: 4.4 }], rough: 0.08 },
    { ramp: PALE, balls: limb([10, 20, 4, 2.4], [9, 27, 6, 2.2], [14, 30, 7, 2]), rough: 0.08 },
    { ramp: PALE, balls: limb([18, 20, 4, 2.4], [20, 27, 6, 2.2], [15, 30, 7, 2]), rough: 0.08 },
    { ramp: ['stone1', 'stone3', 'stone4'], balls: limb([14, 28, 10, 1.4], [14, 40, 10, 1]) },
    { ramp: PALE, balls: limb([11, 29, 9, 1], [18, 29, 9, 1]) },
    ...(hasBeard ? [{ ramp: PALE, balls: limb([14, 14, 8, 3.6], [14, 19, 8, 2.8], [14, 24, 8, 1.2]), rough: 0.5 }] : [{ ramp: PALE, balls: [{ x: 14, y: 5, z: 3, r: 2.6 }] }]),
  ]);
  canvas.box(5, 40, 18, 11, 'stone2', 'stone0').rect(5, 40, 18, 2, 'stone4').rect(8, 45, 12, 1, 'stone1');
  return (hasBeard ? canvas.rect(9, 47, 10, 1, 'stone1') : canvas.rect(10, 46, 8, 3, 'fire4').rect(11, 47, 1, 1, 'ink').rect(13, 47, 1, 1, 'ink').rect(16, 47, 1, 1, 'ink')).outline('ink');
};

/** A bird, in red chalk. Whoever drew it began with the front, and ran out of red at the feet. */
const birdDrawing = (): Canvas => {
  const canvas = new Canvas(20, 18).rect(1, 1, 18, 16, 'stone4').rect(1, 1, 18, 1, 'stone3').rect(1, 16, 18, 1, 'stone2');
  canvas.ellipse(10, 9, 5, 4.4, 'bark2').ellipse(8, 10, 3.4, 3.4, 'fire2').line(14, 8, 17, 6, 'bark1').line(5, 7, 3, 8, 'fire3').rect(8, 6, 1, 1, 'ink').line(9, 13, 9, 15, 'bark0').line(11, 13, 11, 15, 'bark0');
  return canvas.set(1, 1, 'fire4').set(18, 1, 'fire4');
};

/** All the coats that did not fit on the hooks upstairs. */
const coatHeap = (): Canvas => {
  const canvas = sculpt(38, 26, [
    { ramp: ['ink', 'fire0', 'fire1', 'fire2'], balls: limb([8, 18, 0, 7], [20, 19, 0, 6]), rough: 0.14 },
    { ramp: ['ink', 'leaf0', 'leaf1', 'leaf2'], balls: limb([18, 14, 4, 7], [30, 18, 4, 6]), rough: 0.14 },
    { ramp: ['ink', 'sky0', 'sky1', 'sky2'], balls: limb([12, 9, 8, 5], [24, 8, 8, 4.4]), rough: 0.14 },
  ]).outline('ink');
  for (const [x, y] of [[9, 14], [26, 15], [17, 6]] as const) canvas.box(x, y, 6, 5, 'stone4', 'bark1');
  return canvas;
};

/** A coat, on its feet, with its back to the stairs. */
const emptyCoat = (): Canvas => {
  const canvas = new Canvas(24, 40).paint((x, y): Colour | null => {
    const down = (y - 12) / 26;
    if (down < 0 || down > 1) return null;
    const across = (x + 0.5 - 12) / (5 + down * 5 + Math.min(1, down * 4) * 1.6);
    if (Math.abs(across) > 1) return null;
    if (Math.abs(across) < 0.14) return 'ink';
    return Math.sin(across * 8 + down * 2) > 0.3 ? 'plum1' : across > 0.4 ? 'dusk' : 'plum0';
  });
  return canvas.ellipse(12, 8, 4.6, 5.6, 'plum0').ellipse(12, 8, 3.6, 4.6, 'ink').outline('ink');
};

const LAYERS = [false, true] as const;

/** What stands about in the First Forge, and what belongs to it elsewhere. */
export function buildForgeProps(): Record<string, Canvas> {
  return {
    'iron-door': ironDoor(),
    'iron-door-open': ironDoorOpen(),
    ...Object.fromEntries(
      BOWL_SIZES.flatMap((size) => LAYERS.map((isWarm) => [`coal-bowl-${size}${isWarm ? '-warm' : ''}`, coalBowl(size, isWarm)])),
    ),
    'great-hearth': greatHearth(false),
    'great-hearth-lit': greatHearth(true),
    'first-anvil': firstAnvil(false),
    'first-anvil-bright': firstAnvil(true),
    'great-bellows': greatBellows(),
    'hammer-wall': hammerWall(),
    'quench-trough': quenchTrough(),
    'coal-trail': coalTrail(),
    'coal-heap': coalHeap(),
    'sword-rack': swordRack(),
    'door-lamp': doorLamp(true),
    'door-lamp-out': doorLamp(false),
    statue: statue(true),
    'statue-una': statue(false),
    'bird-drawing': birdDrawing(),
    'coat-heap': coatHeap(),
    'empty-coat': emptyCoat(),
  };
}
