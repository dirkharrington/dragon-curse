import { Canvas, noise } from './canvas';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt, type Ball } from './sculpt';

/** A mountain that stands above the others. */
const greatPeak = (): Canvas => {
  const canvas = new Canvas(50, 46);
  const rise = (cx: number, top: number, half: number, seed: number): void => {
    canvas.paint((x, y, current) => {
      if (y < top || y > 44) return current;
      const down = (y - top) / (44 - top);
      const across = x + 0.5 - cx;
      const wide = half * down ** 0.9 + 0.6 + (noise(0, y >> 1, seed) - 0.5) * 2;
      if (Math.abs(across) > wide) return current;
      if (Math.abs(across) > wide - 1) return 'ink';
      const ridge = Math.sin(y * 0.42 + seed) * 2.4 + down * 3;
      const gully = Math.sin(x * 0.9 + y * 0.35 + seed) > 0.72;
      const snow = down < 0.36 + (noise(x >> 1, 0, seed + 1) - 0.5) * 0.24 + (gully ? 0.12 : 0);
      if (across < ridge) return snow ? 'stone4' : gully ? 'stone1' : 'stone2';
      return snow ? (gully ? 'stone2' : 'stone3') : gully ? 'dusk' : 'stone0';
    });
  };
  rise(37, 17, 13, 171);
  rise(13, 14, 13, 172);
  rise(25, 1, 20, 173);
  return canvas;
};

/** A handful of roofs round a chimney: Hearthmere, seen from the road. */
const villageFar = (): Canvas => {
  const canvas = new Canvas(48, 40);
  const hut = (x: number, y: number, wide: number, roof: readonly [Colour, Colour, Colour]): void => {
    canvas.box(x, y + 6, wide, 9, 'bark4', 'bark1').rect(x + 1, y + 7, wide - 2, 1, 'bark2');
    canvas.polygon([[x - 1, y + 7], [x + 2, y], [x + wide - 2, y], [x + wide + 1, y + 7]], roof[1]);
    canvas.rect(x + 2, y, wide - 4, 1, roof[2]).rect(x - 1, y + 6, wide + 2, 1, roof[0]).rect(x + 1, y + 3, wide - 2, 1, roof[0]);
    canvas.rect(x + 3, y + 10, 2, 3, 'fire4');
  };
  hut(4, 10, 13, ['bark1', 'bark3', 'bark4']);
  hut(30, 9, 13, ['sky0', 'sky1', 'sky2']);
  hut(17, 4, 15, ['stone0', 'stone1', 'stone2']);
  canvas.rect(27, 0, 3, 6, 'stone1').rect(27, 0, 3, 1, 'stone3');
  hut(3, 22, 12, ['fire0', 'fire1', 'fire2']);
  hut(32, 23, 13, ['bark1', 'bark3', 'bark4']);
  canvas.outline('ink');
  // The road runs in between the last two.
  return canvas.rect(19, 24, 10, 15, 'bark3').rect(19, 24, 1, 15, 'bark2').rect(28, 24, 1, 15, 'bark2').rect(22, 30, 2, 1, 'bark4');
};

/** Walls, towers and blue roofs on a hill: the capital, seen from the road. */
const capitalFar = (): Canvas => {
  const canvas = new Canvas(80, 72);
  const stones = (x: number, y: number, wide: number, tall: number): void => {
    canvas.rect(x, y, wide, tall, 'stone3').rect(x, y, 1, tall, 'stone4').rect(x + wide - Math.ceil(wide / 3), y, Math.ceil(wide / 3), tall, 'stone2');
    for (let row = y + 3; row < y + tall; row += 4) canvas.rect(x + (row % 8 < 4 ? 1 : 3), row, 2, 1, 'stone1');
  };
  const tower = (x: number, y: number, wide: number, tall: number, spire: number): void => {
    stones(x, y, wide, tall);
    const middle = x + wide / 2;
    canvas.polygon([[x - 1, y], [middle, y - spire], [x + wide + 1, y]], 'sky1').polygon([[middle, y - spire], [x + wide + 1, y], [middle, y]], 'sky0');
    canvas.rect(x - 1, y - 1, wide + 2, 1, 'sky0').rect(Math.floor(middle) - 1, y + 4, 2, 4, 'fire4');
  };
  tower(16, 30, 9, 24, 14);
  tower(55, 30, 9, 24, 14);
  stones(23, 34, 34, 24);
  tower(33, 20, 14, 30, 18);
  canvas.rect(39, 2, 1, 5, 'bark1').rect(40, 2, 5, 3, 'fire2').rect(40, 2, 5, 1, 'fire3');
  for (const x of [26, 49]) canvas.rect(x, 40, 3, 5, 'fire4').rect(x, 40, 3, 1, 'fire3');
  // Roofs of the town, and the wall around it
  for (const [x, y, roof] of [[5, 46, 'fire1'], [14, 50, 'bark3'], [24, 48, 'fire1'], [47, 48, 'plum1'], [57, 50, 'fire1'], [67, 46, 'bark3']] as const) {
    canvas.rect(x, y + 4, 8, 6, 'bark4').polygon([[x - 1, y + 5], [x + 2, y], [x + 7, y], [x + 10, y + 5]], roof);
  }
  canvas.rect(1, 57, 78, 13, 'stone2').rect(1, 57, 78, 1, 'stone4').rect(1, 69, 78, 1, 'stone0');
  for (let x = 2; x < 78; x += 6) canvas.rect(x, 54, 3, 3, 'stone3').rect(x + 2, 54, 1, 3, 'stone1');
  for (let y = 60; y < 69; y += 4) for (let x = 3 + (y % 8); x < 78; x += 8) canvas.rect(x, y, 4, 1, 'stone1');
  for (const x of [30, 44]) canvas.rect(x, 50, 7, 20, 'stone3').rect(x + 5, 50, 2, 20, 'stone1').rect(x, 50, 7, 1, 'stone4');
  canvas.rect(37, 59, 7, 11, 'ink').rect(38, 58, 5, 1, 'ink').rect(38, 66, 5, 4, 'bark3');
  return canvas.outline('ink');
};

