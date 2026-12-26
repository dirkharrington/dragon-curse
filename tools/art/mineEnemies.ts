import { Canvas, dither, noise } from './canvas';
import { eye, PINK, toes } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const BRASS: Ramp = ['bark0', 'bark1', 'bark2', 'fire3', 'fire4', 'stone4'];
const BEETLE: Ramp = ['ink', 'dusk', 'sky0', 'stone0', 'sky2'];
const SHALE: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const FUR: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'stone1'];
const IRON: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
const RUST: Ramp = ['ink', 'bark0', 'fire0', 'bark1', 'bark2', 'fire2'];

/** Round, soft light, for whatever glows in the dark. */
const glow = (canvas: Canvas, cx: number, cy: number, reach: number, colour: Colour): Canvas =>
  canvas.paint((x, y, current) => current ?? (dither(x, y) > 0.3 + Math.hypot(x - cx, y - cy) / reach ? colour : null));

/** It ate a lamp once, and has been very pleased with itself ever since. */
const lampBug = (): Canvas => {
  const [width, height] = [70, 54] as const;
  const legs: Part = {
    ramp: ['ink', 'dusk', 'stone0', 'stone1'],
    balls: [0, 1, 2].flatMap((index) => [
      ...limb([22 + index * 9, 36, 6, 1.8], [16 + index * 11, 44, 9, 1.6], [13 + index * 12, 51, 10, 1.2]),
      ...limb([26 + index * 9, 34, -6, 1.6], [24 + index * 12, 46, -5, 1.2]),
    ]),
  };
  const canvas = glow(new Canvas(width, height), 50, 27, 34, 'fire3').draw(
    sculpt(width, height, [
      legs,
      { ramp: ['fire1', 'fire3', 'fire4', 'fire4', 'stone4'], balls: limb([44, 28, 0, 14], [54, 28, 0, 11]), glow: 0.2 },
      { ramp: BEETLE, balls: limb([26, 28, 3, 12], [36, 24, 3, 13]), rough: 0.08 },
      { ramp: BEETLE, balls: [{ x: 14, y: 30, z: 6, r: 8 }], rough: 0.08 },
      { ramp: ['ink', 'dusk', 'stone0'], balls: [...limb([10, 24, 8, 1.4], [6, 14, 9, 1.2], [2, 11, 9, 1]), ...limb([16, 23, 8, 1.4], [15, 12, 9, 1.2], [19, 7, 9, 1])] },
    ]).outline('ink'),
    0,
    0,
  );
  // The bars of the lamp, which it has kept
  for (const x of [48, 54, 60]) canvas.line(x, 17 + Math.abs(x - 52), x, 39 - Math.abs(x - 52), 'bark1');
  canvas.line(24, 17, 38, 37, 'ink').rect(27, 18, 5, 2, 'sky3').rect(1, 9, 3, 3, 'fire4').rect(18, 5, 3, 3, 'fire4');
  eye(canvas, 9, 27, 'fire4');
  return eye(canvas, 15, 28, 'fire4').line(10, 35, 15, 36, 'ink').set(9, 34, 'ink');
};

