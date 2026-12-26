import { Canvas, dither, noise } from './canvas';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt, type Ball, type Part } from './sculpt';

const wood = RAMPS.wood;
const stone = RAMPS.stone;

/** Clumps of leaves spread over an oval. */
const foliage = (cx: number, cy: number, rx: number, ry: number, clumps: number, size: number, seed: number): Ball[] => {
  const balls: Ball[] = [{ x: cx, y: cy, z: 0, r: Math.min(rx, ry) }];
  for (let index = 0; index < clumps; index += 1) {
    const angle = (index / clumps) * Math.PI * 2 + noise(index, 1, seed);
    const far = 0.45 + noise(index, 2, seed) * 0.4;
    balls.push({
      x: cx + Math.cos(angle) * rx * far,
      y: cy + Math.sin(angle) * ry * far,
      z: 4 + noise(index, 3, seed) * 5,
      r: size * (0.8 + noise(index, 4, seed) * 0.5),
    });
  }
  return balls;
};

const oak = (): Canvas =>
  sculpt(38, 44, [
    { ramp: wood, balls: limb([19, 42, 0, 4.5], [19, 26, 0, 3]), rough: 0.2 },
    { ramp: wood, balls: limb([14, 43, 0, 2], [18, 38, 1, 2]) },
    { ramp: wood, balls: limb([24, 43, 0, 2], [20, 38, 1, 2]) },
    { ramp: ['leaf0', 'leaf1', 'leaf2', 'leaf2', 'leaf3'], balls: foliage(19, 17, 16, 14, 13, 6, 3), rough: 0.34 },
  ]).outline('ink');

const pine = (): Canvas => {
  const tier = (y: number, r: number): Part => ({
    ramp: RAMPS.pine,
    balls: Array.from({ length: 9 }, (_, index) => {
      const across = (index / 8) * 2 - 1;
      return { x: 11 + across * r, y: y + Math.abs(across) * 1.5, z: 5 - Math.abs(across) * 5, r: 3.4 - Math.abs(across) };
    }),
    rough: 0.3,
    glow: 0.12,
  });
  return sculpt(22, 38, [
    { ramp: wood, balls: limb([11, 36, 0, 2.4], [11, 28, 0, 2]) },
    tier(29, 8),
    tier(23, 6.6),
    tier(17, 5),
    tier(11, 3.4),
    { ramp: RAMPS.pine, balls: limb([11, 9, 4, 3], [11, 3, 4, 1]), rough: 0.3, glow: 0.15 },
  ]).outline('ink');
};

const bush = (): Canvas =>
  sculpt(18, 16, [
    { ramp: ['leaf0', 'leaf1', 'leaf2', 'leaf2', 'leaf3'], balls: foliage(9, 9, 7, 5.5, 8, 3.4, 9), rough: 0.35 },
  ]).outline('ink');

const rock = (): Canvas =>
  sculpt(18, 15, [
    {
      ramp: stone,
      balls: [
        { x: 9, y: 9, z: 0, r: 5.5 },
        { x: 5.5, y: 10, z: 1, r: 4 },
        { x: 12.5, y: 10, z: 1, r: 3.8 },
      ],
      rough: 0.18,
    },
  ]).outline('ink');

const cinders = (): Canvas =>
  sculpt(18, 14, [
    {
      ramp: ['ink', 'stone0', 'stone1', 'stone2'],
      balls: [
        { x: 9, y: 9, z: 0, r: 4.6 },
        { x: 4.6, y: 10, z: 1, r: 3 },
        { x: 13.4, y: 10, z: 1, r: 3 },
      ],
      rough: 0.5,
    },
  ])
    .outline('ink')
    .rect(8, 6, 3, 2, 'fire2')
    .set(9, 6, 'fire4')
    .set(12, 9, 'fire2')
    .set(5, 9, 'fire1');

const fence = (): Canvas =>
  new Canvas(16, 16)
    .box(0, 5, 16, 3, 'bark3', 'bark1')
    .box(0, 10, 16, 3, 'bark2', 'bark0')
    .rect(0, 5, 1, 3, 'bark3')
    .rect(15, 5, 1, 3, 'bark3')
    .rect(0, 10, 1, 3, 'bark2')
    .rect(15, 10, 1, 3, 'bark2')
    .box(6, 2, 4, 14, 'bark3', 'ink')
    .rect(7, 3, 2, 1, 'bark4')
    .rect(8, 5, 1, 10, 'bark2');

const fencePost = (): Canvas =>
  new Canvas(16, 18)
    .box(7, 0, 2, 18, 'bark1', 'bark1')
    .box(6, 3, 4, 14, 'bark3', 'ink')
    .rect(7, 4, 2, 1, 'bark4')
    .rect(8, 6, 1, 10, 'bark2');

const signpost = (): Canvas =>
  new Canvas(16, 20)
    .box(6, 9, 4, 11, 'bark2', 'ink')
    .box(0, 1, 16, 10, 'bark3', 'ink')
    .rect(1, 2, 14, 1, 'bark4')
    .rect(1, 9, 14, 1, 'bark2')
    .rect(3, 4, 9, 1, 'bark1')
    .rect(3, 6, 7, 1, 'bark1');

const lampPost = (): Canvas =>
  new Canvas(16, 34)
    .box(6, 11, 4, 21, 'stone0', 'ink')
    .rect(7, 12, 1, 19, 'stone1')
    .box(4, 30, 8, 4, 'stone0', 'ink')
    .box(3, 2, 10, 11, 'fire4', 'ink')
    .rect(4, 3, 8, 1, 'fire3')
    .rect(6, 5, 4, 5, 'stone4')
    .rect(4, 10, 8, 2, 'fire3')
    .rect(7, 3, 1, 9, 'stone0')
    .box(5, 0, 6, 3, 'stone1', 'ink');

