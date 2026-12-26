import { Canvas, dither, noise } from './canvas';
import { eye, STEEL, toes } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Ball, type Part } from './sculpt';

const SHELL: Ramp = ['fire0', 'fire1', 'fire2', 'fire3', 'bark4'];
const FEATHER: Ramp = ['stone1', 'stone2', 'stone3', 'stone4', 'stone4'];
const SLATE: Ramp = ['ink', 'stone0', 'stone1', 'stone2', 'stone3'];
const OILSKIN: Ramp = ['bark1', 'bark2', 'fire3', 'fire4', 'fire4'];
const WAX: Ramp = ['bark1', 'bark2', 'bark3', 'bark4', 'stone4'];
const KELP: Ramp = ['ink', 'leaf0', 'leaf1', 'leaf2'];
const PLANK: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];

/** It needs a new house every year. This year it found a helmet. */
const squatterCrab = (): Canvas => {
  const [width, height] = [74, 58] as const;
  const legs: readonly Part[] = [0, 1, 2].map((index) => ({
    ramp: SHELL,
    balls: [
      ...limb([30 + index * 7, 42, 0, 2.6], [22 + index * 9, 50 - index, 2, 2], [18 + index * 10, 56, 3, 1.2]),
      ...limb([46 + index * 4, 42, -2, 2.6], [58 + index * 3, 46 - index * 2, -1, 2], [62 + index * 4, 55 - index, 0, 1.2]),
    ],
  }));
  const canvas = sculpt(width, height, [
    ...legs,
    { ramp: STEEL, balls: [{ x: 45, y: 26, z: 0, r: 19 }, { x: 45, y: 33, z: 0, r: 18 }], rough: 0.08 },
    { ramp: ['bark1', 'bark3', 'fire4'], balls: limb([27, 38, 13, 2.2], [40, 42, 18, 2.2], [56, 40, 14, 2.2], [63, 35, 8, 2]) },
    { ramp: ['fire0', 'fire1', 'fire2', 'plum2'], balls: limb([40, 8, 4, 2.4], [50, 3, 4, 3.6], [61, 6, 3, 3.6], [68, 14, 2, 2.4]), rough: 0.5 },
    { ramp: SHELL, balls: limb([30, 44, 8, 7], [22, 42, 10, 6]), rough: 0.16 },
    { ramp: SHELL, balls: limb([22, 46, 12, 4], [12, 44, 14, 4], [8, 34, 14, 3.4]) },
    { ramp: SHELL, balls: [...limb([9, 32, 14, 6], [6, 24, 14, 5]), ...limb([13, 28, 13, 4], [15, 20, 13, 2.2])], rough: 0.12 },
  ]).outline('ink');
  canvas.line(9, 22, 11, 30, 'fire0').line(44, 9, 45, 24, 'stone1').rect(30, 28, 30, 1, 'ink');
  // Eyes on stalks, looking out from under the visor
  canvas.line(22, 40, 19, 32, 'fire1').line(28, 39, 27, 31, 'fire1');
  eye(canvas, 17, 29, 'fire4');
  return eye(canvas, 26, 28, 'fire4').set(22, 45, 'ink').set(25, 46, 'ink');
};

