import { Canvas, dither, noise } from './canvas';
import { eye, toes } from './creatureKit';
import type { Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const SAND: Ramp = ['bark1', 'bark2', 'bark3', 'bark4', 'skin2'];
const GLASS: Ramp = ['ink', 'sky0', 'sky1', 'sky2', 'sky3', 'stone4'];
const LINEN: Ramp = ['bark1', 'bark3', 'bark4', 'stone4', 'stone4'];
const BASALT: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const FUR: Ramp = ['bark0', 'bark1', 'bark2', 'bark3', 'bark4', 'skin2'];
const GOLD: Ramp = ['bark1', 'bark2', 'fire3', 'fire4', 'stone4'];

/** A ray that took the wrong turning when the sea left, and has made the best of it. */
const sandSkate = (): Canvas => {
  const [width, height] = [92, 52] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    // Two wings, lifted at the tips, with the light coming through where they are thin
    const across = (x - 42) / 42;
    const far = Math.abs(across);
    if (far > 1) return null;
    const lift = far * far * 15;
    const top = 17 - lift + far * 5;
    const bottom = 37 - lift - far * 9;
    if (y < top || y > bottom) return null;
    const light = 1 - (y - top) / (bottom - top) + (dither(x, y) - 0.5) * 0.34 - (noise(x >> 2, y >> 2, 1200) - 0.5) * 0.3;
    if (Math.abs(Math.sin(across * 13)) < 0.13 && far > 0.3) return 'bark2';
    return light > 0.86 ? 'skin2' : light > 0.55 ? 'bark4' : light > 0.26 ? 'bark3' : 'bark2';
  });
  canvas.draw(
    sculpt(width, height, [
      { ramp: SAND, balls: limb([30, 25, 3, 7], [46, 23, 2, 8], [60, 27, 0, 5]), rough: 0.2 },
      { ramp: SAND, balls: limb([60, 28, 0, 3.4], [76, 34, 0, 2.2], [89, 28, 0, 1.2]), rough: 0.2 },
    ]),
    0,
    0,
  );
  canvas.outline('ink').polygon([[84, 25], [91, 18], [88, 28]], 'stone4').line(84, 25, 91, 18, 'ink');
  eye(canvas, 27, 21, 'fire4');
  eye(canvas, 36, 18, 'fire4');
  canvas.line(22, 30, 34, 33, 'ink').set(24, 32, 'stone4').set(28, 33, 'stone4').set(32, 34, 'stone4');
  // Sand that has not had time to come down yet
  for (let grain = 0; grain < 26; grain += 1) canvas.rect(Math.floor(noise(grain, 0, 1201) * 88), 42 + Math.floor(noise(grain, 1, 1201) * 9), 2, 1, grain % 3 === 0 ? 'skin2' : 'bark3');
  return canvas;
};

