import { Canvas, dither, noise } from './canvas';
import { eye } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const INK: Ramp = ['ink', 'ink', 'dusk', 'plum0', 'stone0', 'stone2'];
const FEATHER: Ramp = ['ink', 'ink', 'dusk', 'sky0', 'stone0'];
const PAPER: Ramp = ['stone1', 'stone2', 'stone3', 'stone4', 'stone4'];
const STEEL: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
const SKIN: Ramp = ['skin0', 'skin1', 'skin1', 'skin2'];
const COAT: Ramp = ['ink', 'dusk', 'plum0', 'plum0', 'plum1'];

/** It has it from somebody who has it from somebody. It tells everybody. */
const hearsay = (): Canvas => {
  const canvas = sculpt(74, 70, [
    { ramp: FEATHER, balls: limb([56, 48, -4, 6], [66, 56, -6, 5], [72, 62, -6, 3]), rough: 0.3 },
    { ramp: FEATHER, balls: limb([32, 38, 0, 13], [46, 44, 0, 11]), rough: 0.3 },
    { ramp: FEATHER, balls: limb([36, 34, 10, 7], [50, 42, 10, 6], [62, 50, 8, 3]), rough: 0.4, glow: 0.08 },
    { ramp: FEATHER, balls: [{ x: 25, y: 21, z: 8, r: 10 }], rough: 0.24 },
  ]).outline('ink');
  // A beak that has not been shut since breakfast
  canvas.polygon([[17, 15], [1, 13], [17, 21]], 'stone1').polygon([[17, 25], [4, 32], [20, 30]], 'stone0').line(17, 15, 2, 13, 'stone3').polygon([[17, 21], [8, 21], [17, 26]], 'fire1');
  eye(canvas, 23, 17, 'fire4');
  for (const x of [32, 42]) canvas.rect(x, 53, 2, 12, 'bark2').rect(x - 4, 65, 9, 2, 'bark2').rect(x - 4, 67, 2, 1, 'bark3').rect(x + 3, 67, 2, 1, 'bark3');
  // What it says, and what comes back
  for (const [x, y, w] of [[2, 4, 9], [14, 2, 5], [0, 38, 7], [10, 40, 4], [2, 43, 10]] as const) canvas.rect(x, y, w, 1, 'stone4');
  return canvas;
};

/** From far away it looks like a house with a light in the window. It is nearly one. */
const nearly = (): Canvas => {
  const [width, height] = [66, 72] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const far = Math.hypot((x - 32.5) / 32, (y - 40) / 31);
    return far < 1 && dither(x, y) > 0.3 + far * 0.72 ? 'fire2' : null;
  });
  canvas.polygon([[12, 32], [33, 8], [54, 32]], 'plum0').polygon([[14, 31], [33, 10], [33, 31]], 'plum1').rect(16, 32, 34, 30, 'bark1').rect(16, 32, 10, 30, 'bark2').rect(16, 32, 34, 1, 'ink');
  canvas.rect(42, 8, 5, 13, 'bark1').rect(41, 7, 7, 2, 'bark2');
  // Two windows and a door. One looks for a moment too long.
  for (const x of [20, 37]) canvas.rect(x, 37, 9, 9, 'fire4').rect(x + 1, 38, 7, 7, 'stone4').rect(x + 4, 40, 3, 4, 'ink').rect(x, 46, 9, 1, 'ink');
  canvas.polygon([[24, 62], [24, 54], [28, 50], [38, 50], [42, 54], [42, 62]], 'ink');
  for (const x of [26, 30, 34, 38]) canvas.polygon([[x, 52], [x + 3, 52], [x + 1, 56]], 'stone4').polygon([[x, 62], [x + 3, 62], [x + 1, 58]], 'stone4');
  canvas.outline('ink');
  for (const [x, y] of [[44, 3], [48, 1], [41, 0]] as const) canvas.rect(x, y, 3, 2, 'stone2');
  for (const x of [18, 45]) canvas.rect(x, 63, 3, 5, 'bark1').rect(x - 2, 68, 6, 2, 'bark1');
  return canvas;
};

