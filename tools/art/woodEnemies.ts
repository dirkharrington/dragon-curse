import { Canvas, noise } from './canvas';
import { CREAM, eye, toes } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Ball, type Part } from './sculpt';

const BARK: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];
const VINE: Ramp = ['ink', 'leaf0', 'leaf0', 'leaf1', 'leaf2'];
const MOSS: Ramp = ['ink', 'leaf0', 'leaf1', 'leaf2', 'leaf3'];
const BLOSSOM: Ramp = ['plum0', 'plum1', 'plum2', 'stone4'];

type Joint = readonly [x: number, y: number, z: number, r: number];

/** Thorns that stick out along a line of joints, left and right in turn. */
const prickles = (canvas: Canvas, joints: readonly Joint[], long: number, colour: Colour = 'bark4'): void => {
  joints.slice(1).forEach(([x, y, , r], index) => {
    const [fx, fy] = joints[index] as Joint;
    const far = Math.hypot(x - fx, y - fy);
    const [nx, ny] = [-(y - fy) / far, (x - fx) / far];
    for (let step = 1; step < far / 7; step += 1) {
      const t = (step * 7) / far;
      const side = (step + index) % 2 === 0 ? 1 : -1;
      const [px, py] = [fx + (x - fx) * t + nx * side * r, fy + (y - fy) * t + ny * side * r];
      canvas.line(Math.round(px), Math.round(py), Math.round(px + nx * side * long), Math.round(py + ny * side * long - 1), colour);
    }
  });
};

const flower = (x: number, y: number, z: number, r = 2.6): Part => ({
  ramp: BLOSSOM,
  balls: Array.from({ length: 5 }, (_, i) => ({ x: x + Math.cos(i * 1.257 - 1.57) * r, y: y + Math.sin(i * 1.257 - 1.57) * r, z, r: r * 0.8 })),
});

/** A cutting of something much larger, and already just as cross. */
const thornling = (): Canvas => {
  const [width, height] = [64, 62] as const;
  const arms: readonly (readonly Joint[])[] = [
    [[24, 36, 2, 5], [11, 30, 4, 3.6], [6, 17, 5, 2.4], [13, 9, 6, 1.2]],
    [[40, 36, 2, 5], [53, 32, 4, 3.6], [58, 20, 5, 2.4], [52, 10, 6, 1.2]],
    [[26, 46, 0, 5], [18, 55, 4, 3], [8, 58, 5, 1.4]],
    [[38, 46, 0, 5], [46, 55, 4, 3], [57, 57, 5, 1.4]],
    [[32, 48, 4, 5], [33, 58, 8, 2.4]],
  ];
  const canvas = new Canvas(width, height);
  for (const arm of arms) prickles(canvas, arm, 4);
  canvas.outline('ink');
  const body = sculpt(width, height, [
    ...arms.map((arm, index): Part => ({ ramp: index % 2 === 0 ? VINE : BARK, balls: limb(...arm), rough: 0.3 })),
    { ramp: MOSS, balls: [{ x: 32, y: 36, z: 4, r: 15 }, { x: 32, y: 26, z: 3, r: 10 }], rough: 0.46 },
    // Stems wound around the middle
    { ramp: BARK, balls: limb([18, 34, 14, 2.4], [28, 43, 18, 2.4], [46, 38, 14, 2.4]), rough: 0.2 },
    { ramp: BARK, balls: limb([20, 24, 10, 2], [32, 21, 14, 2], [45, 27, 11, 2]), rough: 0.2 },
    flower(33, 14, 14, 3.6),
  ]).outline('ink');
  canvas.draw(body, 0, 0).rect(32, 13, 3, 3, 'fire4');
  // Two eyes in the dark between the leaves, and a mouth full of thorns
  canvas.ellipse(26, 31, 4, 3, 'ink').ellipse(39, 31, 4, 3, 'ink').rect(25, 30, 3, 2, 'fire4').rect(38, 30, 3, 2, 'fire4').set(25, 30, 'stone4').set(38, 30, 'stone4');
  canvas.polygon([[25, 39], [41, 38], [36, 45], [29, 45]], 'ink');
  for (const x of [26, 29, 32, 35, 38]) canvas.rect(x, 38, 1, 3, 'stone4');
  return canvas;
};