/** Hollow, and quite beautiful. One can see exactly what it has had for dinner. */
const glassScorpion = (): Canvas => {
  const [width, height] = [84, 66] as const;
  const legs: Part = { ramp: GLASS, balls: [0, 1, 2, 3].flatMap((at) => limb([34 + at * 8, 46, 4, 2], [28 + at * 11, 54, 6, 1.6], [26 + at * 13, 63, 7, 1.1])) };
  const claw = (x: number, y: number, z: number): Part[] => [
    { ramp: GLASS, balls: [...limb([30, 42, z, 2.6], [x + 9, y + 5, z, 2.4], [x + 5, y, z, 3]), { x, y: y - 2, z: z + 1, r: 5 }] },
    { ramp: GLASS, balls: [...limb([x - 2, y - 5, z + 2, 2.4], [x - 8, y - 9, z + 2, 1.2]), ...limb([x - 4, y - 1, z + 2, 2.2], [x - 11, y - 3, z + 2, 1])] },
  ];
  const canvas = sculpt(width, height, [
    legs,
    { ramp: GLASS, balls: [...limb([32, 42, 2, 8], [48, 42, 0, 9], [62, 41, -1, 7])] },
    { ramp: GLASS, balls: [[69, 36, 5], [75, 27, 4.6], [75, 17, 4.2], [68, 9, 3.8], [59, 7, 3.4]].map(([x, y, r]) => ({ x: x as number, y: y as number, z: 0, r: r as number })) },
    ...claw(16, 34, 6),
    ...claw(20, 52, 9),
  ]).outline('ink');
  // The sting, with something in it that is not glass
  canvas.polygon([[58, 4], [58, 11], [47, 15]], 'fire2').line(57, 6, 49, 13, 'fire4').line(58, 4, 47, 14, 'ink').line(58, 12, 47, 16, 'ink');
  canvas.ellipse(50, 41, 4, 3, 'fire2').ellipse(50, 41, 2, 1.6, 'fire4');
  return canvas.rect(27, 38, 3, 2, 'fire4').rect(32, 36, 3, 2, 'fire4').set(27, 38, 'ink').set(32, 36, 'ink').line(40, 35, 56, 34, 'stone4').line(40, 36, 50, 35, 'sky3');
};

/** A small wind with large opinions. It has picked up things on the way. */
const dustDevil = (): Canvas => {
  const [width, height] = [62, 78] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const middle = 31 + Math.sin(y * 0.13) * 5;
    const half = 5 + ((height - y) / height) ** 1.25 * 24;
    const across = (x - middle) / half;
    if (Math.abs(across) > 1 || y > 75 || y < 2) return null;
    const band = Math.sin(y * 0.62 + across * 2.6) + Math.sin(across * 6 + y * 0.2) * 0.4;
    const isFar = across > 0.55;
    return band > 0.8 ? (isFar ? 'bark3' : 'skin2') : band > 0 ? (isFar ? 'bark2' : 'bark3') : band > -0.9 ? 'bark2' : 'bark1';
  });
  canvas.outline('bark0');
  // A hat, a letter and a shoe, none of them its own
  canvas.rect(6, 22, 14, 3, 'bark0').rect(9, 16, 8, 6, 'bark1').rect(9, 20, 8, 1, 'fire1').polygon([[44, 40], [54, 37], [55, 44], [46, 47]], 'stone4').line(44, 40, 51, 42, 'stone2').line(51, 42, 54, 37, 'stone2');
  canvas.rect(16, 54, 8, 4, 'fire1').rect(21, 50, 3, 5, 'fire1').rect(15, 58, 9, 1, 'ink');
  canvas.ellipse(24, 30, 5, 4, 'ink').ellipse(40, 30, 5, 4, 'ink').rect(22, 29, 3, 3, 'sky3').rect(38, 29, 3, 3, 'sky3').line(18, 23, 29, 27, 'ink').line(46, 23, 35, 27, 'ink');
  return canvas.ellipse(32, 41, 6, 4, 'ink').ellipse(32, 42, 4, 2, 'bark1');
};