/** It fears nobody, and owes everybody a sandwich. */
const boldGull = (): Canvas => {
  const [width, height] = [84, 66] as const;
  const canvas = new Canvas(width, height);
  // The far wing, then the near one: long feathers with dark tips
  const wing = (points: readonly (readonly [number, number])[], tone: Colour): Canvas => {
    const one = new Canvas(width, height).polygon(points, tone);
    return one.paint((x, y, current) => {
      if (current === null) return null;
      if (x > 66 && y < 26) return 'ink';
      if (y > 32 - (x - 40) * 0.36) return Math.floor(x * 0.8 + y * 0.3) % 5 === 0 ? 'stone1' : 'stone3';
      return Math.floor(x * 0.7 + y * 0.4) % 5 === 0 ? 'stone1' : current;
    }).outline('ink');
  };
  canvas.draw(wing([[30, 30], [22, 12], [26, 2], [38, 10], [46, 28]], 'stone1'), 0, 0);
  const body = sculpt(width, height, [
    { ramp: FEATHER, balls: limb([26, 38, 0, 10], [40, 42, 0, 12], [56, 44, 0, 7], [68, 46, 0, 3]), rough: 0.12 },
    { ramp: FEATHER, balls: limb([26, 34, 3, 8], [20, 24, 5, 8.4]), rough: 0.1 },
    { ramp: ['bark2', 'fire3', 'fire4'], balls: [...limb([36, 52, 2, 1.6], [34, 62, 3, 1.4]), ...limb([45, 53, 1, 1.6], [46, 62, 2, 1.4])] },
    toes(['bark2', 'fire3', 'fire4'], 30, 62, 4),
    toes(['bark2', 'fire3', 'fire4'], 42, 62, 4),
  ]).outline('ink');
  canvas.draw(body, 0, 0).draw(wing([[34, 34], [46, 24], [62, 10], [82, 4], [76, 20], [62, 36], [46, 44]], 'stone2'), 0, 0);
  // A beak that has never been shut
  canvas.polygon([[14, 20], [1, 18], [2, 22], [13, 25]], 'fire4').polygon([[13, 26], [3, 31], [6, 33], [16, 29]], 'fire3').line(3, 23, 13, 25, 'fire1').line(2, 17, 14, 19, 'ink').line(5, 34, 16, 30, 'ink').rect(5, 25, 7, 3, 'fire0').set(4, 30, 'fire1');
  eye(canvas, 16, 18, 'fire4');
  return canvas.line(14, 15, 20, 17, 'ink');
};

/** A coat with nobody in it. That is the trouble with it. */
const oilskin = (): Canvas => {
  const [width, height] = [66, 86] as const;
  const canvas = sculpt(width, height, [
    { ramp: OILSKIN, balls: [...limb([33, 34, 0, 11], [33, 52, 0, 15], [33, 72, 0, 18])], rough: 0.1, glow: -0.1 },
    { ramp: OILSKIN, balls: limb([22, 32, 4, 7], [10, 40, 7, 6], [6, 54, 9, 5.4]), rough: 0.1, glow: -0.06 },
    { ramp: OILSKIN, balls: limb([44, 32, 4, 7], [57, 36, 6, 6], [59, 22, 8, 5.4]), rough: 0.1, glow: -0.06 },
    { ramp: OILSKIN, balls: [{ x: 33, y: 17, z: 5, r: 13 }, { x: 33, y: 26, z: 6, r: 11 }], rough: 0.08, glow: -0.04 },
  ]).outline('ink');
  // The hood is empty, but it looks at you
  canvas.ellipse(30, 19, 9, 11, 'bark1').ellipse(30, 19, 7.6, 9.6, 'ink').ellipse(30, 24, 5, 4, 'sky0');
  canvas.rect(25, 16, 3, 2, 'sky3').rect(32, 16, 3, 2, 'sky3').set(26, 16, 'stone4').set(33, 16, 'stone4');
  canvas.line(33, 38, 33, 86, 'bark1');
  for (const y of [44, 54, 64]) canvas.rect(35, y, 3, 3, 'bark0').set(35, y, 'bark3');
  // Water runs out of the sleeves, and out of everything else
  for (const [x, y, long] of [[4, 59, 14], [7, 58, 22], [10, 59, 9], [57, 15, 4], [61, 16, 9], [20, 82, 4], [30, 83, 3], [43, 82, 4]] as const) canvas.rect(x, y, 2, long, 'sky2').set(x, y + long, 'sky3').set(x, y + 2, 'stone4');
  canvas.ellipse(6, 58, 4, 2, 'ink').ellipse(60, 18, 4, 2, 'ink');
  canvas.paint((x, y, current) => (y > 79 + Math.abs(x - 33) * 0.2 ? null : current));
  return canvas.ellipse(33, 83, 21, 2.6, 'sky1').ellipse(33, 83, 14, 1.4, 'sky2').rect(24, 82, 9, 1, 'sky3');
};

