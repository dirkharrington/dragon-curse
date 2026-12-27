import { cindermaw } from './bosses';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, sculpt } from './sculpt';

const PALE: Ramp = ['stone1', 'stone2', 'stone3', 'stone4'];
const LIVING: Ramp = ['stone0', 'stone1', 'stone2', 'stone3', 'stone4'];

const pillar = (): Canvas =>
  new Canvas(18, 56)
    .paint((x, y) => {
      const across = (x + 0.5 - 9) / 6;
      if (Math.abs(across) >= 1 || y < 7 || y > 48) return null;
      const flute = Math.sin(across * 9) > 0.3;
      return across < -0.55 ? 'stone4' : across < 0.25 ? (flute ? 'stone4' : 'stone3') : across < 0.7 ? (flute ? 'stone3' : 'stone2') : 'stone1';
    })
    .box(1, 1, 16, 5, 'stone3', 'stone1')
    .rect(2, 1, 14, 1, 'stone4')
    .rect(2, 6, 14, 2, 'fire4')
    .rect(2, 7, 14, 1, 'fire3')
    .box(1, 49, 16, 6, 'stone3', 'stone1')
    .rect(2, 49, 14, 1, 'stone4')
    .rect(2, 47, 14, 2, 'stone2')
    .outline('ink');

/** The same pillar underground, where nobody has polished it for a long time. */
const cryptPillar = (): Canvas => {
  const darker: Partial<Record<Colour, Colour>> = {
    ...{ stone4: 'stone2', stone3: 'stone1', stone2: 'stone0', stone1: 'dusk' },
    ...{ fire4: 'sky0', fire3: 'dusk' },
  };
  return pillar().paint((_x, _y, current) => (current === null ? null : (darker[current] ?? current)));
};

/** What is left of a pillar after a dragon. */
const brokenPillar = (): Canvas =>
  pillar()
    .cut(0, 30, 18, 26)
    .paint((x, y, current) => (y < 6 - Math.abs(x - 6) * 0.6 + noise(x, 0, 210) * 5 ? null : current))
    .outline('ink');

const throne = (): Canvas => {
  const canvas = new Canvas(36, 54);
  canvas.box(5, 8, 26, 34, 'bark2', 'bark0').rect(6, 9, 24, 1, 'bark4');
  canvas.polygon([[5, 10], [18, 1], [31, 10]], 'bark3').ellipse(18, 7, 2.4, 2.4, 'fire2').set(17, 6, 'fire4');
  canvas.box(9, 13, 18, 24, 'fire1', 'fire4');
  for (let y = 16; y < 34; y += 5) for (let x = 12; x < 26; x += 5) canvas.set(x + (y % 2), y, 'fire3');
  canvas.box(7, 34, 22, 8, 'fire2', 'fire4').rect(8, 35, 20, 1, 'fire3');
  canvas.box(2, 27, 6, 18, 'bark3', 'bark0').box(28, 27, 6, 18, 'bark3', 'bark0').rect(3, 28, 4, 1, 'fire4').rect(29, 28, 4, 1, 'fire4');
  canvas.box(4, 42, 28, 10, 'bark2', 'bark0').rect(5, 43, 26, 1, 'bark4').rect(14, 46, 8, 3, 'fire4');
  for (const x of [5, 30]) canvas.ellipse(x, 8, 2, 2, 'fire4');
  return canvas.outline('ink');
};

/** Colours in lead: a knight holding up a sword of light. */
const stainedGlass = (): Canvas => {
  const canvas = new Canvas(16, 30);
  canvas.paint((x, y) => {
    const arch = y > 8 ? Math.abs(x - 7.5) < 7 : Math.hypot(x - 7.5, y - 8) < 7;
    if (!arch || y > 27) return null;
    const rim = y > 8 ? Math.abs(x - 7.5) > 5.6 || y > 26 : Math.hypot(x - 7.5, y - 8) > 5.6;
    if (rim) return 'stone0';
    if (x === 5 || x === 10 || y % 6 === 5) return 'ink';
    const pane = noise(x < 5 ? 0 : x < 10 ? 1 : 2, Math.floor((y + 1) / 6), 220);
    return pane > 0.72 ? 'fire4' : pane > 0.5 ? 'sky2' : pane > 0.26 ? 'plum2' : 'sky1';
  });
  return canvas.rect(7, 4, 2, 12, 'stone4').rect(5, 14, 6, 1, 'fire4').rect(6, 16, 4, 6, 'fire2').rect(6, 11, 4, 3, 'skin2');
};