/** It has pointed people the right way for sixty years. It has had enough. */
const waywardSign = (): Canvas => {
  const [width, height] = [72, 74] as const;
  const canvas = sculpt(width, height, [
    { ramp: BARK, balls: limb([36, 62, 0, 4], [35, 40, 0, 3.6], [36, 6, 0, 3.4]), rough: 0.2 },
    // Roots that have learned to walk
    { ramp: BARK, balls: [...limb([35, 58, 2, 4], [23, 62, 4, 3], [20, 71, 6, 2]), ...limb([37, 58, 2, 4], [49, 61, 4, 3], [54, 70, 6, 2]), ...limb([36, 60, 6, 3.4], [38, 71, 9, 2])], rough: 0.24 },
  ]).outline('ink');
  const board = (corners: readonly (readonly [number, number])[], tone: Colour, light: Colour): Canvas => {
    const plank = new Canvas(width, height).polygon(corners, tone);
    plank.paint((x, y, current) => (current === null ? null : noise(x >> 3, y, 510) > 0.82 ? 'bark2' : current));
    const [a, b] = corners as [readonly [number, number], readonly [number, number]];
    return plank.line(a[0], a[1] + 1, b[0], b[1] + 1, light).outline('ink');
  };
  canvas.draw(board([[8, 36], [50, 32], [51, 44], [9, 48], [2, 42]], 'bark3', 'bark4'), 0, 0);
  canvas.draw(board([[18, 12], [62, 16], [69, 24], [61, 31], [17, 28]], 'bark3', 'bark4'), 0, 0);
  canvas.draw(board([[30, 50], [58, 47], [64, 51], [59, 56], [31, 59]], 'bark2', 'bark3'), 0, 0);
  // A face where a name used to be
  canvas.ellipse(31, 20, 4, 3.6, 'ink').ellipse(48, 21, 4, 3.6, 'ink').rect(30, 19, 3, 3, 'fire3').rect(47, 20, 3, 3, 'fire3').set(31, 20, 'stone4').set(48, 21, 'stone4');
  canvas.line(25, 15, 35, 17, 'bark0').line(44, 18, 54, 16, 'bark0');
  // The middle board is its mouth
  canvas.line(12, 41, 46, 38, 'ink').line(12, 42, 46, 39, 'ink');
  for (const [x, y] of [[16, 41], [22, 40], [28, 40], [34, 39], [40, 39]] as const) canvas.polygon([[x - 2, y + 1], [x + 2, y + 1], [x, y + 5]], 'stone4');
  // Letters that have run
  for (const [x, y, long] of [[36, 52, 5], [43, 51, 3], [48, 51, 6], [37, 55, 8], [48, 54, 5]] as const) canvas.rect(x, y, long, 1, 'bark0');
  for (const [x, y] of [[34, 25], [37, 27], [40, 25]] as const) canvas.rect(x, y, 1, 2, 'bark1');
  return canvas;
};

/** It does not eat cloth. It eats words, and it prefers the long ones. */
const whisperMoth = (): Canvas => {
  const [width, height] = [88, 64] as const;
  const canvas = new Canvas(width, height);
  const wing = (mirror: boolean): void => {
    const x = (value: number): number => (mirror ? width - 1 - value : value);
    canvas.polygon([[x(42), 28], [x(30), 8], [x(8), 2], [x(1), 14], [x(8), 32], [x(28), 38]], 'plum1');
    canvas.polygon([[x(42), 32], [x(26), 36], [x(12), 46], [x(18), 60], [x(32), 58], [x(42), 42]], 'plum0');
  };
  wing(false);
  wing(true);
  canvas.paint((x, y, current) => {
    if (current === null) return null;
    const mx = x < width / 2 ? x : width - 1 - x;
    const isUpper = current === 'plum1';
    const [cx, cy] = isUpper ? [17, 17] : [25, 49];
    const ring = Math.hypot((mx - cx) * 1.05, y - cy);
    if (ring < 2.4) return 'stone4';
    if (ring < 4.4) return 'ink';
    if (ring < 6) return isUpper ? 'fire4' : 'fire3';
    const vein = Math.sin(Math.atan2(y - 31, mx - 43) * 26);
    if (vein > 0.9) return isUpper ? 'plum0' : 'dusk';
    // Rows of stolen writing
    const line = Math.floor((y + mx * 0.2) / 4);
    if (Math.floor(y + mx * 0.2) % 4 === 0 && mx < 38 && noise(mx, line, 511) > 0.42) return isUpper ? 'plum2' : 'plum1';
    return dustOn(mx, y) ? (isUpper ? 'plum2' : 'plum1') : current;
  });
  canvas.outline('ink');
  const fur: Ramp = ['bark1', 'bark3', 'bark4', 'stone4', 'stone4'];
  const body = sculpt(width, height, [
    { ramp: fur, balls: limb([44, 34, 0, 6.4], [44, 46, 0, 5], [44, 57, 0, 2.6]), rough: 0.5 },
    { ramp: fur, balls: [{ x: 44, y: 24, z: 4, r: 9.4 }], rough: 0.6 },
    { ramp: fur, balls: [{ x: 44, y: 15, z: 10, r: 6.4 }], rough: 0.4 },
    { ramp: ['bark0', 'bark1', 'bark2', 'bark3'], balls: [...limb([41, 10, 12, 1.4], [35, 3, 12, 1], [28, 1, 12, 0.8]), ...limb([47, 10, 12, 1.4], [53, 3, 12, 1], [60, 1, 12, 0.8])] },
  ]);
  canvas.draw(body.outline('ink'), 0, 0);
  eye(canvas, 38, 13, 'plum2');
  eye(canvas, 47, 13, 'plum2');
  // The last word it had, still hanging out of its mouth
  canvas.line(44, 19, 44, 23, 'ink').line(44, 23, 48, 25, 'ink');
  for (const [x, y] of [[50, 25], [53, 27], [57, 27], [60, 30], [64, 30]] as const) canvas.box(x, y, 3, 4, 'stone4', 'ink');
  return canvas;
};