/** It makes one wait. It is quite small, and there is always another one. */
const comma = (): Canvas => {
  const canvas = sculpt(46, 58, [
    { ramp: INK, balls: [{ x: 23, y: 18, z: 4, r: 14 }], rough: 0.05 },
    { ramp: INK, balls: limb([31, 22, 2, 9], [33, 34, 1, 7], [27, 45, 0, 4.6], [14, 55, 0, 1.4]), rough: 0.05 },
  ]).outline('ink');
  canvas.ellipse(16, 11, 3, 2, 'stone2').rect(14, 10, 3, 1, 'stone4');
  for (const x of [15, 25]) canvas.ellipse(x + 1, 18, 3.6, 4.4, 'stone4').rect(x, 18, 3, 3, 'ink');
  return canvas.line(17, 26, 24, 27, 'stone4').line(24, 27, 28, 25, 'stone4');
};

/** With it, the matter is closed. It weighs four hundred pounds. */
const fullStop = (): Canvas => {
  const canvas = sculpt(72, 70, [{ ramp: INK, balls: [{ x: 36, y: 35, z: 0, r: 31 }], rough: 0.04 }]).outline('ink');
  canvas.ellipse(22, 17, 7, 4, 'stone2').ellipse(21, 16, 5, 2.4, 'stone4');
  // Two lids, half shut, and a mouth like a ruler
  for (const x of [21, 40]) canvas.rect(x, 33, 11, 6, 'stone4').rect(x, 31, 11, 3, 'plum0').rect(x, 33, 11, 1, 'ink').rect(x + 3, 34, 5, 4, 'ink');
  return canvas.rect(24, 49, 26, 2, 'stone4');
};

/** There is something there. Everybody agrees on that much. */
const something = (): Canvas => {
  const [width, height] = [70, 78] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const angle = Math.atan2(y - 40, x - 35);
    const edge = 28 + Math.sin(angle * 3 + 1) * 5 + Math.sin(angle * 7) * 2.4 + (y > 44 ? 5 : 0);
    const far = Math.hypot(x - 35, (y - 40) * 0.86) / edge;
    if (far > 1) return null;
    if (far > 0.93) return 'stone1';
    const drift = Math.sin(x * 0.2 + Math.sin(y * 0.17) * 2) * 0.5 + Math.sin(y * 0.23 + 1) * 0.5;
    if (drift > 0.5) return dither(x, y) > 0.4 ? 'stone4' : 'stone3';
    return drift < -0.4 && dither(x, y) > 0.5 ? 'stone2' : 'stone3';
  });
  // Where a face might be, if somebody could make up their mind
  canvas.ellipse(26, 32, 4, 5, 'stone1').ellipse(45, 30, 4.4, 5.4, 'stone1').ellipse(26, 33, 2.4, 3, 'ink').ellipse(45, 31, 2.4, 3, 'ink').ellipse(36, 48, 6, 3.4, 'stone1').ellipse(36, 49, 4, 2, 'stone0');
  return canvas.box(27, 58, 18, 11, 'bark4', 'bark1').rect(34, 60, 4, 1, 'ink').rect(37, 61, 1, 2, 'ink').rect(35, 63, 2, 1, 'ink').rect(35, 65, 1, 2, 'ink').line(30, 58, 36, 53, 'bark1').line(41, 58, 36, 53, 'bark1');
};

/** Two of them, always, and whatever is between them belongs to nobody any more. */
const parenthesis = (): Canvas => {
  const bow = (side: 1 | -1): Part => ({
    ramp: STEEL,
    balls: limb([48 + side * 16, 8, 2, 2.4], [48 + side * 29, 26, 4, 5.4], [48 + side * 33, 46, 5, 6.6], [48 + side * 29, 66, 4, 5.4], [48 + side * 16, 84, 2, 2.4]),
    rough: 0.08,
  });
  const canvas = sculpt(96, 92, [bow(-1), bow(1)]).outline('ink');
  for (const side of [-1, 1]) {
    for (const y of [26, 46, 66]) canvas.rect(48 + side * (y === 46 ? 33 : 29) - 1, y, 3, 2, 'fire4');
    const x = 48 + side * 33 - side * 5;
    canvas.ellipse(x, 38, 3.4, 4, 'stone4').rect(x - (side === 1 ? 3 : 0), 37, 3, 4, 'ink');
  }
  // An aside. It is trying to get out.
  canvas.paint((x, y, colour) => (colour === null && Math.hypot((x - 48) / 15, (y - 46) / 20) < 1 && dither(x, y) > 0.72 ? 'plum1' : colour));
  for (const [y, w] of [[36, 13], [41, 17], [46, 11], [51, 16], [56, 9]] as const) canvas.rect(48 - (w >> 1), y, w, 2, 'stone4').rect(48 - (w >> 1) + 4, y, 1, 2, 'plum0');
  return canvas;
};