const banner = (): Canvas =>
  new Canvas(14, 30)
    .rect(0, 1, 14, 2, 'bark3')
    .rect(2, 3, 10, 19, 'sky1')
    .rect(2, 3, 1, 19, 'sky2')
    .rect(11, 3, 1, 19, 'sky0')
    .polygon([[2, 22], [12, 22], [7, 28]], 'sky1')
    .rect(2, 3, 10, 1, 'fire4')
    .rect(5, 8, 4, 1, 'fire4')
    .set(4, 7, 'fire4')
    .set(7, 6, 'fire4')
    .set(9, 7, 'fire4')
    .rect(5, 12, 4, 2, 'stone4')
    .rect(6, 14, 2, 6, 'bark4')
    .outline('ink');

const flame = (canvas: Canvas, cx: number, foot: number, light: Colour = 'fire4', dark: Colour = 'fire2'): Canvas =>
  canvas
    .ellipse(cx, foot - 2, 1.6, 2, dark)
    .set(cx, foot - 5, dark)
    .rect(cx, foot - 4, 1, 3, light)
    .set(cx - 1, foot - 2, light);

/** An iron bracket on the wall. The flame is blue where the dead keep watch. */
const torch = (light: Colour, dark: Colour): Canvas => {
  const canvas = new Canvas(16, 24).paint((x, y) =>
    Math.hypot(x - 7.5, y - 7) < 7.5 && dither(x, y) > 0.35 + Math.hypot(x - 7.5, y - 7) / 12 ? dark : null,
  );
  const iron = new Canvas(16, 24).rect(7, 9, 2, 9, 'bark2').rect(7, 9, 1, 9, 'bark3').rect(5, 13, 6, 2, 'stone0').rect(5, 13, 6, 1, 'stone1').outline('ink');
  return flame(canvas.draw(iron, 0, 0).ellipse(8, 6, 2.6, 3.4, dark), 8, 9, light, dark).rect(7, 4, 2, 4, light);
};

const candelabra = (): Canvas => {
  const canvas = new Canvas(18, 34)
    .rect(8, 9, 2, 21, 'fire3')
    .rect(8, 9, 1, 21, 'fire4')
    .rect(3, 11, 12, 2, 'fire3')
    .rect(3, 11, 12, 1, 'fire4')
    .rect(4, 30, 10, 2, 'fire3')
    .rect(6, 28, 6, 2, 'fire3');
  for (const x of [3, 8, 13]) canvas.rect(x, 7, 2, 4, 'stone4');
  canvas.outline('ink');
  for (const x of [3, 8, 13]) flame(canvas, x + 1, 7);
  return canvas;
};

/** The king, as he stood when the fire reached him: one arm out, in front of somebody. */
const kingStone = (): Canvas => {
  const canvas = sculpt(30, 42, [
    { ramp: LIVING, balls: limb([15, 37, 0, 7], [15, 27, 0, 6.4], [15, 20, 0, 5]), rough: 0.14 },
    // The cloak, blown back
    { ramp: LIVING, balls: limb([20, 20, -4, 4], [24, 28, -4, 4.4], [26, 37, -4, 3.4]), rough: 0.2, glow: -0.1 },
    { ramp: LIVING, balls: [{ x: 14, y: 12, z: 4, r: 4.8 }], rough: 0.1 },
    { ramp: LIVING, balls: limb([13, 16, 7, 2.8], [13, 20, 7, 1.8]), rough: 0.2, glow: 0.08 },
    { ramp: LIVING, balls: limb([10, 20, 5, 2.6], [5, 21, 7, 2.2], [2, 18, 8, 1.7]), rough: 0.1 },
    { ramp: LIVING, balls: limb([20, 21, 4, 2.6], [21, 27, 6, 2.2]), rough: 0.1 },
  ]).outline('ink');
  canvas.rect(10, 6, 9, 2, 'stone3').set(10, 5, 'stone4').set(12, 4, 'stone4').set(14, 5, 'stone4').set(16, 4, 'stone4').set(18, 5, 'stone4');
  canvas.rect(11, 11, 2, 1, 'ink').rect(15, 11, 2, 1, 'ink');
  // Warmth moves under the surface. It is slow, but it is there.
  for (const [x, y] of [[14, 24], [15, 25], [15, 26], [14, 27], [13, 28], [16, 27], [17, 28]] as const) canvas.set(x, y, 'fire1');
  return canvas.set(15, 25, 'fire2').set(15, 26, 'fire3');
};