const dustOn = (x: number, y: number): boolean => noise(x, y, 512) > 0.93;

/** Guards the oak that he fell from. He takes both very seriously. */
const acornKnight = (): Canvas => {
  const [width, height] = [66, 70] as const;
  const nut: Ramp = ['bark0', 'bark1', 'bark2', 'bark3', 'bark4'];
  const canvas = sculpt(width, height, [
    { ramp: BARK, balls: [...limb([28, 56, 0, 4], [25, 64, 3, 3.6]), ...limb([40, 56, 0, 4], [43, 64, 3, 3.6])], rough: 0.2 },
    // The nut, pointed at the lower end
    { ramp: nut, balls: limb([34, 34, 0, 17], [34, 42, 0, 15], [34, 53, 0, 7], [34, 59, 0, 2]), rough: 0.06, glow: 0.02 },
    // The cup is his helmet
    { ramp: ['ink', 'bark0', 'bark1', 'bark2', 'bark2'], balls: Array.from({ length: 21 }, (_, i): Ball => ({ x: 14 + i * 2, y: 24 - Math.sin((i / 20) * Math.PI) * 7, z: 10 + Math.sin((i / 20) * Math.PI) * 6, r: 6.4 })), rough: 0.6 },
    { ramp: ['ink', 'bark0', 'bark1', 'bark2', 'bark2'], balls: [{ x: 34, y: 16, z: 6, r: 12 }], rough: 0.6 },
    { ramp: BARK, balls: limb([34, 6, 8, 2.4], [38, 1, 8, 1.6]) },
    // Arms
    { ramp: BARK, balls: limb([50, 42, 8, 3.4], [57, 44, 12, 3]), rough: 0.2 },
    // The shield is an oak leaf
    { ramp: MOSS, balls: ([[14, 34, 5], [8, 40, 5], [19, 41, 6], [9, 49, 5], [18, 51, 6], [13, 58, 4]] as const).map(([x, y, r]) => ({ x, y, z: 18, r })), rough: 0.14, glow: 0.06 },
  ]).outline('ink');
  canvas.line(14, 30, 14, 62, 'leaf4').line(14, 42, 8, 38, 'leaf4').line(14, 42, 20, 38, 'leaf4').line(14, 52, 8, 48, 'leaf4').line(14, 52, 20, 48, 'leaf4');
  // Two eyes below the rim
  canvas.rect(27, 33, 5, 4, 'ink').rect(38, 33, 5, 4, 'ink').rect(28, 34, 3, 2, 'fire4').rect(39, 34, 3, 2, 'fire4').set(28, 34, 'stone4').set(39, 34, 'stone4').line(32, 42, 38, 42, 'bark0');
  // A lance made of the longest thorn he could find
  const lance = new Canvas(width, height).polygon([[56, 66], [59, 66], [60, 26], [57, 26]], 'bark2').polygon([[55, 27], [62, 27], [60, 4]], 'bark4').line(57, 26, 59, 7, 'stone4').rect(54, 27, 9, 2, 'fire2').polygon([[62, 29], [66, 27], [66, 34], [62, 33]], 'fire2');
  return canvas.draw(lance.outline('ink'), 0, 0).ellipse(58, 44, 3, 3, 'bark2').ellipse(57.5, 43, 1.8, 1.6, 'bark3');
};