/** It never says anything of its own. It is always very sure who said it. */
const quotation = (): Canvas => {
  const mark = (x: number, tilt: number): Part => ({ ramp: INK, balls: [{ x, y: 40, z: 6, r: 11 }, ...limb([x - 7, 36, 4, 6], [x - 8, 24, 3, 4.6], [x + tilt, 12, 2, 2])], rough: 0.06 });
  const canvas = new Canvas(100, 66);
  for (const side of [-1, 1]) {
    const at = (dx: number): number => 50 + side * dx;
    canvas.polygon([[at(16), 34], [at(30), 8], [at(48), 4], [at(44), 20], [at(49), 30], [at(38), 34], [at(38), 48], [at(28), 42]], 'plum0').line(at(16), 34, at(30), 8, 'plum1').line(at(30), 8, at(48), 4, 'plum1').line(at(30), 8, at(38), 34, 'dusk').line(at(30), 8, at(28), 42, 'dusk');
  }
  canvas.outline('ink').draw(sculpt(100, 66, [mark(38, -1), mark(62, -1)]).outline('ink'), 0, 0);
  for (const x of [36, 60]) canvas.ellipse(x + 1, 40, 4, 4.6, 'fire4').rect(x + 1, 38, 2, 5, 'ink').rect(x - 2, 33, 7, 1, 'stone2');
  return canvas.polygon([[33, 48], [43, 48], [38, 54]], 'stone4').polygon([[57, 48], [67, 48], [62, 54]], 'stone4');
};

/** It has found something. It always does. */
const proofreader = (): Canvas => {
  const [width, height] = [88, 108] as const;
  const robe = new Canvas(width, height).paint((x, y) => {
    const down = (y - 30) / 76;
    if (down < 0 || down > 1) return null;
    const half = 11 + down * 13 + Math.sin(down * 5) * 1.6;
    const across = (x + 0.5 - 46) / half;
    if (Math.abs(across) > 1) return null;
    // Long sheets, one over the other, with corrections on every one
    const sheet = Math.floor((across + 1) * 2.4 + down);
    const line = (y + sheet * 5) % 6 === 0 && noise(x >> 1, y, 3200) > 0.36;
    if (Math.abs(((across + 1) * 2.4 + down) % 1) < 0.07) return 'stone1';
    if (line) return noise(x >> 3, y, 3201) > 0.74 ? 'fire1' : 'stone1';
    return across > 0.34 ? 'stone3' : 'stone4';
  });
  const canvas = robe.draw(
    sculpt(width, height, [
      { ramp: PAPER, balls: [...limb([36, 36, 8, 6], [22, 48, 12, 5], [15, 38, 14, 4]), ...limb([57, 36, 8, 6], [70, 50, 12, 5], [74, 62, 14, 4])], rough: 0.1 },
      { ramp: ['stone0', 'stone1', 'stone2', 'stone3'], balls: [{ x: 45, y: 18, z: 10, r: 13 }, { x: 43, y: 25, z: 11, r: 9 }], rough: 0.08 },
      { ramp: ['stone0', 'stone1', 'stone2', 'stone3'], balls: [...limb([15, 38, 18, 3], [12, 31, 20, 2.4]), ...limb([74, 62, 18, 3], [77, 69, 20, 2.4])] },
    ]),
    0,
    0,
  ).outline('ink');
  // Spectacles as large as saucers. There is nothing behind them but attention.
  for (const x of [38, 52]) canvas.ellipse(x, 19, 6.4, 6.4, 'fire4').ellipse(x, 19, 5, 5, 'stone4').ellipse(x, 19, 2, 2, 'ink');
  canvas.rect(44, 18, 3, 1, 'fire4').rect(41, 30, 9, 1, 'ink');
  // The red pen, as long as a lance
  canvas.line(6, 4, 17, 52, 'fire0').line(7, 4, 18, 52, 'fire2').line(8, 4, 19, 52, 'fire1').polygon([[17, 52], [20, 52], [20, 60]], 'stone4').rect(5, 2, 4, 3, 'fire4').set(20, 60, 'fire1');
  // And a page that it is not satisfied with
  canvas.box(66, 66, 18, 23, 'stone4', 'ink').line(69, 70, 80, 84, 'fire1').line(80, 70, 69, 84, 'fire1').rect(69, 87, 9, 1, 'stone2');
  return canvas;
};