const barrel = (): Canvas =>
  new Canvas(16, 20)
    .paint((x, y) => {
      const bulge = 6.6 - ((y - 10) / 10) ** 2 * 1.4;
      const across = (x + 0.5 - 8) / bulge;
      if (Math.abs(across) >= 1 || y < 3 || y > 18) return null;
      if (y === 6 || y === 14) return across < -0.3 ? 'stone2' : 'stone0';
      const shade = -across * 0.45 + 0.55 + (x % 4 === 0 ? -0.22 : 0);
      return wood[Math.max(0, Math.min(3, Math.round(shade * 3)))] as Colour;
    })
    .ellipse(8, 3.5, 5.4, 2.2, 'bark1')
    .ellipse(8, 3.5, 4, 1.4, 'bark3')
    .outline('ink');

const crate = (): Canvas =>
  new Canvas(16, 18)
    .box(0, 1, 16, 17, 'bark2', 'ink')
    .rect(1, 2, 14, 3, 'bark4')
    .box(1, 5, 14, 12, 'bark2', 'bark3')
    .line(3, 7, 12, 14, 'bark3')
    .line(3, 8, 12, 15, 'bark1')
    .rect(1, 5, 14, 1, 'bark1');

const hay = (): Canvas =>
  new Canvas(18, 17)
    .paint((x, y) => {
      if (y < 2 || x < 1 || x > 16 || y > 15) return null;
      if (y === 2 && (x < 3 || x > 14)) return null;
      const straw = noise(x, y >> 1, 60) + (y < 6 ? 0.3 : 0) - (y > 12 ? 0.25 : 0);
      return straw > 0.95 ? 'fire4' : straw > 0.55 ? 'bark4' : straw > 0.2 ? 'bark3' : 'bark2';
    })
    .rect(5, 2, 1, 14, 'bark1')
    .rect(12, 2, 1, 14, 'bark1')
    .outline('ink');

const well = (): Canvas => {
  const canvas = new Canvas(34, 46);
  canvas.paint((x, y) => {
    const across = (x + 0.5 - 17) / 15;
    if (Math.abs(across) >= 1 || y < 27 || y > 40 + Math.sqrt(1 - across * across) * 4) return null;
    const course = (y - 27) >> 2;
    const joint = (y - 27) % 4 === 3 || (x + course * 4) % 8 === 0;
    const shade = 0.75 - across * 0.35 - (joint ? 0.35 : 0) + (noise(x >> 1, y >> 1, 70) - 0.5) * 0.2;
    return stone[Math.max(0, Math.min(3, Math.round(shade * 3)))] as Colour;
  });
  canvas.ellipse(17, 27, 15, 5, 'stone2').ellipse(17, 26.5, 14, 4, 'stone3').ellipse(17, 27, 11, 3, 'ink');
  canvas.ellipse(17, 28, 9, 1.6, 'sky0');
  canvas.rect(4, 8, 3, 19, 'bark2').rect(4, 8, 1, 19, 'bark3').rect(27, 8, 3, 19, 'bark1').rect(27, 8, 1, 19, 'bark2');
  canvas.rect(6, 13, 22, 2, 'bark2').rect(6, 13, 22, 1, 'bark3').rect(16, 14, 1, 9, 'bark4');
  canvas.box(13, 20, 7, 6, 'bark2', 'bark0').rect(14, 21, 5, 1, 'bark3');
  canvas.paint((x, y, current) => {
    const slope = Math.abs(x - 16.5) * 0.45;
    if (y < 1 + slope || y > 7 + slope * 0.55 || x < 1 || x > 32) return current;
    const row = Math.floor((y - slope) / 2);
    return (x + row * 3) % 6 === 0 ? 'fire0' : (y - Math.floor(slope)) % 3 === 0 ? 'fire0' : x < 17 ? 'fire2' : 'fire1';
  });
  return canvas.outline('ink');
};

const marketStall = (): Canvas => {
  // The posts are long enough to show a face between the goods and the awning.
  const canvas = new Canvas(50, 56);
  canvas.rect(3, 12, 2, 42, 'bark2').rect(45, 12, 2, 42, 'bark1');
  canvas.paint((x, y, current) => {
    if (x < 1 || x > 48 || y < 2 || y > 15) return current;
    const stripe = Math.floor((x - 1) / 6) % 2 === 0;
    const hem = 12 + ((x - 1) % 6 === 0 || (x - 1) % 6 === 5 ? 0 : 2);
    if (y > hem) return current;
    if (y < 4) return stripe ? 'fire2' : 'stone4';
    if (y > 10) return stripe ? 'fire0' : 'stone2';
    return stripe ? 'fire1' : 'stone3';
  });
  canvas.box(1, 41, 48, 14, 'bark2', 'bark0').rect(2, 42, 46, 3, 'bark4').rect(2, 45, 46, 1, 'bark1');
  for (let x = 9; x < 48; x += 8) canvas.rect(x, 46, 1, 8, 'bark1');
  const goods: readonly (readonly [number, Colour, Colour])[] = [
    [6, 'fire1', 'fire2'], [11, 'fire1', 'fire2'], [17, 'leaf2', 'leaf3'], [22, 'leaf2', 'leaf3'],
    [28, 'sky1', 'sky3'], [33, 'plum1', 'plum2'], [39, 'fire3', 'fire4'], [44, 'fire3', 'fire4'],
  ];
  for (const [x, dark, light] of goods) canvas.ellipse(x, 40, 2.4, 2.4, dark).rect(x - 1, 38, 1, 2, light);
  return canvas.outline('ink');
};

const cart = (): Canvas => {
  const canvas = new Canvas(36, 28);
  canvas.box(3, 8, 28, 10, 'bark2', 'bark0').rect(4, 9, 26, 1, 'bark4').rect(4, 13, 26, 1, 'bark1');
  canvas.line(30, 15, 35, 19, 'bark1').line(30, 16, 35, 20, 'bark2');
  canvas.ellipse(10, 7, 5, 4, 'bark4').ellipse(9, 6, 3, 2, 'stone4').ellipse(21, 6, 6, 5, 'leaf1').ellipse(20, 5, 3.5, 2.5, 'leaf2');
  canvas.rect(4, 9, 26, 1, 'bark3');
  for (const x of [10, 24]) {
    canvas.ellipse(x, 20, 6.4, 6.4, 'bark0').ellipse(x, 20, 5, 5, 'bark3').ellipse(x, 20, 3.8, 3.8, 'bark1');
    canvas.line(x - 4, 20, x + 4, 20, 'bark3').line(x, 16, x, 24, 'bark3').ellipse(x, 20, 1.3, 1.3, 'stone2');
  }
  return canvas.outline('ink');
};