/** It asks everyone the same question, and can never remember the answer. */
const hollowOwl = (): Canvas => {
  const [width, height] = [74, 74] as const;
  const plume: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3', 'bark4'];
  const canvas = sculpt(width, height, [
    { ramp: BARK, balls: limb([2, 66, 4, 4], [30, 68, 4, 4.6], [72, 63, 4, 3.4]), rough: 0.34 },
    { ramp: BARK, balls: limb([58, 64, 4, 3], [66, 54, 4, 1.8], [72, 50, 4, 1]), rough: 0.3 },
    // Tail and body
    { ramp: plume, balls: limb([38, 58, -4, 8], [42, 70, -4, 5]), rough: 0.4 },
    { ramp: plume, balls: limb([37, 30, 0, 19], [37, 46, 0, 18], [37, 56, 0, 12]), rough: 0.4 },
    { ramp: ['bark1', 'bark3', 'bark4', 'stone4'], balls: limb([37, 42, 12, 10], [37, 52, 11, 9]), rough: 0.5 },
    // Wings like shutters
    { ramp: plume, balls: limb([17, 32, 8, 7], [14, 46, 9, 7], [20, 60, 8, 3]), rough: 0.5, glow: -0.06 },
    { ramp: plume, balls: limb([57, 32, 8, 7], [60, 46, 9, 7], [54, 60, 8, 3]), rough: 0.5, glow: -0.1 },
    // Head with its two horns of feathers
    { ramp: plume, balls: [{ x: 37, y: 20, z: 8, r: 17 }], rough: 0.36, glow: 0.03 },
    { ramp: plume, balls: [...limb([24, 10, 14, 5], [16, 1, 12, 1.4]), ...limb([50, 10, 14, 5], [58, 1, 12, 1.4])], rough: 0.4 },
    { ramp: ['bark2', 'bark3', 'bark4', 'stone4'], balls: [{ x: 28, y: 20, z: 18, r: 9 }, { x: 46, y: 20, z: 18, r: 9 }], rough: 0.4 },
    { ramp: ['bark0', 'stone0', 'stone1', 'stone3'], balls: limb([37, 24, 28, 3], [37, 30, 28, 1]) },
    toes(CREAM, 28, 64, 16),
    toes(CREAM, 42, 64, 16),
  ]).outline('ink');
  // Where eyes should be there are holes, and something small looks out
  for (const [x, spark] of [[28, 1], [46, -1]] as const) {
    canvas.ellipse(x, 20, 6.4, 6.4, 'bark0').ellipse(x, 20.4, 5.4, 5.4, 'ink');
    canvas.rect(x + spark, 20, 2, 2, 'sky3').set(x + spark, 20, 'stone4').set(x - 3, 23, 'sky0').set(x + 2, 17, 'sky0');
  }
  // Rows of feathers
  for (let row = 0; row < 5; row += 1) {
    for (let index = 0; index < 4; index += 1) {
      const [x, y] = [30 + index * 4 + (row % 2) * 2, 39 + row * 4];
      canvas.set(x, y, 'bark2').set(x + 1, y + 1, 'bark1').set(x + 2, y, 'bark2');
    }
  }
  return canvas;
};