/** Captain Morrow, with every button done up. He has an order for everything, even for this. */
const morrow = (): Canvas => {
  const [width, height] = [116, 118] as const;
  const cape: Ramp = ['ink', 'fire0', 'fire0', 'fire1', 'fire2'];
  const canvas = sculpt(width, height, [
    { ramp: cape, balls: [...limb([46, 40, -20, 12], [36, 70, -22, 14], [28, 100, -22, 11]), ...limb([72, 40, -20, 12], [84, 70, -22, 14], [94, 102, -22, 10])], rough: 0.12 },
    { ramp: ['ink', 'dusk', 'stone0', 'stone1'], balls: [...limb([52, 78, 0, 8.4], [49, 94, 2, 6.8], [47, 107, 4, 6]), ...limb([67, 78, 0, 8.4], [73, 94, 2, 6.8], [76, 107, 4, 6])], rough: 0.08 },
    { ramp: ['ink', 'bark0', 'bark1', 'bark2'], balls: [...limb([46, 109, 6, 6], [38, 112, 9, 4.4]), ...limb([77, 109, 6, 6], [69, 112, 9, 4.4])], rough: 0.08 },
    { ramp: STEEL, balls: limb([59, 46, 4, 17], [59, 62, 4, 14]), rough: 0.05, glow: 0.04 },
    { ramp: STEEL, balls: [{ x: 39, y: 40, z: 12, r: 9.4 }, { x: 80, y: 40, z: 11, r: 9.4 }], rough: 0.05, glow: 0.05 },
    { ramp: SKIN, balls: [{ x: 58, y: 21, z: 10, r: 9.4 }, { x: 57, y: 25, z: 11, r: 8 }], rough: 0.05 },
    { ramp: STEEL, balls: [...limb([37, 46, 13, 6], [28, 60, 16, 5.6], [36, 70, 20, 5]), ...limb([82, 46, 12, 6], [91, 58, 14, 5.4], [88, 70, 18, 5])], rough: 0.05 },
  ]).outline('ink');
  // The helmet is under his arm at home. Here he wears it.
  canvas.paint((x, y, colour) => (Math.hypot((x - 59) / 12, (y - 17) / 12) < 1 && y < 18 ? (y > 15 ? 'fire4' : x < 54 ? 'stone4' : x < 64 ? 'stone3' : 'stone1') : colour));
  canvas.rect(47, 18, 3, 12, 'stone2').rect(69, 18, 3, 12, 'stone0').draw(sculpt(width, height, [{ ramp: cape, balls: limb([59, 5, 0, 3.6], [70, 2, 0, 5], [82, 8, 0, 4.4], [88, 20, 0, 2]), rough: 0.36 }]).outline('ink'), 0, 0);
  canvas.rect(52, 21, 4, 2, 'ink').rect(61, 21, 4, 2, 'ink').set(53, 21, 'sky3').set(62, 21, 'sky3').line(51, 19, 56, 20, 'bark0').line(61, 20, 66, 19, 'bark0');
  canvas.polygon([[50, 28], [57, 26], [58, 29], [51, 31]], 'bark1').polygon([[67, 28], [60, 26], [59, 29], [66, 31]], 'bark1').rect(56, 32, 5, 1, 'skin0');
  // Buttons, a sash, and a medal for the year without a single incident
  for (let y = 38; y < 70; y += 6) canvas.rect(58, y, 3, 2, 'fire4');
  canvas.polygon([[44, 38], [49, 36], [76, 66], [72, 70]], 'fire1').line(45, 38, 73, 69, 'fire2').rect(45, 72, 29, 4, 'bark1').rect(45, 72, 29, 1, 'bark3').box(56, 71, 7, 6, 'fire4', 'bark0').ellipse(68, 47, 2.6, 2.6, 'fire4');
  // A sabre, held exactly as it is in the book
  const sabre = new Canvas(width, height).line(36, 66, 8, 14, 'stone4').line(37, 66, 9, 14, 'stone3').line(38, 66, 10, 15, 'stone1').line(35, 66, 7, 15, 'stone3');
  sabre.polygon([[29, 66], [42, 60], [44, 64], [32, 70]], 'fire3').line(29, 66, 42, 60, 'fire4').outline('ink');
  canvas.draw(sabre, 0, 0).draw(sculpt(width, height, [{ ramp: ['bark1', 'bark3', 'bark4', 'stone4'], balls: limb([35, 69, 4, 4.4], [39, 71, 5, 4]) }]).outline('ink'), 0, 0);
  // Two dozen keys at his belt. None of them fits anything here.
  canvas.ellipse(80, 76, 4, 4, 'fire3').ellipse(80, 76, 2.4, 2.4, 'ink');
  for (const [x, y] of [[76, 80], [80, 82], [84, 80]] as const) canvas.rect(x, y, 1, 7, 'fire4').rect(x, y + 5, 3, 2, 'fire4');
  return canvas;
};