/** It pushes one hour in front of it, and will not say which. */
const hourScarab = (): Canvas => {
  const [width, height] = [78, 62] as const;
  const legs: Part = { ramp: ['ink', 'dusk', 'sky0', 'stone0'], balls: [0, 1, 2].flatMap((at) => limb([44 + at * 9, 42, 6, 2.2], [40 + at * 13, 52, 8, 1.8], [42 + at * 14, 59, 9, 1.3])) };
  const canvas = sculpt(width, height, [
    legs,
    { ramp: ['ink', 'dusk', 'sky0', 'sky1', 'sky2', 'stone4'], balls: limb([44, 34, 0, 13], [60, 34, 0, 15]) },
    { ramp: ['ink', 'dusk', 'sky0', 'sky1', 'sky2'], balls: [{ x: 32, y: 38, z: 6, r: 8 }] },
    { ramp: ['ink', 'dusk', 'sky0'], balls: [...limb([28, 34, 9, 1.6], [22, 24, 9, 1.4]), ...limb([28, 42, 9, 1.6], [22, 46, 9, 1.4])] },
  ]).outline('ink');
  canvas.line(38, 24, 72, 30, 'ink').line(56, 20, 58, 47, 'fire4').rect(42, 27, 6, 1, 'stone4').rect(64, 26, 4, 1, 'stone4');
  // The hourglass in front of it, with a sun on each end
  canvas.rect(1, 12, 22, 4, 'fire3').rect(1, 12, 22, 1, 'fire4').rect(1, 48, 22, 4, 'fire3').rect(1, 48, 22, 1, 'fire4');
  canvas.polygon([[3, 16], [21, 16], [13, 32], [21, 48], [3, 48], [11, 32]], 'sky3').polygon([[6, 22], [18, 22], [12, 31]], 'bark4').polygon([[5, 48], [19, 48], [12, 39]], 'bark4').rect(12, 31, 1, 10, 'bark4').line(5, 18, 9, 27, 'stone4');
  canvas.line(2, 16, 10, 32, 'ink').line(10, 32, 2, 47, 'ink').line(22, 16, 14, 32, 'ink').line(14, 32, 22, 47, 'ink');
  return eye(canvas, 28, 35, 'fire4');
};

/** It was told to guard a door. The door is gone. Nobody has told it about that. */
const stoneJackal = (): Canvas => {
  const [width, height] = [84, 78] as const;
  const canvas = sculpt(width, height, [
    { ramp: BASALT, balls: [...limb([64, 44, -4, 6], [70, 58, -4, 4], [66, 74, -4, 3.4]), ...limb([34, 48, -4, 5], [32, 62, -4, 3.6], [30, 74, -4, 3.2])] },
    { ramp: BASALT, balls: [...limb([32, 38, 0, 12], [50, 38, 0, 10], [64, 40, 0, 10])], rough: 0.16 },
    { ramp: BASALT, balls: [...limb([68, 46, 6, 7], [74, 58, 6, 4], [70, 73, 7, 3.4]), ...limb([28, 46, 6, 6], [24, 60, 7, 4], [22, 73, 8, 3.4])], rough: 0.16 },
    { ramp: BASALT, balls: [...limb([28, 32, 4, 8], [22, 20, 6, 7]), ...limb([20, 20, 9, 5.4], [7, 24, 10, 3])], rough: 0.12 },
    { ramp: BASALT, balls: [...limb([22, 14, 5, 3.4], [21, 2, 5, 1.2]), ...limb([29, 15, 3, 3.4], [33, 3, 3, 1.2])] },
    { ramp: BASALT, balls: limb([72, 36, -2, 3], [80, 26, -2, 2.4], [82, 12, -2, 1.4]) },
    toes(BASALT, 18, 74, 9),
    toes(BASALT, 66, 74, 9),
  ]).outline('ink');
  // A collar that somebody polished, once
  canvas.line(20, 34, 36, 25, 'fire3').line(20, 35, 36, 26, 'fire4').line(21, 37, 37, 28, 'sky1').line(21, 38, 37, 29, 'sky2');
  canvas.paint((x, y, colour) => (colour !== null && colour !== 'ink' && Math.abs(x * 0.7 + y - 78 + Math.sin(y) * 2) < 0.7 ? 'ink' : colour));
  canvas.rect(16, 16, 5, 2, 'fire4').rect(18, 16, 2, 2, 'fire2').rect(3, 21, 3, 3, 'ink').line(7, 27, 18, 27, 'ink');
  for (const x of [9, 13, 17]) canvas.polygon([[x, 27], [x + 3, 27], [x + 1.5, 31]], 'stone4');
  return canvas;
};