/** Slept through eleven winters in the same place. Things have grown on him. */
const mossBoar = (): Canvas => {
  const [width, height] = [88, 62] as const;
  const bristle: Ramp = ['ink', 'bark0', 'bark0', 'bark1', 'bark2', 'bark3'];
  const canvas = sculpt(width, height, [
    { ramp: ['ink', 'bark0', 'bark1'], balls: [...limb([34, 44, -12, 5], [32, 57, -12, 3]), ...limb([66, 44, -12, 5], [70, 57, -12, 3])] },
    { ramp: bristle, balls: limb([36, 34, 0, 16], [52, 32, 0, 16], [68, 35, 0, 13]), rough: 0.46 },
    { ramp: bristle, balls: limb([80, 32, 0, 2], [85, 27, 0, 1.4], [83, 22, 0, 1]) },
    // A meadow on his back
    { ramp: MOSS, balls: Array.from({ length: 16 }, (_, i): Ball => ({ x: 28 + i * 3.1, y: 22 - Math.sin((i / 15) * Math.PI) * 5 + (i > 11 ? (i - 11) * 1.6 : 0), z: 8, r: 6.4 })), rough: 0.6 },
    // Head
    { ramp: bristle, balls: limb([28, 34, 10, 12], [17, 39, 14, 9], [8, 43, 16, 6]), rough: 0.36, glow: 0.05 },
    { ramp: ['skin0', 'skin1', 'skin2'], balls: limb([5, 43, 19, 5], [4, 44, 20, 4.6]) },
    { ramp: bristle, balls: [...limb([28, 24, 16, 4.4], [32, 14, 15, 1.4]), ...limb([20, 25, 8, 4], [20, 16, 8, 1.4])], rough: 0.3 },
    { ramp: CREAM, balls: [...limb([12, 48, 22, 2.6], [8, 52, 24, 2.2], [5, 46, 26, 1.8], [6, 38, 26, 0.8]), ...limb([19, 48, 18, 2.2], [19, 52, 18, 1.8], [22, 46, 18, 1])] },
    { ramp: bristle, balls: [...limb([38, 44, 12, 6.4], [36, 57, 13, 3.6]), ...limb([64, 44, 12, 7], [66, 57, 13, 3.6])], rough: 0.4, glow: 0.03 },
  ]).outline('ink');
  canvas.rect(3, 42, 2, 2, 'ink').rect(6, 43, 1, 2, 'ink');
  canvas.rect(17, 33, 4, 3, 'ink').rect(18, 34, 2, 1, 'fire4').line(14, 31, 22, 33, 'ink');
  // Mushrooms, flowers, and one very small tree
  for (const [x, y] of [[36, 14], [41, 12], [63, 17]] as const) canvas.rect(x, y, 2, 4, 'bark4').ellipse(x + 1, y, 3, 2, 'fire2').set(x, y - 1, 'stone4').set(x + 2, y, 'stone4');
  const tree = new Canvas(width, height).rect(52, 6, 2, 9, 'bark2').ellipse(53, 5, 5, 4, 'leaf2').ellipse(52, 4, 3, 2, 'leaf3');
  canvas.draw(tree.outline('ink'), 0, 0);
  for (const [x, y] of [[46, 19], [58, 20], [70, 26], [30, 24]] as const) canvas.set(x, y, 'fire4').set(x + 1, y + 1, 'stone4');
  return canvas;
};