const flowers = (petal: Colour, light: Colour): Canvas => {
  const canvas = new Canvas(16, 16);
  for (const [x, y] of [[3, 5], [10, 3], [6, 11], [13, 10]] as const) {
    canvas.set(x, y + 2, 'leaf1').set(x, y + 3, 'leaf1').set(x + 1, y + 3, 'leaf3');
    canvas.set(x - 1, y, petal).set(x + 1, y, petal).set(x, y - 1, light).set(x, y + 1, petal).set(x, y, 'fire4');
  }
  return canvas;
};

const tallGrass = (): Canvas => {
  const canvas = new Canvas(16, 16);
  for (let index = 0; index < 9; index += 1) {
    const x = 1 + Math.floor(index * 1.7);
    const height = 5 + Math.floor(noise(index, 0, 80) * 5);
    const lean = noise(index, 1, 80) > 0.5 ? 1 : -1;
    canvas.line(x, 14, x, 14 - height, 'leaf1').line(x + 1, 14, x + 1 + lean, 15 - height, 'leaf3');
  }
  return canvas;
};

const cabbage = (): Canvas =>
  sculpt(16, 16, [
    { ramp: ['leaf0', 'leaf1', 'leaf2', 'leaf3'], balls: foliage(8, 9, 5.5, 4.5, 6, 2.8, 14), rough: 0.1 },
    { ramp: ['leaf1', 'leaf3', 'leaf4', 'leaf4'], balls: [{ x: 8, y: 8, z: 9, r: 3.2 }], rough: 0.2 },
  ]);

const lily = (): Canvas =>
  new Canvas(16, 16)
    .ellipse(8, 9, 6, 4, 'leaf1')
    .ellipse(8, 8.4, 5.4, 3.4, 'leaf2')
    .line(8, 8, 13, 6, 'sky1')
    .rect(5, 6, 3, 2, 'stone4')
    .set(4, 7, 'plum2')
    .set(8, 7, 'plum2')
    .set(6, 5, 'plum2')
    .set(6, 7, 'fire4');

interface House {
  readonly width: number;
  /** Height of the part that stands on solid squares, and of everything. */
  readonly height: number;
  readonly wall: number;
  readonly walls: 'plaster' | 'stone';
  readonly roof: Ramp;
  readonly door: number;
  readonly windows: readonly number[];
  readonly chimney: number;
  readonly smoke?: boolean;
  readonly sign?: 'anvil' | 'kettle';
}

/** Draws a house from the front, with a sloping roof seen from above. */
const house = (plan: House): Canvas => {
  const { width, height, wall } = plan;
  const canvas = new Canvas(width, height);
  const wallTop = height - wall;

  // Walls
  canvas.paint((x, y, current) => {
    if (y < wallTop || x < 3 || x > width - 4) return current;
    const row = y - wallTop;
    if (row < 4) return row < 2 ? 'bark0' : plan.walls === 'stone' ? 'stone0' : 'bark2';
    const foot = height - 1 - y;
    if (plan.walls === 'stone' || foot < 6) {
      const course = y >> 2;
      const joint = y % 4 === 3 || (x + course * 5) % 9 === 0;
      const grain = noise(x >> 2, course, 90);
      return joint ? 'stone0' : grain > 0.72 ? 'stone2' : y % 4 === 0 ? 'stone2' : 'stone1';
    }
    const beam = x < 6 || x > width - 7 || Math.abs(x - width / 2) < 1.5 || foot < 8;
    if (beam) return foot === 7 || x === 3 || x === width - 7 ? 'bark2' : 'bark1';
    return dither(x, y) > 0.86 && noise(x >> 1, y >> 1, 91) > 0.45 ? 'bark3' : 'bark4';
  });

  // Windows
  for (const x of plan.windows) {
    const y = wallTop + 9;
    canvas.box(x - 6, y, 12, 13, 'bark1', 'bark0').box(x - 5, y + 1, 10, 11, 'fire4', 'bark2');
    canvas.rect(x - 4, y + 2, 8, 3, 'fire3').rect(x, y + 2, 1, 9, 'bark1').rect(x - 4, y + 6, 8, 1, 'bark1');
    canvas.rect(x - 6, y + 13, 12, 2, 'bark3').rect(x - 6, y + 15, 12, 1, 'bark0');
  }

  // Door, with the shadow of its frame
  const doorTop = height - 23;
  canvas.rect(plan.door - 8, doorTop - 2, 16, 25, 'bark0').rect(plan.door - 7, doorTop - 1, 14, 24, 'bark2');
  canvas.rect(plan.door - 5, doorTop + 1, 10, 22, 'bark0').rect(plan.door - 5, doorTop + 2, 9, 21, 'bark1');
  for (const x of [-3, 0, 3]) canvas.rect(plan.door + x, doorTop + 2, 1, 21, 'bark0');
  canvas.rect(plan.door + 2, doorTop + 12, 2, 2, 'fire4');

  // Roof: rows of shingles, lighter towards the ridge
  const roofBottom = wallTop + 3;
  canvas.paint((x, y, current) => {
    if (y < 8 || y > roofBottom) return current;
    const slope = Math.max(0, 5 - (y - 8) * 0.35);
    if (x < slope || x > width - 1 - slope) return current;
    const row = Math.floor((y - 8) / 5);
    const inRow = (y - 8) % 5;
    const shingle = (x + (row % 2) * 4) % 8;
    const level = 1 - (y - 8) / (roofBottom - 8);
    if (y > roofBottom - 2) return plan.roof[0];
    if (inRow === 4 || (shingle === 0 && inRow > 0)) return plan.roof[0];
    const bright = inRow === 0 ? 1 : 0;
    const step = 1 + bright + (level > 0.72 ? 1 : 0) + (noise(Math.floor((x + (row % 2) * 4) / 8), row, 92) > 0.8 ? 1 : 0);
    return plan.roof[Math.min(plan.roof.length - 1, step)] as Colour;
  });
  canvas.rect(5, 6, width - 10, 3, plan.roof[plan.roof.length - 1] as Colour).rect(5, 8, width - 10, 1, plan.roof[0]);

  const { chimney } = plan;
  canvas.box(chimney - 6, 1, 13, 17, 'stone1', 'stone0').rect(chimney - 5, 2, 11, 2, 'stone3').rect(chimney - 3, 2, 7, 2, 'ink');
  for (const [dx, dy] of [[-4, 7], [1, 10], [-3, 13], [3, 6]] as const) canvas.rect(chimney + dx, dy, 3, 1, 'stone2');
  if (plan.sign !== undefined) {
    const x = plan.door + 19;
    const y = wallTop + 6;
    canvas.box(x - 8, y, 16, 14, 'bark3', 'bark0').rect(x - 7, y + 1, 14, 1, 'bark4');
    if (plan.sign === 'anvil') {
      canvas.rect(x - 5, y + 4, 10, 2, 'stone0').rect(x - 2, y + 6, 4, 3, 'stone0').rect(x - 4, y + 9, 8, 2, 'stone0');
    } else {
      canvas.ellipse(x, y + 7, 4, 3.4, 'fire1').rect(x - 1, y + 2, 2, 2, 'fire1').line(x + 3, y + 6, x + 6, y + 4, 'fire1');
      canvas.set(x - 2, y + 5, 'fire3').set(x - 2, y + 6, 'fire3');
    }
  }
  return canvas.outline('ink');
};