const rubble = (): Canvas =>
  sculpt(34, 20, [
    { ramp: PALE, balls: [{ x: 9, y: 13, z: 0, r: 5.4 }, { x: 18, y: 11, z: 1, r: 6.4 }, { x: 27, y: 14, z: 0, r: 4.6 }], rough: 0.3 },
    { ramp: LIVING, balls: [{ x: 13, y: 16, z: 5, r: 3.2 }, { x: 23, y: 16, z: 5, r: 3 }, { x: 5, y: 17, z: 4, r: 2.2 }], rough: 0.3, glow: -0.1 },
  ])
    .line(6, 6, 20, 12, 'bark0')
    .line(6, 7, 20, 13, 'dusk')
    .outline('ink')
    .set(12, 10, 'fire2')
    .set(13, 10, 'fire3')
    .set(24, 12, 'fire1');

const fallenBeam = (): Canvas => {
  const canvas = new Canvas(52, 26);
  canvas.polygon([[2, 18], [46, 4], [50, 9], [5, 24]], 'bark0').polygon([[2, 18], [46, 4], [47, 6], [3, 20]], 'bark1');
  for (const [x, y] of [[14, 17], [25, 13], [36, 10]] as const) canvas.line(x, y, x + 3, y + 4, 'ink');
  canvas.outline('ink');
  for (const [x, y] of [[8, 19], [21, 14], [33, 11], [44, 7]] as const) canvas.set(x, y, 'fire2').set(x + 1, y, 'fire3').set(x + 1, y - 1, 'fire2');
  return canvas;
};

/** Where the fire went across the floor. */
const scorch = (): Canvas =>
  new Canvas(64, 44).paint((x, y) => {
    const far = Math.hypot((x - 32) / 31, (y - 22) / 21) + (noise(x >> 1, y >> 1, 230) - 0.5) * 0.3;
    if (far > 1) return null;
    if (far > 0.72) return dither(x, y) > (far - 0.72) * 3.4 ? 'dusk' : null;
    const ember = noise(x, y, 231);
    return ember > 0.988 ? 'fire2' : ember > 0.8 ? 'dusk' : 'ink';
  });

/** Daylight where there should be a roof. */
const skylight = (): Canvas =>
  new Canvas(80, 64).paint((x, y) => {
    const far = Math.hypot((x - 40) / 40, (y - 32) / 32);
    return far < 1 && dither(x, y) > 0.62 + far * 0.36 ? 'fire4' : null;
  });

/** A long table with a feast on it. */
const feastTable = (): Canvas => {
  const canvas = new Canvas(50, 30);
  canvas.box(1, 8, 48, 14, 'stone4', 'stone2').rect(1, 20, 48, 6, 'stone3').rect(1, 25, 48, 2, 'stone1');
  for (let x = 4; x < 48; x += 7) canvas.rect(x, 20, 1, 6, 'stone2');
  for (const x of [5, 42]) canvas.rect(x, 26, 3, 3, 'bark1');
  canvas.ellipse(12, 13, 6, 3.4, 'stone2').ellipse(12, 11, 4.4, 3.4, 'bark3').ellipse(11, 10, 2, 1.4, 'bark4').rect(16, 8, 3, 2, 'bark4');
  canvas.ellipse(26, 14, 4, 2.4, 'fire4').ellipse(26, 13, 3, 1.6, 'bark4').rect(33, 8, 3, 6, 'fire4').rect(32, 8, 5, 2, 'fire4').rect(33, 9, 3, 1, 'fire1');
  canvas.ellipse(42, 13, 4.4, 2.6, 'bark2');
  for (const [x, y, colour] of [[40, 11, 'fire2'], [43, 10, 'leaf3'], [45, 12, 'fire2'], [42, 12, 'plum2']] as const) canvas.ellipse(x, y, 1.4, 1.4, colour);
  return canvas.outline('ink');
};

