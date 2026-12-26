import { Canvas, noise } from './canvas';
import { CREAM, eye, toes } from './creatureKit';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt } from './sculpt';

const COAT: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
const COAT_FAR: Ramp = ['ink', 'dusk', 'stone0', 'stone1'];

/** A wolf that has slept in hedges for so long that they have grown on. */
const hedgeWolf = (): Canvas => {
  const [width, height] = [78, 60] as const;
  const canvas = new Canvas(width, height);
  // Thorns along the back
  for (let index = 0; index < 13; index += 1) {
    const x = 24 + index * 3.4;
    const y = 19 - Math.sin((index / 12) * Math.PI) * 5 + index * 0.5;
    const tall = 7 + noise(index, 0, 250) * 6;
    canvas.polygon([[x - 3, y + 7], [x + 2, y - tall], [x + 4, y + 7]], index % 2 === 0 ? 'leaf1' : 'leaf0');
    canvas.line(x - 1, y + 3, x + 2, y - tall, 'leaf2').set(Math.round(x + 2), Math.round(y - tall), 'bark3');
  }
  canvas.outline('ink');
  const body = sculpt(width, height, [
    { ramp: COAT, balls: limb([60, 27, -8, 5], [69, 22, -8, 4.6], [74, 14, -8, 3], [76, 8, -8, 1.2]), rough: 0.4 },
    { ramp: COAT_FAR, balls: limb([28, 36, -12, 5], [24, 46, -12, 3], [25, 55, -12, 2.4]) },
    { ramp: COAT_FAR, balls: limb([58, 36, -12, 6], [63, 45, -12, 3], [60, 55, -12, 2.4]) },
    { ramp: COAT, balls: limb([28, 28, 0, 12], [42, 27, 0, 12], [56, 28, 0, 10.4]), rough: 0.34 },
    // A ruff of leaves round the neck
    { ramp: ['ink', 'leaf0', 'leaf1', 'leaf2', 'leaf3'], balls: Array.from({ length: 11 }, (_, i) => ({ x: 24 + Math.sin(i * 0.9) * 5, y: 14 + i * 2.2, z: 11 + Math.cos(i) * 2, r: 4.4 })), rough: 0.5 },
    // Head held low
    { ramp: COAT, balls: limb([20, 23, 12, 8], [13, 26, 14, 5.4], [5, 29, 15, 3.4]), rough: 0.24, glow: 0.05 },
    { ramp: COAT, balls: limb([16, 31, 9, 4], [8, 34, 10, 2.4]), rough: 0.2, glow: -0.1 },
    { ramp: COAT, balls: [...limb([22, 16, 14, 3.4], [21, 7, 12, 1]), ...limb([17, 16, 10, 3], [14, 8, 8, 1])], rough: 0.2 },
    // Near legs
    { ramp: COAT, balls: limb([32, 34, 11, 6], [30, 45, 12, 3.4], [32, 55, 12, 2.8]), rough: 0.3, glow: 0.05 },
    { ramp: COAT, balls: limb([58, 33, 11, 7.4], [64, 44, 12, 3.6], [60, 55, 12, 2.8]), rough: 0.3, glow: 0.05 },
    toes(CREAM, 28, 56, 14),
    toes(CREAM, 56, 56, 14),
  ]);
  canvas.draw(body.outline('ink'), 0, 0);
  for (const [x, y] of [[36, 20], [44, 17], [52, 21], [40, 26], [62, 25]] as const) canvas.rect(x, y, 2, 1, 'leaf3').set(x + 1, y + 1, 'leaf1');
  canvas.ellipse(2.6, 28, 1.8, 1.5, 'ink').line(6, 32, 15, 32, 'ink');
  for (const x of [7, 10, 13]) canvas.rect(x, 32, 1, 2, 'stone4');
  return eye(canvas, 14, 22, 'fire4').line(12, 20, 18, 22, 'ink');
};