/** What a dragon leaves of a bridge. Drawn over the planks of a whole one. */
const burnedBridge = (): Canvas => {
  const canvas = new Canvas(48, 18);
  canvas.paint((x, y) => {
    // The river shows where the planks used to be.
    const left = 13 + Math.floor(noise(0, y, 180) * 6);
    const right = 36 - Math.floor(noise(1, y, 180) * 6);
    if (x < left || x > right) return null;
    if (x === left || x === right) return 'ink';
    const wave = (x + (y >> 2) * 7) % 16;
    return y % 4 === 1 && wave < 5 ? 'sky2' : 'sky1';
  });
  for (const [x, y, long] of [[10, 3, 7], [9, 8, 9], [11, 13, 6], [32, 4, 7], [31, 9, 8], [33, 14, 5]] as const) {
    canvas.rect(x, y, long, 2, 'bark0').rect(x, y, long, 1, 'dusk').set(x < 20 ? x + long - 1 : x, y, 'fire1');
  }
  // Two posts still stand in the water.
  for (const x of [21, 27]) canvas.rect(x, 5, 2, 8, 'ink').rect(x, 5, 1, 7, 'bark0').set(x - 1, 13, 'sky3').set(x + 2, 13, 'sky3');
  return canvas;
};

/** New planks across the gap, still yellow. */
const mendedBridge = (): Canvas =>
  new Canvas(48, 16).paint((x, y) => {
    if (y < 2 || y > 13) return y === 0 || y === 14 ? 'bark4' : 'bark1';
    if (x % 6 === 5) return 'bark1';
    if (x % 6 === 0) return 'stone4';
    return noise(x, y, 181) > 0.9 ? 'bark3' : 'bark4';
  });

const charredTree = (): Canvas =>
  sculpt(26, 36, [
    { ramp: ['ink', 'ink', 'dusk', 'bark0'], balls: limb([13, 34, 0, 4], [12, 22, 0, 2.8], [14, 10, 0, 1.6], [12, 3, 0, 0.8]), rough: 0.3 },
    { ramp: ['ink', 'dusk', 'bark0'], balls: limb([12, 22, 1, 2], [5, 14, 1, 1.4], [3, 7, 1, 0.8]), rough: 0.3 },
    { ramp: ['ink', 'dusk', 'bark0'], balls: limb([13, 16, 1, 1.8], [20, 11, 1, 1.3], [23, 5, 1, 0.7]), rough: 0.3 },
  ]).outline('ink').set(12, 28, 'fire2').set(13, 27, 'fire3').set(14, 19, 'fire1');

const scarecrow = (): Canvas => {
  const straw: Ramp = RAMPS.straw;
  return sculpt(28, 36, [
    { ramp: RAMPS.wood, balls: limb([14, 35, -2, 1.6], [14, 8, -2, 1.4]) },
    { ramp: straw, balls: [...limb([3, 17, 1, 1.8], [25, 17, 1, 1.8]), { x: 2, y: 19, z: 1, r: 2.2 }, { x: 26, y: 19, z: 1, r: 2.2 }], rough: 0.5 },
    { ramp: ['bark0', 'fire0', 'fire1', 'fire2'], balls: [...limb([14, 18, 3, 5], [14, 25, 3, 5.4]), ...limb([7, 17, 2, 2.8], [21, 17, 2, 2.8])], rough: 0.2 },
    { ramp: ['bark2', 'bark3', 'bark4', 'stone4'], balls: [{ x: 14, y: 10, z: 4, r: 4.6 }], rough: 0.2 },
    { ramp: ['bark0', 'bark1', 'bark2'], balls: [...limb([8, 7, 6, 1.4], [20, 7, 6, 1.4]), ...limb([14, 6, 6, 3], [15, 2, 6, 1.6])], rough: 0.2 },
  ]).outline('ink').rect(11, 10, 2, 1, 'ink').rect(15, 10, 2, 1, 'ink').line(11, 13, 17, 13, 'bark1');
};