/** Mother Bramble, the oldest thing in Thornwood, with a letter burning in her heart. */
const motherBramble = (): Canvas => {
  const [width, height] = [132, 112] as const;
  const arms: readonly (readonly Joint[])[] = [
    [[48, 74, 4, 8], [26, 66, 6, 6.4], [12, 44, 8, 5], [18, 20, 10, 3.6], [32, 10, 12, 1.4]],
    [[84, 74, 4, 8], [106, 66, 6, 6.4], [120, 44, 8, 5], [114, 20, 10, 3.6], [100, 9, 12, 1.4]],
    [[46, 86, 8, 8], [24, 88, 12, 6], [8, 74, 14, 4.4], [4, 58, 16, 1.6]],
    [[86, 86, 8, 8], [108, 88, 12, 6], [124, 76, 14, 4.4], [128, 60, 16, 1.6]],
    [[44, 98, 10, 8], [22, 104, 14, 5], [6, 103, 16, 2]],
    [[88, 98, 10, 8], [110, 104, 14, 5], [126, 102, 16, 2]],
  ];
  const canvas = new Canvas(width, height);
  for (const arm of arms) prickles(canvas, arm, 6, 'stone4');
  canvas.outline('ink');
  const crown: Ball[] = Array.from({ length: 23 }, (_, i) => {
    const angle = Math.PI * (1.04 + (i / 22) * 0.92) - Math.PI * 0.0;
    return { x: 66 + Math.cos(angle) * 30, y: 40 + Math.sin(angle) * 27, z: 8 + (i % 3) * 2, r: 7.6 };
  });
  const body = sculpt(width, height, [
    ...arms.map((arm, index): Part => ({ ramp: index % 2 === 0 ? VINE : BARK, balls: limb(...arm), rough: 0.3, glow: index < 2 ? -0.04 : 0.02 })),
    // A dress of roots
    { ramp: BARK, balls: limb([66, 60, 0, 24], [66, 82, 0, 30], [66, 100, 0, 36]), rough: 0.3 },
    ...[36, 46, 56, 78, 88, 98].map((x, index): Part => ({ ramp: BARK, balls: limb([66 + (x - 66) * 0.5, 62, 18, 4], [x, 88, 22, 5], [x + (x - 66) * 0.24, 110, 24, 4]), rough: 0.26, glow: index % 2 === 0 ? 0.04 : -0.08 })),
    // Head
    { ramp: ['bark0', 'bark1', 'bark2', 'bark3', 'bark4'], balls: limb([66, 34, 14, 18], [66, 46, 15, 15], [66, 56, 14, 9]), rough: 0.16 },
    { ramp: MOSS, balls: crown, rough: 0.56 },
    { ramp: MOSS, balls: [...limb([38, 40, 16, 7], [36, 56, 16, 5], [38, 68, 16, 2]), ...limb([94, 40, 16, 7], [96, 56, 16, 5], [94, 68, 16, 2])], rough: 0.56 },
    // Nose and brows
    { ramp: ['bark1', 'bark2', 'bark3', 'bark4'], balls: limb([66, 36, 32, 2.6], [66, 45, 34, 3.4]) },
    { ramp: BARK, balls: [...limb([51, 32, 30, 2.6], [60, 36, 31, 2.4]), ...limb([81, 32, 30, 2.6], [72, 36, 31, 2.4])] },
    flower(44, 20, 24, 3.6),
    flower(57, 11, 26, 4),
    flower(75, 11, 26, 4),
    flower(88, 20, 24, 3.6),
  ]).outline('ink');
  canvas.draw(body, 0, 0);
  for (const [x, y] of [[43, 19], [56, 10], [74, 10], [87, 19]] as const) canvas.rect(x, y, 3, 3, 'fire4').set(x, y, 'stone4');
  // Lines of age in the wood of her face
  canvas.line(50, 48, 54, 54, 'bark1').line(82, 48, 78, 54, 'bark1').line(56, 27, 76, 27, 'bark1').line(59, 24, 73, 24, 'bark2');
  // Eyes that look at somebody who is not there
  for (const x of [56, 76]) canvas.ellipse(x, 39, 4.6, 3, 'ink').rect(x - 2, 38, 4, 3, 'fire2').rect(x - 1, 38, 2, 2, 'fire4').set(x, 42, 'fire3').set(x, 44, 'fire2');
  canvas.polygon([[57, 52], [75, 52], [71, 58], [61, 58]], 'ink').rect(60, 53, 2, 2, 'bark4').rect(66, 53, 2, 1, 'bark4').rect(71, 53, 2, 2, 'bark4');
  // The heartwood, split open, and the letter in it
  const heart = new Canvas(width, height).polygon([[66, 64], [79, 76], [76, 94], [66, 102], [56, 94], [53, 76]], 'fire0');
  heart.paint((x, y, current) => {
    if (current === null) return null;
    const far = Math.hypot((x - 66) * 1.3, y - 83);
    return far < 8 ? 'fire2' : far < 13 ? 'fire1' : 'fire0';
  });
  canvas.draw(heart.outline('ink'), 0, 0);
  canvas.rect(60, 75, 3, 13, 'fire4').rect(69, 75, 3, 13, 'fire4').rect(61, 87, 10, 3, 'fire4').rect(63, 89, 6, 2, 'fire3').rect(61, 76, 1, 11, 'stone4').rect(70, 76, 1, 11, 'stone4').rect(63, 88, 6, 1, 'stone4');
  for (let index = 0; index < 18; index += 1) {
    const [x, y] = [46 + Math.floor(noise(index, 0, 513) * 40), 60 + Math.floor(noise(index, 1, 513) * 26)];
    canvas.set(x, y, index % 3 === 0 ? 'fire4' : 'fire2');
  }
  return canvas;
};

/** Everything that lives in Thornwood, and the one who has lived there longest. */
export function buildWoodEnemies(): Record<string, Canvas> {
  return {
    thornling: thornling(),
    'wayward-sign': waywardSign(),
    'whisper-moth': whisperMoth(),
    'acorn-knight': acornKnight(),
    'hollow-owl': hollowOwl(),
    'moss-boar': mossBoar(),
    'mother-bramble': motherBramble(),
  };
}