/** It took over a toll gate and has been charging ever since. */
const tollGoat = (): Canvas => {
  const wool: Ramp = ['bark1', 'bark3', 'bark4', 'stone4', 'stone4'];
  const horn: Ramp = ['bark0', 'bark1', 'bark2', 'bark3'];
  const canvas = sculpt(76, 64, [
    { ramp: ['ink', 'bark0', 'bark1'], balls: [...limb([32, 42, -12, 4], [31, 52, -12, 2.8], [30, 60, -12, 2.4]), ...limb([60, 42, -12, 4], [61, 52, -12, 2.8], [60, 60, -12, 2.4])] },
    { ramp: wool, balls: limb([32, 34, 0, 13], [44, 32, 0, 14], [56, 34, 0, 12]), rough: 0.36 },
    { ramp: wool, balls: limb([66, 28, 0, 4], [71, 24, 0, 2.6]), rough: 0.4 },
    { ramp: ['ink', 'bark0', 'bark1', 'bark2'], balls: [...limb([34, 42, 12, 4.4], [33, 53, 12, 3], [32, 60, 12, 2.8]), ...limb([56, 42, 12, 4.4], [58, 53, 12, 3], [57, 60, 12, 2.8])] },
    // Head, beard and horns
    { ramp: wool, balls: limb([26, 28, 10, 8.4], [18, 26, 13, 7], [9, 31, 14, 4.4]), rough: 0.18 },
    { ramp: ['bark2', 'bark4', 'stone4'], balls: limb([12, 36, 13, 3], [12, 42, 13, 2], [14, 47, 13, 0.8]), rough: 0.4 },
    { ramp: horn, balls: limb([20, 19, 16, 4], [27, 11, 17, 4], [36, 11, 18, 3.6], [40, 19, 19, 3], [35, 25, 20, 2.2], [31, 22, 20, 1.2]), rough: 0.3 },
    { ramp: horn, balls: limb([15, 19, 8, 3], [19, 10, 8, 3], [26, 6, 8, 2.4], [32, 8, 8, 1.4]), rough: 0.3, glow: -0.14 },
    { ramp: wool, balls: limb([25, 27, 17, 2.4], [32, 30, 17, 1.6]), glow: -0.1 },
  ]).outline('ink');
  // The rings of the horn
  for (const [x, y] of [[23, 15], [28, 10], [33, 9], [38, 13], [40, 18]] as const) canvas.line(x - 1, y - 2, x + 1, y + 2, 'bark0');
  canvas.ellipse(6, 31, 1.6, 1.4, 'skin0').line(5, 34, 11, 35, 'ink');
  canvas.rect(13, 24, 4, 3, 'fire4').rect(14, 25, 3, 1, 'ink').line(11, 21, 18, 23, 'ink');
  // Its sign of office
  const sign = new Canvas(76, 64).line(24, 36, 30, 40, 'bark2').line(42, 37, 38, 40, 'bark2').box(25, 40, 17, 10, 'bark3', 'bark1').rect(26, 41, 15, 1, 'bark4');
  sign.ellipse(30, 45, 2, 2, 'fire4').rect(34, 43, 5, 1, 'bark0').rect(34, 45, 4, 1, 'bark0').rect(34, 47, 5, 1, 'bark0');
  return canvas.draw(sign.outline('ink'), 0, 0);
};

/** Feathers spread like fingers. */
const pinions = (canvas: Canvas, root: readonly [number, number], tips: readonly (readonly [number, number])[], ramp: readonly [Colour, Colour, Colour]): void => {
  tips.forEach(([x, y], index) => {
    const [dx, dy] = [x - root[0], y - root[1]];
    const long = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / long) * 3.4, (dx / long) * 3.4];
    canvas.polygon(
      [[root[0] + nx, root[1] + ny], [root[0] + dx * 0.8 + nx, root[1] + dy * 0.8 + ny], [x, y], [root[0] + dx * 0.8 - nx, root[1] + dy * 0.8 - ny], [root[0] - nx, root[1] - ny]],
      index % 2 === 0 ? ramp[0] : ramp[1],
    );
    canvas.line(root[0], root[1], x, y, ramp[2]);
  });
};

/** Where it lands, it rains. */
const stormcrow = (): Canvas => {
  const [width, height] = [84, 62] as const;
  const canvas = new Canvas(width, height);
  pinions(canvas, [34, 28], [[4, 6], [2, 16], [5, 26], [12, 34]], ['dusk', 'ink', 'sky0']);
  pinions(canvas, [50, 28], [[80, 4], [82, 15], [79, 26], [72, 35]], ['sky0', 'dusk', 'sky1']);
  pinions(canvas, [44, 40], [[52, 60], [46, 61], [58, 56]], ['dusk', 'ink', 'sky0']);
  canvas.outline('ink');
  const down: Ramp = ['ink', 'dusk', 'sky0', 'sky0', 'sky1'];
  const body = sculpt(width, height, [
    { ramp: down, balls: [...limb([38, 26, 0, 6], [26, 18, 0, 5], [14, 13, 0, 3]), ...limb([48, 26, 0, 6], [60, 18, 0, 5], [72, 11, 0, 3])], rough: 0.3 },
    { ramp: down, balls: limb([42, 24, 4, 9], [43, 34, 4, 10], [44, 42, 2, 6]), rough: 0.34 },
    { ramp: down, balls: [{ x: 38, y: 16, z: 10, r: 8 }], rough: 0.24, glow: 0.05 },
    { ramp: ['bark0', 'stone0', 'stone1', 'stone2'], balls: [...limb([32, 16, 14, 3.4], [23, 20, 14, 1.8], [19, 24, 14, 0.8]), ...limb([32, 20, 12, 2], [25, 23, 12, 1])] },
    { ramp: ['bark1', 'bark2', 'bark3'], balls: [...limb([39, 46, 6, 1.6], [38, 53, 6, 1.4]), ...limb([47, 46, 6, 1.6], [48, 53, 6, 1.4])] },
    toes(['bark1', 'bark2', 'bark3'], 34, 54, 8),
    toes(['bark1', 'bark2', 'bark3'], 44, 54, 8),
  ]);
  canvas.draw(body.outline('ink'), 0, 0);
  eye(canvas, 34, 13, 'sky3');
  // Sparks leap between the feathers
  for (const corners of [[[12, 40], [16, 44], [14, 46], [19, 52]], [[68, 40], [64, 45], [67, 47], [62, 54]], [[62, 6], [66, 9], [63, 11], [67, 15]]] as const) {
    corners.slice(1).forEach(([x, y], index) => {
      const [fx, fy] = corners[index] as readonly [number, number];
      canvas.line(fx + 1, fy, x + 1, y, 'fire4').line(fx, fy, x, y, 'stone4');
    });
  }
  return canvas;
};