/** Three hundred years in one place, and then somebody takes a pickaxe to it. */
const grumblestone = (): Canvas => {
  const [width, height] = [82, 74] as const;
  const canvas = sculpt(width, height, [
    { ramp: SHALE, balls: [...limb([28, 58, 0, 9], [26, 68, 2, 8]), ...limb([52, 58, 0, 9], [56, 68, 2, 8])], rough: 0.5 },
    { ramp: SHALE, balls: [{ x: 40, y: 38, z: 0, r: 23 }, { x: 34, y: 22, z: 2, r: 14 }, { x: 50, y: 24, z: 0, r: 13 }], rough: 0.5 },
    { ramp: SHALE, balls: limb([20, 34, 8, 8], [10, 46, 12, 8], [12, 60, 14, 9]), rough: 0.5 },
    { ramp: SHALE, balls: limb([60, 32, 4, 8], [71, 44, 6, 8], [70, 58, 8, 9]), rough: 0.5 },
  ]);
  // Joints between the rocks, and copper in some of them
  canvas.paint((x, y, current) => {
    if (current === null) return null;
    const crack = Math.abs(Math.sin(x * 0.21 + noise(x >> 3, y >> 3, 930) * 5) * 9 - ((y * 0.8) % 18) + 4);
    if (crack < 0.6) return 'ink';
    const vein = Math.abs(y - 44 - Math.sin(x * 0.24) * 7 - x * 0.12);
    return vein < 1.1 ? (dither(x, y) > 0.5 ? 'fire3' : 'fire1') : current;
  });
  canvas.outline('ink');
  canvas.ellipse(31, 32, 5, 4, 'ink').ellipse(49, 32, 5, 4, 'ink').rect(29, 31, 4, 3, 'fire3').rect(47, 31, 4, 3, 'fire3').rect(30, 31, 2, 2, 'fire4').rect(48, 31, 2, 2, 'fire4');
  canvas.line(24, 25, 36, 30, 'ink').line(25, 24, 37, 29, 'ink').line(56, 25, 45, 30, 'ink').line(55, 24, 44, 29, 'ink');
  canvas.polygon([[28, 49], [40, 45], [53, 49], [50, 54], [31, 54]], 'ink');
  for (const x of [32, 37, 42, 47]) canvas.rect(x, 47, 3, 3, 'stone3').rect(x + 1, 52, 3, 2, 'stone2');
  // A pickaxe that has been in there for some time
  return canvas.line(57, 14, 72, 2, 'bark1').line(57, 15, 72, 3, 'bark3').line(66, 0, 77, 9, 'stone1').line(66, 1, 76, 10, 'stone3');
};

/** Nobody has told him that the shift is over. */
const overtimeMole = (): Canvas => {
  const [width, height] = [76, 74] as const;
  const canvas = sculpt(width, height, [
    { ramp: FUR, balls: limb([42, 40, 0, 19], [44, 54, 0, 20]), rough: 0.34 },
    { ramp: FUR, balls: limb([34, 28, 5, 14], [26, 32, 8, 10]), rough: 0.34 },
    { ramp: PINK, balls: limb([20, 34, 12, 4.6], [13, 35, 14, 3.4]) },
    { ramp: PINK, balls: limb([26, 46, 12, 5], [14, 50, 15, 6.4]) },
    { ramp: PINK, balls: limb([58, 46, 6, 5], [66, 38, 8, 6]) },
    toes(PINK, 32, 70, 8),
    toes(PINK, 50, 70, 8),
    { ramp: BRASS, balls: [{ x: 35, y: 18, z: 7, r: 12 }], rough: 0.06, glow: -0.1 },
  ]).paint((x, y, current) => (y > 18 && y < 22 && current !== null && current !== 'ink' && x < 48 && x > 21 ? 'fire3' : current));
  canvas.outline('ink');
  canvas.rect(20, 21, 30, 2, 'bark1').rect(20, 23, 29, 1, 'ink');
  // A lamp on the helmet, spectacles, and claws like shovels
  canvas.ellipse(26, 15, 4.4, 4.4, 'ink').ellipse(26, 15, 3.4, 3.4, 'fire4').set(25, 14, 'stone4');
  canvas.ellipse(22, 29, 3.6, 3, 'stone4').ellipse(32, 29, 3.6, 3, 'stone4').rect(21, 28, 2, 2, 'ink').rect(31, 28, 2, 2, 'ink').line(25, 29, 29, 29, 'stone1');
  canvas.rect(10, 33, 3, 3, 'fire1').line(17, 40, 26, 40, 'ink').rect(19, 41, 2, 2, 'stone4').rect(22, 41, 2, 2, 'stone4');
  for (const [x, y] of [[8, 46], [6, 50], [8, 54], [12, 56]] as const) canvas.line(x + 3, y, x - 4, y + 2, 'stone3').line(x + 3, y + 1, x - 4, y + 3, 'stone1');
  canvas.line(60, 48, 74, 8, 'bark1').line(61, 48, 75, 8, 'bark3').line(64, 6, 75, 12, 'stone3').line(64, 7, 75, 13, 'stone1').line(63, 6, 60, 12, 'stone2');
  return canvas.rect(32, 52, 24, 3, 'bark1').rect(41, 51, 5, 5, 'fire3').rect(42, 52, 3, 3, 'fire4');
};