/** The figure of the wizard: a long coat, a thin old man in it, and chalk on both sleeves. */
const wizard = (arms: 'waiting' | 'open'): Canvas => {
  const [width, height] = [120, 120] as const;
  const coat = new Canvas(width, height).paint((x, y) => {
    const down = (y - 36) / 82;
    if (down < 0 || down > 1) return null;
    const half = 11 + down * 11 + down ** 3 * (arms === 'open' ? 22 : 9);
    const across = (x + 0.5 - 60) / half;
    if (Math.abs(across) > 1) return null;
    const fold = Math.sin(across * 9 + down * 2.4);
    const light = 0.5 - across * 0.28 + fold * 0.14 - down * 0.08 + (dither(x, y) - 0.5) * 0.14;
    return COAT[Math.max(0, Math.min(4, Math.round(light * 4)))] as Colour;
  });
  const reach =
    arms === 'open'
      ? [limb([48, 44, 8, 7], [32, 42, 12, 6], [17, 32, 15, 7]), limb([72, 44, 8, 7], [88, 42, 12, 6], [103, 32, 15, 7])]
      : [limb([49, 44, 8, 7], [40, 58, 12, 6], [48, 68, 16, 6]), limb([71, 44, 8, 7], [82, 54, 12, 6], [92, 44, 15, 6])];
  const hands =
    arms === 'open'
      ? [limb([15, 29, 20, 3], [10, 21, 22, 2.4]), limb([105, 29, 20, 3], [110, 21, 22, 2.4])]
      : [limb([52, 69, 20, 3], [58, 69, 21, 2.6]), limb([94, 41, 20, 3], [97, 33, 22, 2.4])];
  const canvas = coat.draw(
    sculpt(width, height, [
      ...reach.map((balls): Part => ({ ramp: COAT, balls, rough: 0.08, glow: 0.05 })),
      ...hands.map((balls): Part => ({ ramp: SKIN, balls })),
      { ramp: SKIN, balls: [...limb([60, 32, 6, 4], [60, 38, 6, 4]), { x: 60, y: 20, z: 10, r: 10 }, { x: 59, y: 27, z: 11, r: 7.4 }], rough: 0.05 },
    ]),
    0,
    0,
  );
  // White hair, brushed. A white beard, brushed as well.
  canvas.paint((x, y, colour) => {
    const isHair = Math.hypot((x - 60) / 12, (y - 17) / 11.6) < 1 && (y < 13 || Math.abs(x - 60) > 8.6);
    const isBeard = y > 28 && y < 52 && Math.abs(x + 0.5 - 60) < 8.4 - (y - 28) * 0.33;
    if (!isHair && !isBeard) return colour;
    return (x * 2 + y) % 7 === 0 ? 'stone2' : x > 64 ? 'stone3' : 'stone4';
  });
  // The collar of the coat, and a row of small buttons, every one of them done up
  canvas.polygon([[46, 36], [54, 34], [57, 48], [50, 50]], 'plum1').polygon([[74, 36], [66, 34], [63, 48], [70, 50]], 'plum0');
  for (let y = 56; y < 104; y += 8) canvas.rect(60, y, 2, 2, 'fire4');
  canvas.outline('ink');
  canvas.rect(54, 20, 4, 3, 'stone4').rect(63, 20, 4, 3, 'stone4').rect(55, 20, 2, 3, 'plum1').rect(64, 20, 2, 3, 'plum1').set(56, 21, 'ink').set(65, 21, 'ink');
  // Eyebrows that are up. He is interested. That is the worst of it.
  canvas.line(53, 17, 57, 16, 'stone4').line(63, 16, 67, 17, 'stone4').line(60, 22, 59, 26, 'skin0').rect(57, 29, 7, 1, 'stone2').rect(58, 30, 5, 1, 'skin0');
  return canvas;
};