/** Two towers and an arch that the road runs through. */
const gatehouse = (): Canvas => {
  const canvas = new Canvas(80, 84);
  canvas.paint((x, y) => {
    const tower = x < 30 || x > 49;
    const top = tower ? 12 : 26;
    if (x < 1 || x > 78 || y < top || y > 82) return null;
    const arch = Math.hypot(x + 0.5 - 40, Math.max(0, 58 - y)) < 9 && y > 48;
    if (!tower && (arch || y >= 58)) return null;
    const course = y >> 2;
    const joint = y % 4 === 3 || (x + course * 5) % 10 === 0;
    const grain = noise((x + course * 5) >> 3, course, 95);
    if (joint) return 'stone0';
    const shade = x < 6 || (x > 49 && x < 55) ? 1 : 0;
    return grain > 0.7 || (y % 4 === 0 && shade === 1) ? 'stone2' : 'stone1';
  });
  for (const x of [1, 10, 19, 50, 59, 68]) canvas.box(x, 6, 7, 8, 'stone2', 'stone0').rect(x + 1, 7, 5, 1, 'stone3');
  for (const x of [31, 38, 45]) canvas.box(x, 21, 5, 6, 'stone2', 'stone0').rect(x + 1, 22, 3, 1, 'stone3');
  for (const x of [13, 62]) {
    canvas.box(x, 28, 6, 12, 'fire4', 'stone0').rect(x + 1, 29, 4, 3, 'fire3').rect(x + 2, 29, 1, 10, 'stone0');
  }
  canvas.rect(36, 32, 9, 13, 'fire1').rect(36, 32, 9, 1, 'fire4').rect(39, 35, 3, 6, 'fire4').rect(37, 37, 7, 2, 'fire4');
  canvas.set(40, 45, 'fire1');
  // Taken from the middle of the walls, so that less of the road is hidden.
  return new Canvas(80, 66).draw(canvas.cut(0, 0, 80, 46), 0, 0).draw(canvas.cut(0, 64, 80, 20), 0, 46).draw(canvas.cut(28, 46, 24, 20), 28, 46).outline('ink');
};

/** The watermill. Its wheel hangs over the river on the left. */
const mill = (): Canvas => {
  const canvas = new Canvas(124, 86);
  canvas.draw(
    house({ width: 80, height: 82, wall: 38, walls: 'stone', roof: ['fire0', 'fire1', 'fire1', 'fire2'], door: 40, windows: [16, 64], chimney: 62 }),
    22,
    4,
  );
  const [cx, cy, r] = [16, 62, 15] as const;
  const wheel = new Canvas(124, 86);
  wheel.paint((x, y) => {
    const far = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    const angle = Math.atan2(y - cy, x - cx);
    if (far < 2.6) return 'stone2';
    if (far > 11 && far < 13.4) return angle < -0.6 && angle > -2.6 ? 'bark4' : 'bark2';
    const spoke = Math.abs(Math.sin(angle * 4)) * far;
    if (far < 11.4 && spoke < 1.4) return 'bark3';
    // Paddles
    return far >= 13.4 && far < r + 1.4 && Math.abs(Math.sin(angle * 6)) > 0.72 ? 'bark1' : null;
  });
  canvas.draw(wheel.outline('ink'), 0, 0).rect(16, 61, 9, 3, 'stone0').rect(16, 61, 9, 1, 'stone2');
  // Water running off the wheel
  for (const [x, y] of [[4, 76], [10, 79], [17, 80], [24, 77], [7, 73]] as const) canvas.set(x, y, 'sky3').set(x + 1, y, 'sky3').set(x, y + 1, 'sky2');
  return canvas;
};

const wheat = (): Canvas => {
  const canvas = new Canvas(16, 20);
  for (let index = 0; index < 8; index += 1) {
    const x = 1 + index * 2;
    const top = 3 + Math.floor(noise(index, 0, 82) * 4);
    canvas.line(x, 18, x, top + 4, 'bark3').rect(x, top, 1, 5, 'fire4').set(x - 1, top + 1, 'fire3').set(x + 1, top + 2, 'fire3').set(x - 1, top + 3, 'bark3');
  }
  return canvas;
};