/** Nine years on the gate, and this was the worst of it. */
const goose = (): Canvas => {
  const feathers: Ramp = ['stone2', 'stone3', 'stone4', 'stone4'];
  const canvas = sculpt(34, 36, [
    { ramp: ['fire1', 'fire2', 'fire3'], balls: [...limb([14, 28, 1, 1.4], [14, 33, 1, 1.2], [11, 34, 2, 1.2]), ...limb([20, 28, -1, 1.4], [21, 33, -1, 1.2], [18, 34, 0, 1.2])] },
    { ramp: feathers, balls: limb([13, 21, 0, 7], [19, 21, 0, 8.4], [27, 18, -1, 4.6], [31, 14, -1, 1.8]), rough: 0.1 },
    { ramp: ['stone1', 'stone2', 'stone3', 'stone4'], balls: limb([16, 20, 6, 4.6], [24, 21, 4, 3.4], [29, 19, 3, 1.4]), rough: 0.18 },
    { ramp: feathers, balls: limb([11, 17, 3, 4], [9, 10, 4, 2.8], [9, 6, 5, 3.4]), rough: 0.08 },
    { ramp: ['fire1', 'fire2', 'fire3', 'fire4'], balls: limb([6, 6, 6, 1.8], [2, 7, 6, 1.1]) },
  ]).outline('ink');
  // It has already made up its mind about you.
  return canvas.rect(8, 4, 2, 2, 'ink').line(6, 2, 10, 4, 'ink').line(20, 22, 28, 21, 'stone1').line(18, 24, 25, 24, 'stone1');
};

/** A ring of twigs with something warm in the middle. */
const nest = (glows: boolean): Canvas => {
  const canvas = new Canvas(24, 18);
  const ring: Ball[] = Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2;
    return { x: 12 + Math.cos(angle) * 8, y: 10 + Math.sin(angle) * 4.6, z: Math.sin(angle) * 4, r: 2.8 };
  });
  canvas.draw(sculpt(24, 18, [{ ramp: RAMPS.wood, balls: ring, rough: 0.7 }]).outline('ink'), 0, 0).ellipse(12, 9.4, 5.4, 2.6, 'bark0');
  if (glows) canvas.ellipse(12, 9, 3, 2, 'fire2').ellipse(12, 8.6, 2, 1.4, 'fire4').set(11, 8, 'stone4');
  return canvas;
};

/** White flowers that only open where nobody walks. */
const graveFlowers = (): Canvas => {
  const canvas = new Canvas(16, 18);
  for (const [x, y] of [[4, 5], [8, 3], [12, 6], [6, 9], [10, 9]] as const) {
    canvas.line(x, y + 1, 8, 16, 'leaf1').set(x - 1, y, 'stone4').set(x + 1, y, 'stone4').set(x, y - 1, 'stone4').set(x, y + 1, 'stone3').set(x, y, 'fire4');
  }
  return canvas.rect(6, 13, 5, 2, 'sky2').set(5, 15, 'sky2').set(11, 15, 'sky1');
};

/** A milestone at the side of the road. */
const milestone = (): Canvas =>
  sculpt(16, 18, [{ ramp: RAMPS.stone, balls: limb([8, 13, 0, 5], [8, 7, 0, 4.6]), rough: 0.12, glow: -0.1 }])
    .outline('ink')
    .rect(6, 6, 1, 4, 'stone0')
    .rect(8, 6, 1, 4, 'stone0')
    .rect(10, 6, 1, 4, 'stone0');

/** Things that stand on the world map, by the name of their prop. */
export function buildValeProps(): Record<string, Canvas> {
  return {
    'great-peak': greatPeak(),
    'village-far': villageFar(),
    'capital-far': capitalFar(),
    'burned-bridge': burnedBridge(),
    'mended-bridge': mendedBridge(),
    'charred-tree': charredTree(),
    scarecrow: scarecrow(),
    goose: goose(),
    nest: nest(false),
    'nest-ember': nest(true),
    'grave-flowers': graveFlowers(),
    milestone: milestone(),
  };
}