/** It swam up the stairs. It would like to know what all the fuss is about. */
const lanternJelly = (): Canvas => {
  const [width, height] = [62, 78] as const;
  const canvas = new Canvas(width, height);
  for (const [index, x] of [12, 18, 24, 30, 36, 42, 49].entries()) {
    let from = x;
    for (let y = 32; y < 60 + ((index * 7) % 16); y += 1) {
      const to = Math.round(x + Math.sin(y / 5 + index * 1.3) * 3 + (x - 30) * (y - 32) * 0.006);
      canvas.rect(Math.min(from, to), y, 2, 1, index % 2 === 0 ? 'sky2' : 'plum2');
      from = to;
    }
    canvas.rect(from, 59 + ((index * 7) % 16), 2, 2, 'fire4');
  }
  canvas.outline('sky0');
  canvas.paint((x, y, current) => {
    const across = (x + 0.5 - 31) / 28;
    const up = (y + 0.5 - 34) / 31;
    const hem = 36 + Math.sin(x * 0.75) * 2.4;
    if (across ** 2 + up ** 2 > 1 || y > hem) return current;
    const far = Math.hypot(across, up);
    if (far > 0.94 || y > hem - 1.4) return 'sky0';
    // Something burns inside, and shows through
    const glow = 1 - Math.hypot((x - 31) / 13, (y - 24) / 13);
    if (glow > 0.55) return 'stone4';
    if (glow > 0.24) return 'fire4';
    if (glow > 0 && dither(x, y) > 0.5 - glow) return 'fire3';
    const rib = Math.abs(Math.sin(across * 7)) < 0.16;
    if (rib) return 'sky1';
    return across * 0.6 + up > -0.5 ? 'sky2' : 'sky3';
  });
  canvas.rect(17, 12, 5, 2, 'stone4').rect(14, 15, 3, 3, 'stone4');
  canvas.ellipse(24, 26, 2, 2.6, 'ink').ellipse(37, 26, 2, 2.6, 'ink').set(23, 25, 'stone4').set(36, 25, 'stone4');
  return canvas.line(28, 31, 33, 31, 'ink');
};

/** The end of a candle, on its way to become something more. */
const wickling = (): Canvas => {
  const [width, height] = [48, 70] as const;
  const canvas = new Canvas(width, height);
  canvas.paint((x, y) => (dither(x, y) > 0.42 + Math.hypot(x - 24, y - 13) / 30 ? 'fire3' : null));
  const body = sculpt(width, height, [
    { ramp: WAX, balls: [...limb([19, 58, 0, 3], [17, 66, 1, 2.6]), ...limb([29, 58, 0, 3], [32, 66, 1, 2.6])] },
    { ramp: WAX, balls: limb([24, 32, 0, 10], [24, 54, 0, 11.4]), rough: 0.1 },
    { ramp: WAX, balls: [...limb([15, 40, 5, 2.6], [6, 44, 7, 2.2], [3, 36, 8, 2]), ...limb([33, 40, 5, 2.6], [42, 38, 7, 2.2], [45, 29, 8, 2])] },
    { ramp: WAX, balls: [...limb([17, 28, 8, 2.4], [16, 38, 9, 2]), ...limb([27, 27, 9, 2.4], [28, 43, 10, 1.8]), ...limb([33, 28, 7, 2], [34, 35, 8, 1.6])], glow: 0.14 },
  ]).outline('ink');
  canvas.draw(body, 0, 0).rect(23, 18, 2, 6, 'ink');
  canvas.polygon([[24, 0], [31, 12], [27, 20], [20, 20], [17, 12]], 'fire2').polygon([[24, 5], [28, 13], [26, 19], [21, 19], [20, 12]], 'fire3').polygon([[24, 10], [26, 15], [25, 19], [22, 19], [22, 14]], 'fire4').set(24, 18, 'stone4');
  canvas.ellipse(20, 44, 2.4, 3, 'ink').ellipse(29, 44, 2.4, 3, 'ink').set(19, 43, 'fire4').set(28, 43, 'fire4');
  return canvas.polygon([[20, 51], [29, 51], [25, 56]], 'fire0').rect(22, 51, 1, 2, 'stone4').rect(26, 51, 1, 2, 'stone4');
};