/** He was wrapped up very carefully for a long journey, and is now looking for the end of himself. */
const unravelled = (): Canvas => {
  const [width, height] = [70, 90] as const;
  const canvas = sculpt(width, height, [
    { ramp: LINEN, balls: [...limb([30, 58, 0, 7], [26, 72, 0, 6], [25, 86, 1, 5]), ...limb([40, 58, 0, 7], [46, 72, 0, 6], [45, 86, 1, 5])], rough: 0.2 },
    { ramp: LINEN, balls: limb([35, 34, 0, 13], [35, 54, 0, 11]), rough: 0.2 },
    { ramp: LINEN, balls: [...limb([24, 30, 6, 5.4], [12, 36, 10, 4.6], [4, 28, 12, 4])], rough: 0.2 },
    { ramp: LINEN, balls: [...limb([46, 30, 4, 5.4], [57, 42, 6, 4.6], [50, 52, 9, 4])], rough: 0.2 },
    { ramp: LINEN, balls: [{ x: 34, y: 15, z: 4, r: 11 }], rough: 0.2 },
  ]);
  // Round and round, and here and there a gap with nothing behind it
  canvas.paint((x, y, colour) => {
    if (colour === null) return null;
    const turn = (y + Math.round(Math.sin(x * 0.18 + (y >> 4) * 2) * 3) + 40) % 6;
    if (turn === 0) return 'bark1';
    return turn === 1 ? 'stone4' : colour;
  });
  canvas.outline('ink').rect(25, 12, 18, 6, 'ink').rect(28, 13, 3, 3, 'fire4').rect(37, 13, 3, 3, 'fire4').set(28, 13, 'fire2').set(37, 13, 'fire2').rect(30, 38, 8, 5, 'ink').rect(33, 40, 2, 2, 'plum1');
  // The end of himself. It is behind him.
  for (const [x0, y0, x1, y1] of [[57, 44, 66, 56], [66, 56, 60, 68], [60, 68, 68, 82]] as const) for (let wide = 0; wide < 3; wide += 1) canvas.line(x0 + wide, y0, x1 + wide, y1, wide === 2 ? 'bark2' : 'stone4');
  return canvas.line(4, 24, 1, 34, 'stone4').line(5, 24, 2, 34, 'bark3');
};

/**
 * The Sphinx of Qasr, lying across the way as she has always done. She only
 * opens her eyes for a good answer or a very bad one.
 */