/** Somebody hung it up to frighten crows. It has set its sights higher. */
const strawman = (): Canvas => {
  const cloth: Ramp = ['bark0', 'fire0', 'fire1', 'fire2'];
  const patch: Ramp = ['sky0', 'sky1', 'sky2'];
  const canvas = new Canvas(68, 72);
  // Straw sticks out of every seam
  const tuft = (x: number, y: number, dx: number, dy: number, seed: number): void => {
    for (let index = 0; index < 9; index += 1) {
      const spread = (index - 4) * 0.22;
      const long = 7 + noise(index, seed, 260) * 5;
      const [ex, ey] = [x + (dx * Math.cos(spread) - dy * Math.sin(spread)) * long, y + (dx * Math.sin(spread) + dy * Math.cos(spread)) * long];
      canvas.line(x, y, Math.round(ex), Math.round(ey), (['fire4', 'bark4', 'bark3'] as const)[index % 3] as Colour);
    }
  };
  tuft(12, 37, -0.9, 0.5, 1);
  tuft(55, 28, 0.6, -0.8, 2);
  tuft(26, 60, -0.3, 1, 3);
  tuft(41, 60, 0.3, 1, 4);
  tuft(33, 28, 0, 1, 5);
  const body = sculpt(68, 72, [
    { ramp: RAMPS.wood, balls: limb([33, 70, -8, 2], [33, 30, -8, 2]) },
    { ramp: cloth, balls: limb([33, 36, 2, 10], [33, 46, 2, 10], [33, 53, 2, 9]), rough: 0.16 },
    { ramp: cloth, balls: limb([24, 34, 3, 5.4], [16, 36, 5, 4.4]), rough: 0.16 },
    { ramp: cloth, balls: limb([42, 34, 3, 5.4], [50, 32, 4, 4.6]), rough: 0.16, glow: -0.05 },
    { ramp: patch, balls: [{ x: 38, y: 47, z: 9, r: 4 }] },
    // The head is a sack
    { ramp: CREAM, balls: [{ x: 32, y: 19, z: 6, r: 10 }], rough: 0.16 },
    { ramp: RAMPS.wood, balls: Array.from({ length: 14 }, (_, i) => ({ x: 25 + i, y: 28 + Math.sin((i / 13) * Math.PI) * 1.6, z: 12, r: 1.4 })) },
    // Hat
    { ramp: ['ink', 'bark0', 'bark1', 'bark2'], balls: [...limb([16, 13, 8, 2.4], [32, 9, 14, 3.2], [49, 12, 8, 2.4]), ...limb([32, 9, 8, 6.4], [35, 5, 8, 3.4], [42, 3, 8, 1.4])], rough: 0.2 },
  ]);
  canvas.draw(body.outline('ink'), 0, 0);
  // Button eyes, and a smile that somebody sewed on crooked
  canvas.rect(25, 17, 5, 4, 'ink').rect(26, 18, 3, 2, 'fire3').set(27, 18, 'fire4').rect(35, 17, 5, 4, 'ink').rect(36, 18, 3, 2, 'fire3').set(37, 18, 'fire4');
  canvas.line(25, 24, 39, 25, 'bark0');
  for (const x of [26, 29, 32, 35, 38]) canvas.line(x, 23, x, 26, 'bark0');
  for (const [x, y] of [[35, 44], [40, 43], [42, 49], [36, 51]] as const) canvas.set(x, y, 'stone4');
  // The pitchfork
  const fork = new Canvas(68, 72).line(59, 68, 56, 14, 'bark3').line(60, 68, 57, 14, 'bark1');
  fork.rect(50, 13, 13, 2, 'stone1').rect(50, 3, 2, 11, 'stone2').rect(55, 1, 2, 13, 'stone3').rect(61, 3, 2, 11, 'stone2').set(50, 3, 'stone4').set(55, 1, 'stone4').set(61, 3, 'stone4');
  return canvas.draw(fork.outline('ink'), 0, 0);
};

/** Everything that lives beside the road through the Vale. */
export function buildRoadEnemies(): Record<string, Canvas> {
  return {
    'hedge-wolf': hedgeWolf(),
    'toll-goat': tollGoat(),
    stormcrow: stormcrow(),
    strawman: strawman(),
  };
}