/** It has eaten so many ships that it has begun to look like one. */
const timberShark = (): Canvas => {
  const [width, height] = [128, 78] as const;
  const canvas = sculpt(width, height, [
    { ramp: SLATE, balls: limb([20, 40, 0, 11], [44, 40, 0, 20], [72, 42, 0, 18], [98, 42, 0, 9], [112, 40, 0, 4]), rough: 0.08 },
    { ramp: SLATE, balls: limb([54, 24, 0, 8], [62, 10, 0, 4], [66, 3, 0, 1.6]) },
    { ramp: SLATE, balls: [...limb([110, 40, 0, 4.6], [118, 24, 0, 3.4], [125, 8, 0, 1.6]), ...limb([110, 42, 0, 4], [118, 54, 0, 2.6], [122, 62, 0, 1.4])] },
    { ramp: SLATE, balls: limb([58, 52, 14, 6], [68, 64, 16, 4.4], [78, 74, 16, 1.8]) },
  ]).outline('ink');
  // A pale belly
  canvas.paint((x, y, current) => (current !== null && current !== 'ink' && y > 47 + Math.abs(x - 56) * 0.03 && x < 100 && !(x > 52 && y > 54) ? (dither(x, y) > 0.7 ? 'stone2' : 'stone3') : current));
  // Planks, nailed on by the sea
  const plank = (corners: readonly (readonly [number, number])[], tone: Colour): void => {
    const one = new Canvas(width, height).polygon(corners, tone);
    one.paint((x, y, current) => (current === null ? null : noise(x >> 3, y, 760) > 0.76 ? 'bark1' : current)).outline('ink');
    canvas.draw(one, 0, 0);
  };
  plank([[46, 26], [88, 30], [87, 37], [45, 33]], 'bark3');
  plank([[62, 38], [102, 37], [102, 43], [63, 45]], 'bark2');
  plank([[74, 22], [82, 21], [92, 50], [84, 52]], 'bark3');
  for (const [x, y] of [[49, 29], [84, 33], [66, 41], [98, 40], [79, 25], [87, 47]] as const) canvas.set(x, y, 'stone3').set(x + 1, y, 'ink');
  // A broken mast with a rag on it, where a fin would do
  canvas.draw(sculpt(width, height, [{ ramp: PLANK, balls: limb([82, 27, 20, 2.6], [86, 4, 20, 2]) }]).outline('ink'), 0, 0).polygon([[87, 5], [106, 8], [99, 13], [104, 20], [86, 17]], 'stone3').line(87, 11, 101, 13, 'stone1');
  // Gills, an eye, and a mouth full of nails
  for (const x of [40, 44, 48]) canvas.line(x, 38, x - 2, 50, 'ink');
  canvas.polygon([[9, 42], [34, 46], [27, 56], [14, 54]], 'ink').polygon([[14, 47], [31, 49], [25, 54], [17, 53]], 'fire1');
  for (let x = 11; x < 33; x += 4) canvas.polygon([[x, 42 + (x - 9) * 0.16], [x + 3, 42 + (x - 6) * 0.16], [x + 1, 48 + (x - 9) * 0.1]], 'stone4').polygon([[x + 2, 55], [x + 5, 55], [x + 3, 50]], 'stone4');
  eye(canvas, 22, 32, 'fire2');
  return canvas.line(18, 29, 28, 32, 'ink').line(18, 28, 27, 31, 'ink');
};