const millstones = (): Canvas => {
  const canvas = new Canvas(50, 52);
  canvas.rect(6, 6, 3, 44, 'bark1').rect(41, 6, 3, 44, 'bark1').box(2, 3, 46, 5, 'bark3', 'bark1').rect(3, 4, 44, 1, 'bark4');
  canvas.rect(23, 7, 4, 16, 'bark2').rect(23, 7, 1, 16, 'bark4').ellipse(25, 14, 9, 3, 'bark1').ellipse(25, 13, 9, 3, 'bark3').ellipse(25, 13, 6, 1.6, 'bark1');
  canvas.box(5, 40, 40, 10, 'bark2', 'bark0').rect(6, 41, 38, 1, 'bark4');
  const disc = (y: number, light: Colour, dark: Colour): void => {
    canvas.ellipse(25, y + 5, 17, 5, dark).rect(8, y, 34, 5, dark).ellipse(25, y, 17, 5, light);
  };
  disc(34, 'stone1', 'stone0');
  disc(25, 'stone3', 'stone1');
  canvas.ellipse(25, 25, 4, 1.6, 'ink');
  for (const [x, y] of [[14, 24], [19, 28], [33, 27], [35, 23], [25, 21.5]] as const) canvas.rect(x, Math.round(y), 3, 1, 'stone2');
  canvas.ellipse(12, 42, 4, 1.6, 'stone4').ellipse(38, 42, 3, 1.4, 'stone4');
  return canvas.outline('ink');
};

const flourSack = (): Canvas => {
  const cloth: Ramp = ['bark1', 'bark3', 'bark4', 'stone4'];
  return sculpt(18, 22, [
    { ramp: cloth, balls: limb([9, 15, 0, 6.8], [9, 11, 0, 5.6]), rough: 0.12, glow: -0.08 },
    // The tied neck and the frill above it
    { ramp: cloth, balls: [{ x: 9, y: 6, z: 1, r: 2.4 }], rough: 0.1 },
    { ramp: cloth, balls: [{ x: 7, y: 3.6, z: 2, r: 1.6 }, { x: 9, y: 3, z: 3, r: 1.8 }, { x: 11, y: 3.6, z: 2, r: 1.6 }] },
  ])
    .rect(7, 6, 5, 1, 'fire0')
    .box(6, 11, 7, 6, 'bark4', 'bark2')
    .line(9, 12, 9, 15, 'bark2')
    .set(8, 13, 'bark2')
    .set(10, 13, 'bark2')
    .outline('ink');
};

const hatch = (): Canvas =>
  new Canvas(18, 22)
    .box(1, 6, 16, 15, 'bark2', 'bark0')
    .rect(2, 7, 14, 1, 'bark4')
    .rect(6, 7, 1, 13, 'bark1')
    .rect(11, 7, 1, 13, 'bark1')
    .rect(7, 16, 4, 2, 'stone2')
    .draw(flourSack().cut(2, 2, 14, 19), 2, 0)
    .outline('ink');

const hole = (): Canvas =>
  new Canvas(18, 18)
    .ellipse(9, 9, 8, 7, 'bark0')
    .ellipse(9, 9.6, 7, 6, 'ink')
    .rect(5, 4, 1, 11, 'bark3')
    .rect(12, 4, 1, 11, 'bark2')
    .rect(5, 7, 8, 1, 'bark3')
    .rect(5, 10, 8, 1, 'bark2')
    .rect(5, 13, 8, 1, 'bark1');

const ladder = (): Canvas => {
  const canvas = new Canvas(16, 34);
  canvas.rect(3, 0, 2, 32, 'bark3').rect(11, 0, 2, 32, 'bark2').rect(3, 0, 1, 32, 'bark4');
  for (let y = 3; y < 32; y += 5) canvas.rect(3, y, 10, 2, 'bark3').rect(3, y + 1, 10, 1, 'bark1');
  return canvas.outline('ink');
};

const crackedBricks = (): Canvas =>
  bricks(new Canvas(16, 16), 0, 0, 16, 16)
    .rect(0, 0, 16, 2, 'ink')
    .rect(0, 15, 16, 1, 'ink')
    .line(8, 2, 6, 6, 'ink')
    .line(6, 6, 10, 9, 'ink')
    .line(10, 9, 7, 14, 'ink')
    .line(10, 9, 14, 11, 'dusk')
    .line(6, 6, 2, 8, 'dusk')
    .line(9, 3, 7, 6, 'stone3');

const standingStone = (): Canvas => {
  const canvas = sculpt(18, 34, [
    { ramp: ['ink', 'dusk', 'stone0', 'stone1', 'stone2'], balls: limb([9, 28, 0, 7], [9, 18, 0, 6.4], [8, 8, 0, 5]), rough: 0.2 },
  ]).outline('ink');
  for (const [x, y] of [[7, 11], [7, 12], [8, 13], [10, 11], [6, 17], [7, 18], [9, 17], [10, 18], [7, 22], [8, 22], [10, 23]] as const) canvas.set(x, y, 'sky2');
  return canvas.set(4, 29, 'leaf2').set(5, 30, 'leaf3').set(6, 30, 'leaf2').set(13, 28, 'leaf2').set(12, 30, 'leaf3');
};

const stalagmite = (): Canvas =>
  sculpt(18, 26, [
    { ramp: ['ink', 'bark0', 'bark1', 'bark2', 'bark3'], balls: limb([8, 22, 0, 6], [8, 12, 0, 3.4], [9, 3, 0, 1]), rough: 0.2 },
    { ramp: ['ink', 'bark0', 'bark1', 'bark2'], balls: limb([13, 22, 3, 3.6], [13, 15, 3, 1.4]), rough: 0.2 },
  ]).outline('ink');