/** It has slipped its brake, and found out that it likes that. */
const runaway = (): Canvas => {
  const [width, height] = [90, 70] as const;
  const canvas = new Canvas(width, height);
  for (const [y, long] of [[22, 12], [34, 18], [46, 10], [56, 14]] as const) canvas.rect(89 - long, y, long, 1, 'stone2');
  // Ore, heaped up like hair
  canvas.draw(
    sculpt(width, height, [
      { ramp: SHALE, balls: [[24, 20, 9], [36, 14, 10], [50, 16, 10], [62, 21, 8]].map(([x = 0, y = 0, r = 0]) => ({ x, y, z: 0, r })), rough: 0.6 },
      { ramp: BRASS, balls: [[30, 13, 3], [45, 9, 3.4], [57, 14, 3]].map(([x = 0, y = 0, r = 0]) => ({ x, y, z: 9, r })), rough: 0.3 },
    ]),
    0,
    0,
  );
  canvas.paint((x, y, current) => {
    const slope = (y - 22) * 0.2;
    if (y < 22 || y > 55 || x < 9 + slope || x > 77 - slope) return current;
    if (y < 26) return y === 22 ? 'stone3' : y === 25 ? 'ink' : 'stone1';
    if ([24, 42, 60].some((rib) => Math.abs(x - rib) < 2)) return x % 6 === 5 ? 'stone0' : 'stone2';
    return noise(x >> 2, y >> 1, 940) > 0.72 ? 'fire0' : x < 24 ? 'bark2' : 'bark1';
  });
  canvas.outline('ink');
  // Where the front has torn open: a mouth that goes from one side to the other
  canvas.polygon([[11, 40], [30, 37], [52, 38], [74, 34], [70, 50], [48, 54], [26, 54], [15, 51]], 'ink');
  canvas.polygon([[20, 47], [40, 43], [64, 44], [60, 50], [30, 53]], 'fire1').polygon([[30, 48], [42, 46], [56, 47], [50, 51], [36, 51]], 'fire3');
  for (let index = 0; index < 9; index += 1) {
    const x = 13 + index * 6.6;
    const top = 40 - (index > 6 ? 4 : index > 3 ? 2 : 1);
    canvas.polygon([[x, top], [x + 6, top], [x + 3, top + 8]], 'stone3').polygon([[x + 3, 54 - index * 0.4], [x + 8, 54 - index * 0.4], [x + 5, 47]], 'stone2');
  }
  canvas.ellipse(25, 31, 5, 4, 'ink').ellipse(50, 30, 5, 4, 'ink').ellipse(25, 31, 3, 2.6, 'fire4').ellipse(50, 30, 3, 2.6, 'fire4').rect(23, 30, 2, 3, 'ink').rect(48, 29, 2, 3, 'ink');
  canvas.line(18, 25, 31, 28, 'ink').line(57, 24, 44, 28, 'ink');
  for (const x of [26, 60]) {
    canvas.ellipse(x, 60, 9, 9, 'ink').ellipse(x, 60, 8, 8, 'stone1').ellipse(x, 60, 6, 6, 'stone0').ellipse(x, 60, 2, 2, 'stone3').line(x - 5, 57, x + 5, 63, 'stone2').line(x - 4, 65, x + 4, 55, 'stone2');
  }
  for (const [x, y] of [[36, 66], [40, 62], [70, 66], [75, 62], [79, 67], [44, 68]] as const) canvas.rect(x, y, 2, 1, 'fire4').set(x + 2, y - 1, 'fire3');
  return canvas;
};