/** He went out for the others and did not come back, and then he did. */
const drownedKeeper = (): Canvas => {
  const [width, height] = [136, 124] as const;
  const middle = 70;
  const canvas = new Canvas(width, height);
  // The lantern in his hand gives a cold light.
  canvas.paint((x, y) => (dither(x, y) > 0.3 + Math.hypot(x - 17, y - 64) / 24 ? 'sky2' : null));
  const kelp: readonly Part[] = [[50, 54, 96], [58, 58, 108], [66, 60, 112], [74, 60, 108], [82, 57, 98], [88, 53, 88]].map(([x, top, foot], index) => ({
    ramp: KELP,
    balls: limb([x as number, top as number, 26, 4], [(x as number) + Math.sin(index) * 4, ((top as number) + (foot as number)) / 2, 27, 3], [(x as number) + Math.cos(index * 2) * 5, foot as number, 26, 1.4]),
    rough: 0.3,
  }));
  const COAT: Ramp = ['ink', 'sky0', 'stone0', 'bark2', 'fire3'];
  canvas.draw(
    sculpt(width, height, [
      { ramp: COAT, balls: [...limb([middle, 56, 0, 27], [middle, 84, 0, 32], [middle, 108, 0, 38])], rough: 0.2, glow: -0.05 },
      { ramp: COAT, balls: limb([48, 50, 8, 14], [28, 62, 14, 11], [20, 50, 18, 8]), rough: 0.18, glow: -0.02 },
      { ramp: COAT, balls: limb([92, 50, 8, 14], [114, 64, 14, 11], [118, 86, 18, 9]), rough: 0.18, glow: -0.02 },
      // Hands
      { ramp: ['sky0', 'sky1', 'sky2', 'sky3'], balls: [{ x: 17, y: 42, z: 22, r: 7 }, ...limb([114, 94, 20, 6], [118, 100, 21, 5])], rough: 0.14 },
      // A face under a sou'wester
      { ramp: ['sky0', 'sky1', 'sky2', 'sky3'], balls: [{ x: middle, y: 36, z: 16, r: 15 }], rough: 0.12 },
      { ramp: COAT, balls: [...limb([46, 28, 14, 5], [58, 20, 18, 9], [middle, 17, 18, 13], [84, 20, 18, 9], [96, 30, 14, 5])], rough: 0.14, glow: 0.04 },
      ...kelp,
    ]).outline('ink'),
    0,
    0,
  );
  // Eyes like two lamps that are not quite out
  canvas.ellipse(63, 36, 4.4, 3.6, 'ink').ellipse(78, 36, 4.4, 3.6, 'ink').rect(62, 35, 3, 2, 'stone4').rect(77, 35, 3, 2, 'stone4').rect(61, 34, 1, 4, 'sky3').rect(80, 34, 1, 4, 'sky3').line(56, 30, 67, 32, 'ink').line(74, 32, 85, 30, 'ink');
  canvas.polygon([[68, 40], [72, 40], [73, 46], [67, 46]], 'sky1').line(62, 51, 79, 51, 'ink');
  // Barnacles, buttons and a rope
  for (const [x, y, r] of [[46, 74, 3], [52, 80, 2], [96, 78, 3], [90, 70, 2], [104, 60, 2.4], [36, 62, 2], [100, 100, 3], [44, 104, 2.4]] as const) canvas.ellipse(x, y, r, r, 'stone3').ellipse(x, y, r * 0.5, r * 0.5, 'ink').set(Math.round(x) - 1, Math.round(y) - 2, 'stone4');
  for (const y of [92, 104, 114]) canvas.rect(middle + 10, y, 4, 4, 'bark0').set(middle + 10, y, 'fire4');
  // The lantern, with a flame that burns under water
  canvas.rect(15, 46, 2, 8, 'stone2').box(7, 54, 18, 22, 'sky1', 'ink').rect(9, 56, 14, 18, 'sky2').ellipse(16, 65, 4, 7, 'sky3').ellipse(16, 66, 2, 4, 'stone4').rect(6, 53, 20, 2, 'stone1').rect(6, 75, 20, 3, 'stone1').rect(6, 53, 20, 1, 'stone3').outline('ink');
  // The boat hook, taller than he is
  const hook = new Canvas(width, height).line(124, 30, 112, 122, 'bark2').line(125, 30, 113, 122, 'bark3').line(125, 30, 124, 14, 'stone2').line(126, 30, 125, 14, 'stone3').line(125, 15, 132, 9, 'stone3').line(132, 9, 134, 18, 'stone2').line(133, 9, 135, 18, 'stone3').outline('ink');
  canvas.draw(hook, 0, 0).draw(sculpt(width, height, [{ ramp: ['sky0', 'sky1', 'sky2', 'sky3'], balls: limb([111, 95, 0, 4], [120, 98, 0, 4]) }]).outline('ink'), 0, 0);
  return canvas;
};