const lectern = (): Canvas =>
  new Canvas(18, 26)
    .rect(7, 12, 4, 10, 'bark2')
    .rect(7, 12, 1, 10, 'bark3')
    .rect(4, 21, 10, 3, 'bark1')
    .polygon([[1, 7], [17, 7], [16, 14], [2, 14]], 'bark2')
    .polygon([[2, 5], [8, 4], [8, 11], [3, 12]], 'stone4')
    .polygon([[9, 4], [15, 5], [14, 12], [9, 11]], 'stone4')
    .rect(4, 7, 3, 1, 'stone2')
    .rect(4, 9, 3, 1, 'stone2')
    .rect(11, 7, 3, 1, 'stone2')
    .rect(11, 9, 2, 1, 'stone2')
    .outline('ink');

const bookPile = (): Canvas => {
  const canvas = new Canvas(18, 20);
  const books: readonly (readonly [number, number, number, Colour, Colour])[] = [
    [2, 14, 14, 'fire0', 'fire1'], [3, 10, 12, 'sky0', 'sky1'], [2, 6, 13, 'leaf0', 'leaf1'], [4, 2, 10, 'plum0', 'plum1'],
  ];
  for (const [x, y, wide, dark, light] of books) {
    canvas.rect(x, y, wide, 4, dark).rect(x, y, wide, 1, light).rect(x + wide - 3, y + 1, 3, 2, 'stone4').rect(x + 3, y, 1, 4, 'fire4');
  }
  return canvas.outline('ink');
};

/** Armour that stands to attention without anybody in it. */
const armourStand = (): Canvas => {
  const steel: Ramp = ['stone0', 'stone1', 'stone2', 'stone3', 'stone4'];
  return sculpt(20, 34, [
    { ramp: steel, balls: limb([10, 15, 0, 5.4], [10, 22, 0, 4.6]), rough: 0.04 },
    { ramp: steel, balls: [{ x: 4.6, y: 14, z: 3, r: 2.8 }, { x: 15.4, y: 14, z: 3, r: 2.8 }] },
    { ramp: steel, balls: [{ x: 10, y: 7, z: 2, r: 4 }] },
  ])
    .rect(7, 7, 6, 1, 'ink')
    .rect(9, 7, 1, 4, 'ink')
    .rect(9, 27, 2, 4, 'bark2')
    .rect(5, 31, 10, 2, 'bark1')
    .rect(6, 19, 8, 1, 'bark2')
    .outline('ink');
};

const potionShelf = (): Canvas => {
  const canvas = new Canvas(34, 34).box(1, 1, 32, 32, 'bark0', 'bark1').rect(1, 1, 32, 2, 'bark3');
  const liquids: readonly (readonly [Colour, Colour])[] = [['fire1', 'fire2'], ['sky1', 'sky3'], ['leaf1', 'leaf3'], ['plum1', 'plum2'], ['fire3', 'fire4']];
  for (const [shelf, y] of [11, 21, 31].entries()) {
    canvas.rect(2, y, 30, 2, 'bark2');
    for (let index = 0; index < 5; index += 1) {
      const [dark, light] = liquids[(index * 2 + shelf) % 5] as (typeof liquids)[number];
      const x = 4 + index * 6;
      if (noise(index, shelf, 240) > 0.15) canvas.ellipse(x + 1, y - 3, 2, 2, dark).set(x, y - 4, light).rect(x + 1, y - 7, 1, 2, 'stone3').set(x + 1, y - 8, 'bark3');
    }
  }
  return canvas.outline('ink');
};