/** Miners call it by its first name, very quietly, and leave the room. */
const firedamp = (): Canvas => {
  const [width, height] = [72, 80] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const sway = Math.sin(y / 9) * 5 * (y / height);
    const across = (x + 0.5 - 36 - sway) / (12 + Math.sin(((y + 6) / height) * Math.PI) * 22);
    const ragged = noise(x >> 1, y >> 2, 950) * 0.24;
    const far = Math.abs(across) + ragged;
    if (far > 1 || y > 76) return null;
    if (y > 58 && Math.sin(x * 0.55 + y * 0.2) > (76 - y) / 14) return null;
    const heat = 1 - Math.hypot((x - 36) / 20, (y - 40) / 26);
    if (heat > 0.62) return dither(x, y) > 0.45 ? 'fire4' : 'fire3';
    if (heat > 0.4) return dither(x, y) > 0.5 ? 'fire3' : 'fire2';
    const curl = Math.sin(x * 0.3 + Math.sin(y * 0.2) * 3 + y * 0.12);
    if (far > 0.8) return dither(x, y) > 0.4 ? 'leaf1' : null;
    return curl > 0.5 ? 'leaf3' : curl > -0.3 ? 'leaf2' : 'leaf1';
  });
  canvas.outline('leaf0');
  // Two holes that look, and one that breathes in
  canvas.polygon([[18, 26], [31, 31], [29, 37], [20, 34]], 'ink').polygon([[54, 26], [42, 31], [43, 37], [52, 34]], 'ink').rect(24, 31, 3, 3, 'stone4').rect(46, 31, 3, 3, 'stone4');
  canvas.ellipse(36, 50, 8, 10, 'ink').ellipse(36, 53, 5, 6, 'fire1').ellipse(36, 55, 3, 4, 'fire4');
  for (const [x, y] of [[8, 14], [62, 10], [66, 40], [5, 48], [50, 4], [20, 6]] as const) canvas.rect(x, y, 3, 2, 'leaf2').rect(x + 1, y - 1, 2, 1, 'leaf3');
  return canvas;
};

/** Lost tags add up. This is what they come to. */
const tallyman = (): Canvas => {
  const [width, height] = [74, 90] as const;
  const canvas = new Canvas(width, height);
  const disc = (x: number, y: number, r: number, seed: number): void => {
    const tone: readonly [Colour, Colour, Colour] = seed % 5 === 0 ? ['stone1', 'stone3', 'stone4'] : seed % 3 === 0 ? ['bark1', 'bark3', 'fire4'] : ['bark1', 'fire3', 'fire4'];
    canvas.ellipse(x, y, r + 1, r + 1, 'ink').ellipse(x, y, r, r, tone[1]).line(x - r + 1, y - 1, x, y - r + 1, tone[2]).line(x, y + r - 1, x + r - 1, y, tone[0]);
    if (r > 2.6) canvas.set(Math.round(x), Math.round(y), 'bark0').set(Math.round(x), Math.round(y) + 1, 'bark0').set(Math.round(x), Math.round(y - r + 1), 'ink');
  };
  // Arms, legs and body, all hung up out of discs
  const strings: readonly (readonly [number, number, number, number, number])[] = [
    [30, 62, 26, 86, 5], [44, 62, 49, 86, 5], [22, 36, 8, 58, 5], [52, 34, 66, 20, 4],
  ];
  strings.forEach(([x0, y0, x1, y1, count], string) => {
    for (let index = 0; index <= count; index += 1) disc(x0 + ((x1 - x0) * index) / count, y0 + ((y1 - y0) * index) / count, 4, index + string * 2);
  });
  for (let row = 0; row < 7; row += 1) {
    const half = [16, 17, 15, 13, 12, 13, 14][row] as number;
    for (let x = 37 - half; x <= 37 + half; x += 7) disc(x + (row % 2) * 2, 31 + row * 6, 4.4, row * 4 + Math.round(x));
  }
  // A face with nothing on it but a number that is not his
  disc(36, 16, 13, 1);
  canvas.ellipse(36, 16, 10, 10, 'fire4').rect(29, 13, 4, 4, 'ink').rect(40, 13, 4, 4, 'ink').set(30, 14, 'fire2').set(41, 14, 'fire2').rect(31, 21, 11, 1, 'ink');
  for (const x of [32, 35, 38, 41]) canvas.rect(x, 20, 1, 3, 'ink');
  canvas.rect(35, 1, 3, 3, 'ink');
  // Counting on the fingers of one hand. It is at one.
  canvas.rect(65, 6, 3, 10, 'fire3').rect(65, 6, 1, 10, 'fire4').rect(64, 5, 5, 1, 'ink').rect(68, 6, 1, 10, 'ink').rect(64, 6, 1, 10, 'ink');
  for (const [x, y] of [[4, 66], [7, 67], [10, 66]] as const) canvas.line(x, y, x - 1, y + 7, 'fire3').set(x - 1, y + 8, 'ink');
  return canvas;
};