const shrine = (): Canvas => {
  const canvas = new Canvas(24, 36);
  const rock: Ramp = ['dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
  // A warm glow around it
  canvas.paint((x, y) => {
    const far = Math.hypot((x + 0.5 - 12) / 12, (y - 21) / 15);
    return far < 1 && dither(x, y) > 0.5 + far * 0.5 ? 'fire4' : null;
  });
  // Someone in a long hood, holding a flame
  const figure = sculpt(24, 36, [
    { ramp: rock, balls: limb([12, 27, 0, 6.4], [12, 17, 0, 5]), rough: 0.12 },
    { ramp: rock, balls: limb([12, 12, 2, 5.4], [12.5, 5, 0, 1.8]), rough: 0.1 },
    { ramp: rock, balls: [...limb([7, 19, 4, 2.2], [11, 22, 7, 1.8]), ...limb([17, 19, 4, 2.2], [13, 22, 7, 1.8])] },
  ])
    .ellipse(12, 13, 3, 3.4, 'ink')
    .box(4, 29, 16, 6, 'stone1', 'stone0')
    .rect(4, 29, 16, 1, 'stone3')
    .outline('ink');
  return canvas
    .draw(figure, 0, 0)
    .rect(11, 18, 3, 4, 'fire3')
    .rect(11, 19, 2, 3, 'fire4')
    .set(12, 17, 'fire3')
    .set(11, 13, 'stone2')
    .set(13, 13, 'stone2');
};

const gnawbrandAsleep = (): Canvas => {
  const fur: Ramp = ['ink', 'bark0', 'bark1', 'bark1', 'bark2', 'bark3'];
  const canvas = sculpt(84, 50, [
    { ramp: ['skin0', 'skin1', 'skin1', 'skin2'], balls: limb([70, 38, 8, 4.4], [58, 45, 12, 3.6], [40, 46, 14, 2.8], [26, 45, 14, 1.6]), glow: -0.1 },
    { ramp: fur, balls: limb([30, 30, 0, 14], [46, 24, 0, 20], [62, 30, 0, 15]), rough: 0.18 },
    { ramp: fur, balls: limb([26, 34, 9, 9], [16, 39, 12, 6], [9, 42, 13, 3.6]), rough: 0.18, glow: 0.04 },
    { ramp: ['skin0', 'skin1', 'skin1'], balls: [{ x: 6, y: 42, z: 16, r: 2.2 }] },
    { ramp: fur, balls: [{ x: 28, y: 24, z: 12, r: 5.4 }] },
    { ramp: ['skin0', 'skin0', 'skin1'], balls: [{ x: 27.4, y: 25, z: 15.4, r: 3.4 }] },
    { ramp: fur, balls: limb([64, 34, 10, 9], [58, 43, 12, 4]), rough: 0.2, glow: 0.05 },
  ]).outline('ink');
  canvas.line(15, 37, 21, 38, 'ink').line(21, 38, 22, 36, 'ink');
  // The brand glows in its sleep
  canvas.line(46, 16, 46, 27, 'fire3').line(47, 16, 47, 27, 'fire4').line(47, 18, 52, 15, 'fire3').line(47, 22, 53, 19, 'fire4').line(47, 27, 52, 24, 'fire3').line(42, 24, 46, 22, 'fire3');
  return canvas;
};

const bones = (): Canvas =>
  new Canvas(16, 16)
    .ellipse(5, 6, 3, 2.6, 'stone3')
    .rect(4, 8, 3, 1, 'stone2')
    .set(4, 6, 'ink')
    .set(6, 6, 'ink')
    .line(8, 12, 13, 9, 'stone3')
    .rect(7, 11, 2, 2, 'stone4')
    .rect(13, 8, 2, 2, 'stone4')
    .line(3, 13, 6, 14, 'stone2')
    .set(11, 14, 'stone2');

const mushrooms = (): Canvas => {
  const canvas = new Canvas(16, 16);
  for (const [x, y, r] of [[5, 7, 3], [11, 10, 2.4], [7, 13, 1.8]] as const) {
    canvas.rect(x - 1, y, 2, 4, 'bark4').ellipse(x, y, r, r * 0.7, 'plum1').rect(x - 1, y - 1, 1, 1, 'leaf4').set(x + 1, y, 'leaf3');
  }
  return canvas;
};

const straw = (): Canvas => {
  const canvas = new Canvas(16, 16);
  for (let index = 0; index < 13; index += 1) {
    const [x, y] = [noise(index, 1, 84) * 12, 3 + noise(index, 2, 84) * 11];
    const lean = noise(index, 3, 84) * 4 - 2;
    canvas.line(Math.round(x), Math.round(y), Math.round(x + 4), Math.round(y + lean), index % 3 === 0 ? 'fire4' : index % 3 === 1 ? 'bark3' : 'bark4');
  }
  return canvas;
};

const anvil = (): Canvas =>
  new Canvas(18, 17)
    .rect(4, 12, 10, 4, 'bark1')
    .rect(4, 12, 10, 1, 'bark3')
    .rect(6, 8, 6, 4, 'stone0')
    .rect(3, 3, 14, 5, 'stone1')
    .rect(1, 4, 3, 2, 'stone1')
    .rect(3, 3, 14, 2, 'stone3')
    .rect(10, 2, 5, 1, 'fire3')
    .rect(11, 1, 3, 1, 'fire4')
    .outline('ink');

const fire = (canvas: Canvas, cx: number, bottom: number, width: number, height: number): Canvas =>
  canvas.paint((x, y, current) => {
    const across = Math.abs(x + 0.5 - cx) / (width / 2);
    const up = (bottom - y) / height;
    if (up < 0 || up > 1 || across > 1) return current;
    const flame = 1 - across ** 2 - up * (0.8 + noise(x >> 1, 0, 97) * 0.5);
    return flame > 0.62 ? 'stone4' : flame > 0.4 ? 'fire4' : flame > 0.18 ? 'fire3' : flame > 0 ? 'fire2' : current;
  });

const bricks = (canvas: Canvas, x0: number, y0: number, width: number, height: number): Canvas =>
  canvas.paint((x, y, current) => {
    if (x < x0 || y < y0 || x >= x0 + width || y >= y0 + height) return current;
    const course = (y - y0) >> 2;
    const joint = (y - y0) % 4 === 3 || (x + course * 4) % 8 === 0;
    return joint ? 'stone0' : (y - y0) % 4 === 0 ? 'stone2' : 'stone1';
  });

const forgeFire = (): Canvas => {
  const canvas = new Canvas(50, 58);
  bricks(canvas, 13, 0, 24, 22);
  canvas.polygon([[13, 18], [37, 18], [47, 32], [3, 32]], 'stone1').polygon([[14, 18], [20, 18], [12, 32], [4, 32]], 'stone2');
  canvas.rect(3, 31, 44, 2, 'stone3').rect(3, 33, 44, 1, 'stone0');
  bricks(canvas, 1, 40, 48, 17);
  canvas.rect(1, 34, 6, 7, 'stone1').rect(43, 34, 6, 7, 'stone0').rect(7, 34, 36, 7, 'ink');
  canvas.rect(8, 38, 34, 3, 'fire1').rect(1, 41, 48, 2, 'stone3');
  for (let x = 9; x < 42; x += 3) canvas.rect(x, 38, 2, 2, noise(x, 0, 98) > 0.5 ? 'fire3' : 'fire2');
  fire(canvas, 25, 40, 26, 11);
  return canvas.outline('ink');
};

const quenchTub = (): Canvas =>
  barrel()
    .ellipse(8, 4, 5.6, 2.4, 'bark0')
    .ellipse(8, 4.2, 4.4, 1.6, 'sky1')
    .rect(6, 3, 3, 1, 'sky3');

const blade = (canvas: Canvas, x: number, light: Colour, hilt: Colour): void => {
  canvas.rect(x, 6, 3, 13, 'stone2').rect(x, 6, 1, 13, light).set(x + 1, 5, light);
  canvas.rect(x - 1, 19, 5, 1, hilt).rect(x + 1, 20, 1, 4, 'bark1').set(x + 1, 24, hilt);
};

const weaponRack = (): Canvas => {
  const canvas = new Canvas(34, 32);
  canvas.box(1, 2, 32, 28, 'bark1', 'bark0').rect(2, 3, 30, 1, 'bark3');
  blade(canvas, 6, 'stone4', 'fire4');
  blade(canvas, 13, 'stone4', 'fire1');
  canvas.rect(21, 7, 1, 18, 'bark3').polygon([[19, 6], [25, 6], [25, 12], [21, 10]], 'stone3');
  canvas.rect(28, 12, 1, 14, 'stone2').ellipse(28.5, 9, 2.4, 3, 'stone3').set(28, 8, 'stone4');
  canvas.rect(2, 13, 30, 2, 'bark2').rect(2, 26, 30, 3, 'bark2').rect(2, 26, 30, 1, 'bark3');
  return canvas.outline('ink');
};

const bookshelf = (): Canvas => {
  const canvas = new Canvas(34, 34).box(1, 1, 32, 32, 'bark0', 'bark1').rect(1, 1, 32, 2, 'bark3');
  const spines: readonly Colour[] = ['fire1', 'sky1', 'leaf1', 'plum1', 'bark3', 'stone2', 'fire3', 'leaf2'];
  for (const [shelf, y] of [4, 14, 24].entries()) {
    for (let x = 3; x < 30; ) {
      const wide = 2 + Math.floor(noise(x, shelf, 100) * 2);
      const tall = 6 + Math.floor(noise(x, shelf, 101) * 3);
      if (noise(x, shelf, 102) > 0.12) {
        canvas.rect(x, y + 8 - tall, wide, tall, spines[Math.floor(noise(x, shelf, 103) * 8)] as Colour);
        canvas.set(x, y + 10 - tall, 'fire4');
      }
      x += wide + (noise(x, shelf, 104) > 0.7 ? 1 : 0);
    }
    canvas.rect(2, y + 8, 30, 2, 'bark2');
  }
  return canvas.outline('ink');
};

const cupboard = (): Canvas =>
  new Canvas(18, 30)
    .box(1, 1, 16, 28, 'bark2', 'bark0')
    .rect(1, 1, 16, 2, 'bark4')
    .box(3, 5, 6, 10, 'bark3', 'bark1')
    .box(9, 5, 6, 10, 'bark3', 'bark1')
    .box(3, 17, 12, 9, 'bark3', 'bark1')
    .rect(7, 9, 1, 2, 'fire4')
    .rect(10, 9, 1, 2, 'fire4')
    .rect(8, 21, 2, 1, 'fire4')
    .outline('ink');

const table = (): Canvas =>
  new Canvas(34, 22)
    .rect(4, 12, 3, 9, 'bark1')
    .rect(27, 12, 3, 9, 'bark1')
    .box(1, 3, 32, 12, 'bark3', 'bark1')
    .rect(2, 4, 30, 1, 'bark4')
    .rect(1, 13, 32, 3, 'bark1')
    .rect(2, 8, 30, 1, 'bark2')
    .ellipse(10, 7, 3, 2, 'stone3')
    .ellipse(10, 6.6, 2, 1.1, 'bark1')
    .rect(22, 3, 4, 5, 'bark1')
    .rect(23, 3, 2, 1, 'stone4')
    .outline('ink');

const stool = (): Canvas =>
  new Canvas(16, 14)
    .rect(4, 7, 2, 6, 'bark1')
    .rect(10, 7, 2, 6, 'bark1')
    .ellipse(8, 6, 5.4, 3, 'bark1')
    .ellipse(8, 5, 5.4, 2.8, 'bark3')
    .ellipse(7, 4.4, 3, 1.2, 'bark4')
    .outline('ink');

const bed = (): Canvas =>
  new Canvas(18, 38)
    .box(1, 2, 16, 35, 'bark2', 'bark0')
    .rect(1, 2, 16, 3, 'bark3')
    .rect(2, 7, 14, 27, 'stone4')
    .box(3, 8, 12, 7, 'stone4', 'stone3')
    .rect(2, 16, 14, 18, 'sky1')
    .rect(2, 16, 14, 3, 'sky3')
    .rect(3, 20, 1, 13, 'sky2')
    .rect(9, 20, 1, 13, 'sky0')
    .rect(1, 33, 16, 4, 'bark2')
    .outline('ink');

const counter = (): Canvas =>
  new Canvas(16, 22)
    .rect(0, 0, 16, 22, 'ink')
    .rect(0, 1, 16, 7, 'bark3')
    .rect(0, 1, 16, 1, 'bark4')
    .rect(0, 8, 16, 1, 'bark0')
    .rect(0, 9, 16, 12, 'bark2')
    .rect(2, 11, 12, 8, 'bark1')
    .rect(3, 12, 10, 6, 'bark2');

const hearth = (): Canvas => {
  const canvas = new Canvas(34, 36);
  bricks(canvas, 1, 2, 32, 33);
  canvas.rect(0, 10, 34, 3, 'bark3').rect(0, 12, 34, 1, 'bark0').rect(0, 10, 34, 1, 'bark4');
  canvas.rect(7, 16, 20, 19, 'ink').ellipse(17, 17, 10, 4, 'ink');
  canvas.rect(9, 32, 16, 3, 'bark1');
  fire(canvas, 17, 33, 16, 12);
  canvas.ellipse(17, 21, 4, 3.4, 'bark3').ellipse(16, 20, 2, 1.4, 'fire3').rect(16, 14, 1, 4, 'stone0');
  canvas.rect(5, 6, 3, 4, 'stone3').rect(26, 5, 3, 5, 'sky1').rect(13, 7, 6, 3, 'fire1');
  return canvas.outline('ink');
};

const plant = (): Canvas =>
  new Canvas(18, 26)
    .draw(sculpt(18, 18, [{ ramp: RAMPS.leaf, balls: foliage(9, 9, 6.5, 6.5, 8, 3.2, 21), rough: 0.3 }]), 0, 0)
    .polygon([[4, 16], [14, 16], [12, 25], [6, 25]], 'fire2')
    .rect(4, 16, 10, 2, 'fire3')
    .outline('ink');

const chest = (open: boolean): Canvas => {
  const canvas = new Canvas(18, 20);
  if (open) {
    canvas.box(1, 1, 16, 8, 'bark1', 'bark0').rect(2, 2, 14, 2, 'bark2').rect(3, 1, 2, 7, 'fire3').rect(13, 1, 2, 7, 'fire3');
    canvas.rect(1, 8, 16, 4, 'ink');
  } else {
    canvas.box(1, 4, 16, 8, 'bark2', 'bark0').rect(2, 5, 14, 2, 'bark4').rect(3, 4, 2, 8, 'fire4').rect(13, 4, 2, 8, 'fire3');
  }
  canvas.box(1, 11, 16, 8, 'bark2', 'bark0').rect(3, 11, 2, 8, 'fire4').rect(13, 11, 2, 8, 'fire3');
  canvas.box(7, 9, 4, 5, 'fire4', 'bark0');
  return canvas.outline('ink');
};

const rug = (): Canvas =>
  new Canvas(48, 32).paint((x, y) => {
    if (y < 2 || y > 29) return null;
    if (x < 2 || x > 45) return y % 2 === 0 ? 'bark4' : null;
    const edge = Math.min(x - 2, 45 - x, y - 2, 29 - y);
    if (edge < 2) return 'fire0';
    if (edge === 2) return 'fire4';
    const diamond = (Math.abs(((x + 4) % 14) - 7) + Math.abs((y % 14) - 9)) | 0;
    return diamond < 3 ? 'fire3' : diamond === 4 ? 'fire0' : 'fire1';
  });

const doormat = (): Canvas =>
  new Canvas(16, 16).box(1, 4, 14, 9, 'bark3', 'bark1').rect(3, 6, 10, 1, 'bark2').rect(3, 8, 10, 1, 'bark2').rect(3, 10, 10, 1, 'bark2');

const ROOF_RED: Ramp = ['fire0', 'fire1', 'fire1', 'fire2'];
const ROOF_BLUE: Ramp = ['sky0', 'sky1', 'sky1', 'sky2'];
const ROOF_SLATE: Ramp = ['stone0', 'stone1', 'stone1', 'stone2'];
const ROOF_THATCH: Ramp = ['bark1', 'bark2', 'bark3', 'bark4'];

/** Every picture that can stand on a map, by the name of its prop. */
export function buildProps(): Record<string, Canvas> {
  return {
    oak: oak(),
    pine: pine(),
    bush: bush(),
    fence: fence(),
    'fence-post': fencePost(),
    signpost: signpost(),
    'lamp-post': lampPost(),
    barrel: barrel(),
    crate: crate(),
    hay: hay(),
    rock: rock(),
    cinders: cinders(),
    well: well(),
    'market-stall': marketStall(),
    cart: cart(),
    'flowers-red': flowers('fire2', 'fire3'),
    'flowers-blue': flowers('sky2', 'sky3'),
    'tall-grass': tallGrass(),
    cabbage: cabbage(),
    lily: lily(),
    smithy: house({ width: 112, height: 92, wall: 36, walls: 'stone', roof: ROOF_SLATE, door: 40, windows: [16, 82, 100], chimney: 84, sign: 'anvil' }),
    inn: house({ width: 112, height: 96, wall: 38, walls: 'plaster', roof: ROOF_RED, door: 56, windows: [16, 34, 96], chimney: 22, sign: 'kettle' }),
    cottage: house({ width: 80, height: 74, wall: 34, walls: 'plaster', roof: ROOF_THATCH, door: 40, windows: [16, 64], chimney: 62 }),
    'cottage-blue': house({ width: 80, height: 74, wall: 34, walls: 'plaster', roof: ROOF_BLUE, door: 40, windows: [16, 64], chimney: 18 }),
    gatehouse: gatehouse(),
    mill: mill(),
    wheat: wheat(),
    millstones: millstones(),
    'flour-sack': flourSack(),
    hatch: hatch(),
    hole: hole(),
    ladder: ladder(),
    'cracked-bricks': crackedBricks(),
    'standing-stone': standingStone(),
    stalagmite: stalagmite(),
    shrine: shrine(),
    'gnawbrand-asleep': gnawbrandAsleep(),
    bones: bones(),
    mushrooms: mushrooms(),
    straw: straw(),
    anvil: anvil(),
    'forge-fire': forgeFire(),
    'quench-tub': quenchTub(),
    'weapon-rack': weaponRack(),
    bookshelf: bookshelf(),
    cupboard: cupboard(),
    table: table(),
    stool: stool(),
    bed: bed(),
    counter: counter(),
    hearth: hearth(),
    plant: plant(),
    chest: chest(false),
    'chest-open': chest(true),
    rug: rug(),
    doormat: doormat(),
  };
}