const cauldron = (): Canvas =>
  sculpt(20, 24, [{ ramp: ['ink', 'dusk', 'stone0', 'stone1', 'stone2'], balls: [{ x: 10, y: 14, z: 0, r: 7.4 }], rough: 0.08 }])
    .ellipse(10, 9, 7, 2.4, 'stone0')
    .ellipse(10, 9, 5.6, 1.6, 'leaf2')
    .rect(7, 8, 3, 1, 'leaf4')
    .rect(4, 20, 2, 2, 'stone0')
    .rect(14, 20, 2, 2, 'stone0')
    .outline('ink')
    .set(8, 5, 'leaf3')
    .set(12, 3, 'leaf4')
    .set(10, 1, 'leaf3');

/** A cabinet full of coals that never cool. */
const emberCase = (): Canvas => {
  const canvas = new Canvas(34, 30).box(1, 3, 32, 25, 'bark2', 'bark0').rect(2, 4, 30, 1, 'bark4').box(3, 7, 28, 13, 'dusk', 'bark1');
  for (const [index, x] of [8, 14, 20, 26].entries()) {
    canvas.rect(x - 2, 16, 5, 2, 'fire0').ellipse(x, 14, 2, 1.8, index < 2 ? 'fire2' : 'stone0');
    if (index < 2) canvas.set(x, 13, 'fire4').set(x - 1, 14, 'fire3');
  }
  return canvas.rect(3, 7, 28, 1, 'sky3').line(5, 9, 9, 18, 'sky2').rect(15, 23, 4, 2, 'fire4').outline('ink');
};

/** A stone knight on a stone bed. */
const sarcophagus = (): Canvas => {
  const canvas = new Canvas(34, 38);
  canvas.box(2, 12, 30, 24, 'stone1', 'stone0').rect(3, 13, 28, 13, 'stone2').rect(3, 13, 28, 1, 'stone3').rect(3, 26, 28, 1, 'ink');
  for (let x = 6; x < 30; x += 6) canvas.box(x, 28, 4, 6, 'stone0', 'dusk').set(x + 1, 29, 'sky2');
  const knight = sculpt(34, 38, [
    { ramp: LIVING, balls: limb([10, 18, 0, 3.6], [22, 18, 0, 3.4], [28, 18, 0, 2.4]), rough: 0.1 },
    { ramp: LIVING, balls: [{ x: 6, y: 17, z: 1, r: 2.8 }] },
    { ramp: ['stone1', 'stone3', 'stone4'], balls: limb([10, 18, 6, 1], [25, 18, 6, 0.8]) },
  ]);
  return canvas.draw(knight, 0, 0).rect(11, 16, 1, 5, 'stone4').outline('ink').cut(0, 8, 34, 30);
};

/** The heart of the steel: a bar that glows although nobody has heated it. */
const dawnSteel = (): Canvas =>
  new Canvas(24, 24)
    .paint((x, y) => {
      const far = Math.hypot((x - 11.5) / 12, (y - 12) / 11);
      return far < 1 && dither(x, y) > 0.45 + far * 0.55 ? 'fire4' : null;
    })
    .polygon([[4, 14], [15, 7], [20, 10], [9, 17]], 'fire3')
    .polygon([[4, 14], [15, 7], [17, 8], [6, 15]], 'stone4')
    .line(9, 17, 20, 10, 'fire2')
    .line(4, 14, 9, 17, 'fire1');

const portcullis = (): Canvas => {
  const canvas = new Canvas(16, 32);
  for (const x of [1, 6, 11]) canvas.rect(x, 0, 3, 28, 'stone0').rect(x, 0, 1, 28, 'stone1').polygon([[x, 28], [x + 3, 28], [x + 1.5, 32]], 'stone0');
  for (const y of [4, 12, 20]) canvas.rect(0, y, 16, 2, 'stone1').rect(0, y + 1, 16, 1, 'ink');
  return canvas;
};

const lever = (isPulled: boolean): Canvas => {
  const canvas = new Canvas(16, 18).box(3, 10, 10, 7, 'stone1', 'stone0').rect(4, 11, 8, 1, 'stone3').rect(7, 11, 2, 4, 'ink');
  const [x, y] = isPulled ? [12, 6] : [4, 3];
  return canvas.line(7, 12, x, y, 'bark3').line(8, 12, x + 1, y, 'bark2').ellipse(x, y, 1.6, 1.6, 'fire2').outline('ink');
};