/** How large the picture of Ironmaw is. */
const MAW = { width: 148, height: 94 } as const;

/**
 * The digging engine of Dunmarrow, with as many of its plates as are left.
 * Behind every plate that is gone, one can see how angry it is.
 */
export const ironmaw = (plates: number): Canvas => {
  const { width, height } = MAW;
  const canvas = new Canvas(width, height);
  // Smoke, chimney and whistle
  for (const [x, y, r] of [[124, 6, 6], [134, 3, 5], [116, 10, 4]] as const) canvas.ellipse(x, y, r, r * 0.8, plates < 3 ? 'stone0' : 'stone1');
  canvas.draw(
    sculpt(width, height, [
      { ramp: IRON, balls: limb([112, 34, -4, 5], [112, 14, -4, 5]), rough: 0.1 },
      { ramp: BRASS, balls: limb([92, 30, 0, 2.4], [92, 16, 0, 2.4]) },
      { ramp: plates === 0 ? RUST : IRON, balls: limb([58, 50, 0, 26], [118, 48, 0, 25]), rough: 0.12 },
      { ramp: RUST, balls: [{ x: 132, y: 50, z: 4, r: 15 }], rough: 0.2 },
    ]),
    0,
    0,
  );
  canvas.rect(105, 9, 15, 4, 'stone0').rect(105, 9, 15, 1, 'stone2').outline('ink');
  // The works: a wheel, pipes, and what is red with heat
  const [left, wide] = [62, 17] as const;
  for (let index = plates; index < 4; index += 1) {
    const x = left + index * wide;
    canvas.paint((px, py, current) => (px >= x && px < x + wide && py > 27 && py < 72 && current !== null ? (noise(px >> 1, py >> 1, 960) > 0.75 ? 'fire0' : 'ink') : current));
    canvas.ellipse(x + 8, 42, 7, 7, 'bark2').ellipse(x + 8, 42, 5, 5, 'ink').ellipse(x + 8, 42, 2, 2, 'fire3');
    for (let tooth = 0; tooth < 8; tooth += 1) canvas.rect(Math.round(x + 7 + Math.cos(tooth * 0.785) * 7.6), Math.round(41 + Math.sin(tooth * 0.785) * 7.6), 2, 2, 'bark3');
    canvas.rect(x + 2, 52, 3, 19, 'fire1').rect(x + 2, 52, 1, 19, 'fire3').rect(x + 8, 54, 2, 17, 'stone1').rect(x + 12, 50, 3, 21, 'fire2').rect(x + 12, 50, 1, 21, 'fire4');
    if (index % 2 === 0) canvas.line(x + 9, 26, x + 13, 14, 'stone3').line(x + 10, 26, x + 15, 16, 'stone2').ellipse(x + 15, 12, 3, 2.4, 'stone3');
  }
  // The plates that are left, brass at the edges, with the dents of nineteen years
  for (let index = 0; index < plates; index += 1) {
    const x = left + index * wide;
    canvas.paint((px, py, current) => {
      const across = (px - x) / wide;
      const top = 21 + Math.abs(across - 0.5) * 2;
      if (across < 0 || across >= 1 || py < top || py > 75) return current;
      const isEdge = px === x || px === x + wide - 1 || py < top + 1 || py > 74;
      if (isEdge) return 'ink';
      if (px < x + 3 || px > x + wide - 4 || py < top + 4 || py > 71) return py % 8 === 3 && (px === x + 2 || px === x + wide - 3) ? 'fire4' : px < x + 3 || py < top + 4 ? 'fire3' : 'bark2';
      const level = (py - 24) / 50;
      const dent = noise(px >> 2, py >> 2, 961 + index) > 0.86;
      return dent ? 'stone0' : level < 0.2 ? 'stone4' : level < 0.42 ? 'stone3' : level < 0.7 ? 'stone2' : 'stone1';
    });
  }
  // The head: rings of teeth, one inside the other
  canvas.ellipse(34, 50, 31, 31, 'ink').ellipse(34, 50, 30, 30, 'stone1').ellipse(33, 48, 28, 28, 'stone2').ellipse(34, 50, 25, 25, 'ink');
  const ring = (count: number, radius: number, long: number, turn: number, tone: readonly [Colour, Colour]): void => {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + turn;
      const at = (r: number, a: number): readonly [number, number] => [34 + Math.cos(a) * r, 50 + Math.sin(a) * r];
      canvas.polygon([at(radius, angle - 2.2 / radius), at(radius, angle + 2.2 / radius), at(radius - long, angle)], tone[index % 2] as Colour);
    }
  };
  for (let bolt = 0; bolt < 12; bolt += 1) canvas.rect(Math.round(33 + Math.cos(bolt * 0.5236) * 27.4), Math.round(49 + Math.sin(bolt * 0.5236) * 27.4), 2, 2, 'fire4');
  ring(18, 26, 9, 0, ['stone4', 'stone3']);
  canvas.ellipse(34, 50, 16, 16, 'fire0').ellipse(34, 50, 14, 14, 'fire1');
  ring(12, 17.5, 7, 0.2, ['stone2', 'stone3']);
  canvas.ellipse(34, 50, 10, 10, 'fire2').ellipse(34, 51, 8.4, 8, 'fire3');
  // Something is written in the fire, by somebody with a neat hand
  canvas.letters(['####', '#...', '###.', '#...', '####'], { '#': 'stone4' }, 32, 48);
  // Two lamps to see by. They used to be kinder.
  for (const [x, y] of [[20, 15], [50, 14]] as const) {
    canvas.rect(x - 1, y + 5, 4, 8, 'stone0').ellipse(x, y, 7.4, 7.4, 'ink').ellipse(x, y, 6.4, 6.4, 'bark2').ellipse(x, y, 5, 5, plates > 1 ? 'fire4' : 'fire2').rect(x - 3, y - 1, 3, 4, 'ink').set(x + 2, y - 3, 'stone4');
  }
  canvas.line(12, 7, 27, 11, 'ink').line(12, 8, 27, 12, 'ink').line(43, 11, 58, 6, 'ink').line(43, 12, 58, 7, 'ink');
  // Tracks
  canvas.rect(18, 77, 122, 15, 'ink').rect(20, 78, 118, 13, 'stone0');
  for (let x = 20; x < 136; x += 6) canvas.rect(x, 77, 4, 3, 'stone2').rect(x, 89, 4, 3, 'stone2').rect(x + 4, 77, 1, 15, 'ink');
  for (const x of [32, 56, 80, 104, 126]) canvas.ellipse(x, 85, 5, 5, 'ink').ellipse(x, 85, 4, 4, 'stone1').ellipse(x, 85, 1.6, 1.6, 'fire3');
  return canvas;
};

/** Everything that lives, or has begun to live, in the mines of Dunmarrow. */
export function buildMineEnemies(): Record<string, Canvas> {
  return {
    'lamp-bug': lampBug(),
    grumblestone: grumblestone(),
    'overtime-mole': overtimeMole(),
    runaway: runaway(),
    firedamp: firedamp(),
    tallyman: tallyman(),
    ironmaw: ironmaw(4),
    'ironmaw-3': ironmaw(3),
    'ironmaw-2': ironmaw(2),
    'ironmaw-1': ironmaw(1),
    'ironmaw-0': ironmaw(0),
  };
}