/** The ring that answers the ring round the dragon's neck. */
const halo = (canvas: Canvas, cx: number, cy: number, reach: number, colours: readonly Colour[]): Canvas =>
  canvas.paint((x, y, colour) => {
    if (colour !== null) return colour;
    const far = Math.hypot(x - cx, y - cy);
    const angle = Math.atan2(y - cy, x - cx);
    if (Math.abs(far - reach) < 0.8) return colours[0] as Colour;
    // Small neat writing, all the way round
    return Math.abs(far - reach + 5) < 2 && noise(Math.round(angle * 26), Math.round(far) % 5, 3210) > 0.5 ? (colours[1] as Colour) : null;
  });

/** Vezarin. He has put on his good coat, because he is expecting somebody. */
const vezarin = (): Canvas => {
  const canvas = wizard('waiting');
  // A piece of chalk in one hand, and in the other nothing, held very carefully
  canvas.rect(97, 26, 3, 8, 'stone4').rect(99, 26, 1, 8, 'stone2').rect(97, 25, 3, 1, 'ink');
  return halo(canvas, 60, 58, 57, ['plum1', 'plum2']);
};

/** Vezarin with everything he has ever taken. It goes round him, and none of it touches him. */
const vezarinLast = (): Canvas => {
  const canvas = halo(wizard('open'), 60, 58, 57, ['fire4', 'plum2']);
  for (let at = 0; at < 34; at += 1) {
    const angle = at * 2.4;
    const far = 34 + (at % 5) * 6;
    const [x, y] = [Math.round(60 + Math.cos(angle) * far), Math.round(56 + Math.sin(angle) * far * 0.9)];
    const long = 3 + (at % 4) * 2;
    const colour = (['stone4', 'fire4', 'plum2', 'sky3'] as const)[at % 4] as Colour;
    for (let dx = 0; dx < long; dx += 1) if (canvas.get(x + dx, y) === null) canvas.rect(x + dx, y, 1, 2, dx % 3 === 2 ? 'plum1' : colour);
  }
  // A light in each hand: what he is asking about, and what he is asking with
  return canvas.ellipse(9, 17, 4, 4, 'fire4').ellipse(9, 17, 2, 2, 'stone4').ellipse(111, 17, 4, 4, 'plum2').ellipse(111, 17, 2, 2, 'stone4');
};

/** Whoever lives on the moor, or belongs to the Spire. */
export function buildSpireEnemies(): Record<string, Canvas> {
  return {
    hearsay: hearsay(),
    nearly: nearly(),
    comma: comma(),
    'full-stop': fullStop(),
    something: something(),
    parenthesis: parenthesis(),
    quotation: quotation(),
    proofreader: proofreader(),
    morrow: morrow(),
    vezarin: vezarin(),
    'vezarin-last': vezarinLast(),
    'vezarin-alone': vezarinLast(),
  };
}