/** Shelves for people who no longer need much room. */
const niche = (): Canvas =>
  new Canvas(16, 24)
    .box(1, 2, 14, 21, 'ink', 'stone0')
    .rect(1, 12, 14, 2, 'stone0')
    .rect(1, 12, 14, 1, 'stone1')
    .ellipse(5, 9, 2.4, 2.2, 'stone3')
    .set(4, 9, 'ink')
    .set(6, 9, 'ink')
    .rect(8, 10, 6, 1, 'stone3')
    .rect(3, 20, 9, 1, 'stone2')
    .ellipse(11, 18, 2.2, 2, 'stone3')
    .set(10, 18, 'ink')
    .set(12, 18, 'ink');

const cobweb = (): Canvas => {
  const canvas = new Canvas(16, 16);
  for (const [x, y] of [[15, 3], [13, 9], [8, 13], [2, 15]] as const) canvas.line(0, 0, x, y, 'stone1');
  for (const size of [5, 9, 13]) canvas.line(size, 1, Math.round(size * 0.7), Math.round(size * 0.7), 'stone1').line(Math.round(size * 0.7), Math.round(size * 0.7), 1, size, 'stone1');
  return canvas;
};

const stairs = (goesDown: boolean): Canvas =>
  new Canvas(16, 16).paint((x, y) => {
    const step = y >> 2;
    const light = goesDown ? 3 - step : step;
    if (x < 1 || x > 14) return 'stone0';
    if (y % 4 === 3) return 'ink';
    const ramp: readonly Colour[] = goesDown ? ['ink', 'dusk', 'stone0', 'stone1'] : ['stone0', 'stone1', 'stone2', 'stone3'];
    return ramp[y % 4 === 0 ? Math.min(3, light + 1) : light] as Colour;
  });

/** A desk with a letter that somebody has read many times. */
const deskWithLetter = (): Canvas =>
  new Canvas(34, 24)
    .rect(4, 13, 3, 10, 'bark1')
    .rect(27, 13, 3, 10, 'bark1')
    .box(1, 4, 32, 12, 'bark2', 'bark0')
    .rect(2, 5, 30, 1, 'bark4')
    .rect(1, 14, 32, 3, 'bark1')
    .polygon([[7, 7], [15, 6], [16, 12], [8, 13]], 'stone4')
    .rect(9, 8, 5, 1, 'stone1')
    .rect(9, 10, 4, 1, 'stone1')
    .rect(22, 6, 2, 5, 'stone3')
    .rect(21, 10, 4, 2, 'stone0')
    .line(24, 2, 22, 7, 'stone4')
    .rect(27, 6, 3, 6, 'fire4')
    .rect(28, 3, 1, 3, 'fire2')
    .outline('ink');

/** Things that stand in the castle, in the houses of the capital and in the Undercroft. */
export function buildCastleProps(): Record<string, Canvas> {
  return {
    pillar: pillar(),
    'pillar-broken': brokenPillar(),
    'pillar-crypt': cryptPillar(),
    throne: throne(),
    'stained-glass': stainedGlass(),
    banner: banner(),
    torch: torch('fire4', 'fire2'),
    'torch-blue': torch('sky3', 'sky2'),
    candelabra: candelabra(),
    'king-stone': kingStone(),
    rubble: rubble(),
    'fallen-beam': fallenBeam(),
    scorch: scorch(),
    skylight: skylight(),
    'feast-table': feastTable(),
    lectern: lectern(),
    'book-pile': bookPile(),
    'armour-stand': armourStand(),
    'potion-shelf': potionShelf(),
    cauldron: cauldron(),
    'ember-case': emberCase(),
    sarcophagus: sarcophagus(),
    'dawn-steel': dawnSteel(),
    portcullis: portcullis(),
    lever: lever(false),
    'lever-pulled': lever(true),
    niche: niche(),
    cobweb: cobweb(),
    'stairs-down': stairs(true),
    'stairs-up': stairs(false),
    desk: deskWithLetter(),
    'cindermaw-landed': cindermaw(),
    'cindermaw-bowed': cindermaw(true),
  };
}