/** Everything that was ever read, prayed or waited by, and then blown out. */
const tallowGhost = (): Canvas => {
  const [width, height] = [132, 120] as const;
  const canvas = new Canvas(width, height);
  const flames: readonly (readonly [x: number, y: number, r: number])[] = [[12, 30, 5], [30, 10, 5], [66, 10, 6], [102, 9, 5], [121, 32, 5], [8, 70, 4], [125, 72, 4]];
  canvas.paint((x, y) => {
    // No light reaches the edge of the picture, where it would be cut off.
    const near = flames.reduce((most, [fx, fy, r]) => Math.max(most, 1 - Math.hypot(x - fx, y - fy) / Math.min(r * 3, fx, fy, width - fx)), 0);
    return dither(x, y) < near * 0.8 ? 'sky2' : null;
  });
  const drips: Ball[] = [];
  for (const [index, x] of [40, 50, 60, 70, 80, 90].entries()) drips.push(...limb([x, 60 + (index % 3) * 4, 30, 3.4], [x + (index % 2), 78 + ((index * 11) % 20), 31, 2.2]));
  const arm = (hand: readonly [number, number], elbow: readonly [number, number], from: readonly [number, number]): Part => ({ ramp: WAX, balls: limb([from[0], from[1], 6, 8], [elbow[0], elbow[1], 10, 6], [hand[0], hand[1], 14, 5]), rough: 0.12 });
  canvas.draw(
    sculpt(width, height, [
      { ramp: WAX, balls: [...limb([66, 46, 0, 22], [66, 76, 0, 28], [66, 104, 0, 40])], rough: 0.14, glow: -0.08 },
      { ramp: WAX, balls: limb([24, 112, 4, 10], [66, 110, 6, 14], [108, 112, 4, 10]), rough: 0.14, glow: -0.04 },
      arm([12, 46], [24, 66], [48, 58]),
      arm([30, 26], [36, 44], [54, 46]),
      arm([102, 25], [96, 44], [78, 46]),
      arm([121, 48], [108, 66], [84, 58]),
      arm([8, 86], [28, 92], [44, 84]),
      arm([125, 88], [104, 92], [88, 84]),
      { ramp: WAX, balls: [{ x: 66, y: 36, z: 16, r: 18 }, { x: 66, y: 48, z: 18, r: 13 }], rough: 0.08 },
      { ramp: WAX, balls: drips, glow: 0.12 },
    ]).outline('ink'),
    0,
    0,
  );
  // A candle in every hand, and one where a crown would be
  for (const [x, y, r] of flames) {
    const foot = y + r * 3;
    canvas.box(x - 2, y + r, 5, foot - y - r + 3, 'stone4', 'ink').rect(x + 1, y + r + 1, 1, foot - y - r + 1, 'bark4');
    canvas.polygon([[x, y - r - 2], [x + r * 0.8, y + 1], [x + 2, y + r], [x - 2, y + r], [x - r * 0.8, y + 1]], 'sky1').ellipse(x + 0.5, y + 1, r * 0.55, r * 0.7, 'sky3').ellipse(x + 0.5, y + 2, r * 0.26, r * 0.4, 'stone4');
  }
  // It has no eyes, only the places where wicks have burned down
  canvas.ellipse(58, 36, 5, 6.4, 'ink').ellipse(75, 36, 5, 6.4, 'ink').rect(57, 37, 3, 3, 'sky2').rect(74, 37, 3, 3, 'sky2').set(58, 38, 'stone4').set(75, 38, 'stone4');
  canvas.ellipse(66, 52, 6, 5, 'ink').ellipse(66, 54, 4, 2, 'sky0');
  for (const x of [58, 64, 70]) canvas.rect(x, 47, 2, 5, 'bark4');
  return canvas;
};

/** Everything that fights on the coast, in the lighthouse and at sea, by the id of the enemy. */
export function buildCoastEnemies(): Record<string, Canvas> {
  return {
    'squatter-crab': squatterCrab(),
    'bold-gull': boldGull(),
    oilskin: oilskin(),
    'lantern-jelly': lanternJelly(),
    wickling: wickling(),
    'timber-shark': timberShark(),
    'drowned-keeper': drownedKeeper(),
    'tallow-ghost': tallowGhost(),
  };
}