export const sphinx = (isAwake: boolean): Canvas => {
  const [width, height] = [158, 96] as const;
  const canvas = sculpt(width, height, [
    // Wings, folded, because nobody has ever run away from her
    ...[0, 1, 2, 3].map((at): Part => ({ ramp: at % 2 === 0 ? GOLD : ['sky0', 'sky1', 'sky2', 'sky3'], balls: limb([74, 40 - at * 3, 14 - at * 2, 6], [104 + at * 4, 24 - at * 5, 12 - at * 2, 6], [132 + at * 5, 30 - at * 7, 8 - at * 2, 3]) })),
    { ramp: FUR, balls: limb([68, 60, 0, 21], [98, 62, 0, 19], [124, 66, 0, 20]), rough: 0.14 },
    { ramp: FUR, balls: [{ x: 126, y: 70, z: 10, r: 18 }, ...limb([122, 86, 14, 7], [96, 88, 16, 6])], rough: 0.14 },
    { ramp: FUR, balls: [...limb([58, 72, 12, 11], [38, 84, 14, 8], [14, 86, 16, 7])], rough: 0.14 },
    { ramp: FUR, balls: [...limb([64, 78, 4, 9], [48, 88, 6, 7], [30, 90, 7, 6])], rough: 0.14 },
    { ramp: FUR, balls: limb([142, 74, 4, 4], [152, 62, 4, 3], [148, 46, 4, 2.6], [153, 36, 4, 3.6]) },
    { ramp: FUR, balls: limb([58, 62, 14, 12], [54, 48, 18, 10]) },
  ]);
  canvas.outline('ink');
  // The headdress, striped, with everything that is written about her folded into it
  canvas.paint((x, y, colour) => {
    const across = Math.abs(x + 0.5 - 50);
    const half = y < 16 ? Math.sqrt(Math.max(0, 1 - ((16 - y) / 13) ** 2)) * 21 : 21 + (y - 16) * 0.42;
    if (y < 3 || y > 58 || across > half) return colour;
    if (across > half - 1.2 || y === 58) return 'ink';
    const stripe = Math.floor((y + across * 0.5) / 4) % 2 === 0;
    return stripe ? (x > 62 ? 'bark2' : x < 38 ? 'fire4' : 'fire3') : x > 62 ? 'sky0' : 'sky1';
  });
  // A calm face, and it has heard that one before
  canvas.ellipse(49.5, 30, 14, 17, 'ink').ellipse(49.5, 30, 13, 16, 'skin1').ellipse(47, 28, 9.6, 12.4, 'skin2').rect(36, 13, 28, 5, 'fire3').rect(36, 13, 28, 1, 'fire4').rect(36, 18, 28, 1, 'ink');
  canvas.line(38, 24, 46, 22, 'ink').line(38, 25, 46, 23, 'ink').line(53, 22, 61, 24, 'ink').line(53, 23, 61, 25, 'ink');
  for (const x of [39, 53]) {
    if (isAwake) canvas.rect(x, 27, 8, 5, 'ink').rect(x + 1, 28, 6, 3, 'stone4').rect(x + 3, 27, 2, 5, 'fire2').rect(x + 3, 28, 2, 3, 'fire4');
    else canvas.rect(x, 30, 8, 1, 'ink').set(x, 29, 'ink').set(x + 7, 29, 'ink');
    canvas.rect(x === 39 ? 36 : 61, 30, 3, 1, 'sky1');
  }
  canvas.line(49, 28, 48, 36, 'skin0').rect(47, 36, 5, 1, 'skin0').rect(45, 41, 9, 1, 'fire0').set(44, 40, 'fire0').set(54, 40, 'fire0').rect(47, 42, 5, 1, 'fire1');
  // The gold that hangs under her chin, and the cobra that keeps an eye on everybody
  canvas.rect(47, 46, 6, 13, 'ink').rect(48, 46, 4, 12, 'sky1').rect(48, 48, 4, 1, 'fire4').rect(48, 52, 4, 1, 'fire4').rect(48, 1, 4, 12, 'ink').rect(49, 2, 2, 11, 'fire4').set(49, 4, 'fire1');
  // A collar as wide as a table
  canvas.paint((x, y, colour) => {
    const far = Math.hypot((x - 52) / 1.15, y - 44);
    if (y < 59 || far > 28 || far < 14 || colour === null) return colour;
    return far > 27 ? 'ink' : far > 24 ? 'fire4' : far > 20 ? 'sky1' : far > 17 ? 'fire3' : 'fire1';
  });
  for (const [x, y] of [[8, 89], [13, 91], [18, 91], [92, 91], [97, 92], [102, 91]] as const) canvas.line(x, y, x - 1, y + 3, 'ink');
  if (!isAwake) return canvas;
  // One letter, on the brow, where she keeps the questions
  canvas.ellipse(49.5, 14.5, 6, 6, 'fire0').ellipse(49.5, 14.5, 5, 5, 'fire2');
  return canvas.letters(['#...', '#...', '#...', '#...', '#...', '####'], { '#': 'stone4' }, 48, 12);
};

/** Everything that lives in the desert, and everybody who was left behind under it. */
export function buildTempleEnemies(): Record<string, Canvas> {
  return {
    'sand-skate': sandSkate(),
    'glass-scorpion': glassScorpion(),
    'dust-devil': dustDevil(),
    'hour-scarab': hourScarab(),
    'stone-jackal': stoneJackal(),
    unravelled: unravelled(),
    sphinx: sphinx(true),
  };
}
