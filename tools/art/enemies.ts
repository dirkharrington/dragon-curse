import { Canvas, dither, noise } from './canvas';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt, type Ball, type Part } from './sculpt';

const RAT: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];
const RAT_FAR: Ramp = ['ink', 'bark0', 'bark0', 'bark1'];
const PINK: Ramp = ['skin0', 'skin1', 'skin1', 'skin2'];
const STEEL: Ramp = ['ink', 'stone0', 'stone1', 'stone2', 'stone3'];
const CREAM: Ramp = ['bark2', 'bark3', 'bark4', 'stone4'];

/** An eye with a gleam in it. */
const eye = (canvas: Canvas, x: number, y: number, colour: Colour): Canvas =>
  canvas.rect(x, y, 3, 3, 'ink').rect(x + 1, y + 1, 2, 2, colour).set(x + 1, y + 1, 'stone4');

/** Three or four claws in a row. */
const toes = (ramp: Ramp, x: number, y: number, z: number, count = 3): Part => ({
  ramp,
  balls: Array.from({ length: count }, (_, index) =>
    limb([x + index * 3.4, y, z, 1.5], [x + index * 3.4 - 2, y + 1.6, z + 1, 0.8]),
  ).flat(),
});

const cellarRat = (): Canvas => {
  const canvas = sculpt(62, 44, [
    // Tail
    { ramp: PINK, balls: limb([45, 33, -6, 2.6], [54, 36, -6, 2], [59, 30, -6, 1.6], [55, 23, -6, 1.2], [58, 16, -6, 0.8]) },
    { ramp: RAT_FAR, balls: limb([22, 34, -8, 3], [19, 40, -8, 2.2]) },
    { ramp: RAT_FAR, balls: limb([42, 34, -8, 4], [37, 40, -8, 2.4]) },
    // Body and head
    { ramp: RAT, balls: limb([24, 27, 0, 9.5], [33, 25, 0, 12.5], [42, 29, 0, 10]), rough: 0.26 },
    { ramp: RAT, balls: limb([22, 24, 4, 8.5], [14, 25, 7, 6], [7, 28, 8, 3.4]), rough: 0.18, glow: 0.05 },
    { ramp: CREAM, balls: limb([24, 34, 3, 5], [35, 36, 2, 5]), rough: 0.15, glow: -0.2 },
    // Ears
    { ramp: ['bark0', 'bark1', 'bark2', 'bark3'], balls: [{ x: 24, y: 14, z: 6, r: 5 }] },
    { ramp: PINK, balls: [{ x: 23.4, y: 15, z: 9.4, r: 3 }], glow: -0.1 },
    { ramp: ['bark0', 'bark1', 'bark2'], balls: [{ x: 16, y: 16, z: 2, r: 3.6 }] },
    // Near legs
    { ramp: RAT, balls: limb([44, 32, 9, 6.5], [40, 39, 10, 3]), rough: 0.2, glow: 0.06 },
    { ramp: RAT, balls: limb([26, 33, 9, 4], [23, 39, 10, 2.4]), rough: 0.2, glow: 0.06 },
    toes(PINK, 18, 40, 12),
    toes(PINK, 34, 40, 12),
  ]).outline('ink');
  eye(canvas, 13, 21, 'fire2');
  canvas.rect(3, 27, 3, 3, 'skin1').set(3, 27, 'skin2').rect(8, 31, 2, 4, 'stone4').set(9, 34, 'stone2');
  return canvas.line(9, 29, 1, 24, 'stone1').line(9, 30, 0, 31, 'stone1').line(10, 32, 16, 31, 'ink');
};

const flourMoth = (): Canvas => {
  const canvas = new Canvas(64, 50);
  const wing = (cx: number, cy: number, rx: number, ry: number, tilt: number, seed: number): Canvas => {
    const layer = new Canvas(64, 50);
    return layer.paint((x, y) => {
      const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
      const u = (dx * Math.cos(tilt) + dy * Math.sin(tilt)) / rx;
      const v = (-dx * Math.sin(tilt) + dy * Math.cos(tilt)) / ry;
      const far = Math.hypot(u, v);
      if (far > 1 + Math.sin(Math.atan2(v, u) * 9) * 0.05) return null;
      const spot = Math.hypot(u - 0.35, v * 1.1);
      if (spot < 0.13) return 'ink';
      if (spot < 0.22) return 'fire3';
      if (spot < 0.32) return 'plum1';
      const shade = far + (noise(x, y, seed) - 0.5) * 0.25 + (Math.sin(Math.atan2(v, u + 1) * 26) > 0.6 ? 0.18 : 0);
      return shade > 0.98 ? 'bark2' : shade > 0.82 ? 'bark3' : shade > 0.5 ? 'bark4' : 'stone4';
    }).outline('ink');
  };
  const right = new Canvas(64, 50)
    .draw(wing(43, 35, 12, 9, 0.75, 2), 0, 0)
    .draw(wing(47, 18, 17, 12, -0.45, 1), 0, 0);
  canvas.draw(right.mirrored(), 0, 0).draw(right, 0, 0);
  const body = sculpt(64, 50, [
    { ramp: CREAM, balls: limb([32, 22, 4, 5.4], [32, 30, 3, 5], [32, 40, 1, 3], [32, 45, 0, 1.4]), rough: 0.3 },
    { ramp: ['bark3', 'bark4', 'stone4', 'stone4'], balls: foliageRing(32, 18, 6, 9), rough: 0.3 },
    { ramp: ['bark1', 'bark2', 'bark3', 'bark4'], balls: [{ x: 32, y: 14, z: 9, r: 5 }], rough: 0.2 },
  ]).outline('ink');
  canvas.draw(body, 0, 0);
  for (const y of [32, 36, 40]) canvas.line(29, y, 35, y, 'bark2');
  for (const side of [-1, 1]) {
    canvas.line(32 + side * 2, 9, 32 + side * 9, 1, 'ink').line(32 + side * 3, 9, 32 + side * 10, 2, 'bark2');
    canvas.line(32 + side * 6, 4, 32 + side * 10, 6, 'bark2').line(32 + side * 8, 2, 32 + side * 12, 4, 'bark2');
  }
  canvas.rect(28, 12, 3, 4, 'ink').rect(33, 12, 3, 4, 'ink').set(28, 12, 'plum2').set(33, 12, 'plum2');
  for (const [x, y] of [[6, 40], [12, 45], [54, 43], [48, 47], [59, 37], [20, 47]] as const) canvas.set(x, y, 'stone4');
  return canvas;
};

/** Small balls in a ring, for ruffs and moss. */
function foliageRing(cx: number, cy: number, r: number, count: number): Ball[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r * 0.6, z: 5 + Math.sin(angle) * 3, r: 3 };
  });
}

const barrelBeetle = (): Canvas => {
  const legs = (z: number, dx: number, ramp: Ramp): Part => ({
    ramp,
    balls: [
      ...limb([20 + dx, 34, z, 2], [13 + dx, 32, z + 2, 1.8], [9 + dx, 43, z + 2, 1.2]),
      ...limb([32 + dx, 36, z, 2], [30 + dx, 42, z + 2, 1.7], [28 + dx, 46, z + 2, 1.2]),
      ...limb([45 + dx, 34, z, 2], [52 + dx, 33, z + 2, 1.8], [55 + dx, 44, z + 2, 1.2]),
    ],
  });
  const canvas = sculpt(68, 50, [
    legs(-14, 4, ['ink', 'dusk', 'stone0']),
    { ramp: ['ink', 'bark0', 'bark1', 'bark2', 'bark3', 'bark4'], balls: limb([27, 26, 0, 14], [38, 23, 0, 18], [49, 26, 0, 14]), rough: 0.1 },
    { ramp: STEEL, balls: [{ x: 14, y: 31, z: 6, r: 8 }], rough: 0.08 },
    // Horn and jaws
    { ramp: STEEL, balls: limb([11, 25, 10, 3], [6, 17, 10, 2.2], [8, 9, 10, 0.9]) },
    { ramp: ['ink', 'bark1', 'bark3', 'bark4'], balls: [...limb([8, 35, 12, 2], [2, 37, 12, 1.6], [3, 42, 12, 0.8]), ...limb([12, 37, 13, 2], [8, 41, 13, 1.6], [10, 45, 13, 0.8])] },
    legs(12, 0, ['ink', 'stone0', 'stone1', 'stone2']),
  ]);
  // The hoops and staves of the shell
  canvas.paint((x, y, current) => {
    if (current === null || !current.startsWith('bark') || x < 18 || y > 38) return current;
    const bend = ((y - 23) / 18) ** 2 * 3;
    const along = x - bend * Math.sign(x - 38);
    if (Math.abs(along - 27) < 1.4 || Math.abs(along - 50) < 1.4) return y < 16 ? 'stone3' : y < 28 ? 'stone2' : 'stone0';
    const stave = Math.floor((y - 5) / 5);
    return (y - 5) % 5 === 0 && noise(x >> 2, stave, 3) > 0.12 ? 'bark0' : current;
  });
  canvas.outline('ink');
  return eye(canvas, 9, 28, 'fire4').rect(15, 27, 2, 2, 'ink');
};

const sporecap = (): Canvas => {
  const stem: Ramp = ['bark1', 'bark3', 'bark4', 'stone4'];
  const canvas = sculpt(56, 60, [
    { ramp: stem, balls: limb([28, 34, 0, 9], [28, 46, 0, 11.5]), rough: 0.12 },
    // Arms and feet
    { ramp: stem, balls: limb([18, 42, 6, 3.6], [10, 46, 8, 3], [7, 42, 9, 3.2]), glow: -0.05 },
    { ramp: stem, balls: limb([38, 42, 6, 3.6], [46, 46, 8, 3], [49, 42, 9, 3.2]), glow: -0.1 },
    { ramp: ['ink', 'bark1', 'bark2', 'bark3'], balls: [{ x: 21, y: 55, z: 6, r: 4.6 }, { x: 35, y: 55, z: 6, r: 4.6 }] },
    // Gills and cap
    { ramp: ['bark0', 'bark1', 'bark2'], balls: Array.from({ length: 13 }, (_, i) => ({ x: 10 + i * 3, y: 30, z: 7, r: 3.4 })) },
    {
      ramp: ['leaf0', 'plum0', 'plum1', 'plum1', 'plum2'],
      balls: [
        ...Array.from({ length: 17 }, (_, i) => {
          const across = i / 8 - 1;
          return { x: 28 + across * 19, y: 25 - (1 - across * across) * 7, z: 10 - Math.abs(across) * 8, r: 8 - Math.abs(across) * 2.4 };
        }),
        { x: 28, y: 14, z: 6, r: 10 },
      ],
      rough: 0.14,
    },
  ]);
  for (const [x, y, r] of [[17, 17, 3], [30, 9, 3.6], [41, 18, 2.8], [27, 21, 2], [9, 25, 1.8], [36, 25, 1.4]] as const) {
    canvas.ellipse(x, y, r, r * 0.85, 'leaf3').ellipse(x - 0.6, y - 0.6, r * 0.5, r * 0.45, 'leaf4');
  }
  canvas.outline('ink');
  // A grumpy face
  canvas.rect(21, 38, 4, 4, 'ink').rect(32, 38, 4, 4, 'ink').set(22, 39, 'leaf4').set(33, 39, 'leaf4');
  canvas.line(19, 35, 25, 38, 'ink').line(37, 35, 31, 38, 'ink').line(24, 47, 28, 45, 'ink').line(28, 45, 32, 47, 'ink');
  for (const [x, y] of [[4, 30], [2, 22], [52, 30], [54, 20], [49, 10], [7, 12]] as const) canvas.rect(x, y, 2, 2, 'leaf3').set(x, y, 'leaf4');
  return canvas;
};

const candlewisp = (): Canvas => {
  const canvas = new Canvas(48, 62);
  canvas.paint((x, y, current) => {
    const height = (46 - y) / 40;
    if (height < -0.22 || height > 1) return current;
    const sway = Math.sin(height * 5) * 3 * height;
    const width = height < 0 ? 12 * Math.sqrt(1 - (height / 0.22) ** 2) : 12 * (1 - height) ** 0.72 * (1 + Math.sin(height * 9) * 0.1);
    const across = Math.abs(x + 0.5 - 24 - sway) / width;
    if (across >= 1) return current;
    const heat = 1 - across * across - Math.max(0, height) * 0.45;
    return heat > 0.8 ? 'stone4' : heat > 0.55 ? 'sky3' : heat > 0.25 ? 'sky2' : 'sky1';
  });
  canvas.outline('ink');
  // A face that has forgotten whose it was
  canvas.ellipse(19, 36, 2.4, 3.4, 'ink').ellipse(29, 36, 2.4, 3.4, 'ink').set(19, 35, 'fire3').set(29, 35, 'fire3');
  canvas.ellipse(24, 44, 2.2, 3, 'ink');
  // The candle end it carries
  canvas.draw(
    new Canvas(48, 62)
      .box(20, 50, 9, 9, 'bark4', 'bark3')
      .rect(21, 51, 2, 7, 'stone4')
      .rect(17, 57, 15, 3, 'stone1')
      .rect(17, 57, 15, 1, 'stone3')
      .outline('ink'),
    0,
    0,
  );
  for (const [x, y] of [[6, 20], [41, 15], [38, 28], [9, 33], [33, 4]] as const) canvas.set(x, y, 'sky3').set(x, y + 1, 'sky2');
  // A cold glow in the air around it
  return canvas.paint((x, y, current) => {
    const far = Math.hypot((x + 0.5 - 24) / 21, (y - 34) / 29);
    return current === null && far < 1 && dither(x, y) > 0.55 + far * 0.4 ? 'sky1' : current;
  });
};

const burrowThief = (): Canvas => {
  const fur: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
  const cloth: Ramp = ['leaf0', 'leaf1', 'leaf1', 'leaf2', 'leaf3'];
  const canvas = sculpt(66, 64, [
    // The sack over its shoulder
    { ramp: RAMPS.wood, balls: [{ x: 49, y: 26, z: -8, r: 13 }, { x: 44, y: 36, z: -8, r: 10 }], rough: 0.18 },
    { ramp: RAMPS.wood, balls: limb([40, 17, -3, 4], [34, 22, 2, 2.4]), rough: 0.2, glow: 0.1 },
    // Feet
    { ramp: PINK, balls: limb([23, 58, 4, 3.6], [16, 60, 6, 2.6]) },
    { ramp: PINK, balls: limb([39, 58, 4, 3.6], [33, 60, 6, 2.6]) },
    // Body in a tunic
    { ramp: cloth, balls: limb([31, 36, 0, 10], [31, 46, 0, 14]), rough: 0.14 },
    { ramp: ['bark0', 'bark1', 'bark2'], balls: Array.from({ length: 11 }, (_, i) => ({ x: 18 + i * 2.6, y: 46 + Math.sin((i / 10) * Math.PI) * 2, z: 10 + Math.sin((i / 10) * Math.PI) * 5, r: 1.8 })) },
    // Head and hood
    { ramp: cloth, balls: [{ x: 32, y: 20, z: 4, r: 12.5 }, ...limb([38, 12, 2, 7], [46, 7, 0, 2])], rough: 0.14, glow: 0.04 },
    { ramp: fur, balls: limb([26, 22, 10, 9], [17, 26, 13, 5.4], [10, 28, 14, 3]), rough: 0.2 },
    { ramp: PINK, balls: [{ x: 7.6, y: 28, z: 16, r: 3 }] },
    // Digging claws
    { ramp: fur, balls: limb([21, 36, 10, 4.6], [13, 42, 15, 4.4]), rough: 0.2 },
    { ramp: PINK, balls: [{ x: 11, y: 44, z: 17, r: 4.6 }] },
    { ramp: CREAM, balls: [0, 1, 2, 3].flatMap((i) => limb([5.5 + i * 3.4, 46 + Math.abs(i - 1.5), 20, 1.4], [3 + i * 3.4, 52 + (i === 1 || i === 2 ? 1.5 : 0), 21, 0.7])) },
    { ramp: fur, balls: limb([41, 34, 8, 4.4], [39, 26, 10, 3.6]), rough: 0.2 },
    { ramp: PINK, balls: [{ x: 38, y: 23, z: 12, r: 3.6 }] },
  ]).outline('ink');
  // Tiny eyes and a mask
  canvas.line(17, 19, 30, 17, 'ink').line(17, 20, 31, 18, 'ink').line(18, 21, 31, 19, 'ink').line(18, 22, 30, 20, 'ink');
  canvas.rect(20, 20, 2, 2, 'fire4').rect(26, 19, 2, 2, 'fire4');
  canvas.rect(11, 31, 5, 1, 'ink').rect(12, 32, 1, 2, 'stone4').rect(14, 32, 1, 2, 'stone4');
  // Something in the sack catches the light
  canvas.rect(53, 14, 4, 2, 'fire4').rect(54, 12, 2, 6, 'fire4').set(54, 14, 'stone4');
  return canvas.rect(28, 46, 5, 5, 'fire3').rect(29, 47, 3, 3, 'bark0');
};

const FUR: Ramp = ['ink', 'bark0', 'bark1', 'bark1', 'bark2', 'bark3'];

/** The mark burned into the side of Gnawbrand: a letter that no one can read. */
const brand = (canvas: Canvas, x: number, y: number): Canvas => {
  const strokes: readonly (readonly [number, number, number, number])[] = [
    [4, 0, 4, 15],
    [4, 3, 11, 0],
    [4, 8, 12, 5],
    [4, 15, 11, 12],
    [0, 11, 4, 8],
  ];
  for (const [x0, y0, x1, y1] of strokes) {
    canvas.line(x + x0 - 1, y + y0, x + x1 - 1, y + y1, 'fire1').line(x + x0 + 2, y + y0, x + x1 + 2, y + y1, 'fire1');
    canvas.line(x + x0, y + y0 - 1, x + x1, y + y1 - 1, 'fire1').line(x + x0, y + y0 + 1, x + x1, y + y1 + 1, 'fire1');
  }
  for (const [x0, y0, x1, y1] of strokes) {
    canvas.line(x + x0, y + y0, x + x1, y + y1, 'fire3').line(x + x0 + 1, y + y0, x + x1 + 1, y + y1, 'fire4');
  }
  return canvas;
};

/** Tufts of fur standing up along a line of points. */
const bristles = (width: number, height: number, points: readonly (readonly [number, number])[], size: number): Canvas => {
  const canvas = new Canvas(width, height);
  points.forEach(([x, y], index) => {
    const tall = size * (0.7 + noise(index, 4, 6) * 0.7);
    canvas.polygon([[x - 4, y + 5], [x + 3, y - tall], [x + 4, y + 5]], index % 2 === 0 ? 'bark1' : 'bark0');
    canvas.line(x - 2, y + 2, x + 3, Math.round(y - tall), 'bark2');
  });
  return canvas.outline('ink');
};

/** Gnawbrand, the barrow rat, with someone's crown caught on one ear. */
export const gnawbrand = (): Canvas => {
  const [width, height] = [148, 112] as const;
  const canvas = bristles(width, height, Array.from({ length: 21 }, (_, index) => {
    const t = index / 20;
    return [46 + t * 78, 24 - Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 9 + t ** 3 * 28] as const;
  }), 6);
  const body = sculpt(width, height, [
    // Tail
    { ramp: PINK, balls: limb([122, 78, -8, 7], [136, 88, -8, 5.4], [143, 76, -8, 4.4], [137, 62, -8, 3.4], [142, 48, -8, 2.2], [138, 40, -8, 1.2]), rough: 0.2, glow: -0.12 },
    // Far legs
    { ramp: RAT_FAR, balls: limb([52, 72, -16, 9], [42, 90, -16, 6], [34, 100, -14, 5]) },
    { ramp: RAT_FAR, balls: limb([104, 84, -16, 10], [92, 98, -16, 6]) },
    // Body: a hunched back and a heavy head held low
    { ramp: FUR, balls: limb([54, 54, 0, 24], [74, 42, 0, 29], [98, 52, 0, 28], [112, 68, 0, 20]), rough: 0.18 },
    { ramp: ['bark1', 'bark2', 'bark3', 'bark4'], balls: limb([50, 76, 10, 9], [68, 84, 8, 12], [88, 86, 6, 10]), rough: 0.3, glow: -0.16 },
    { ramp: FUR, balls: limb([48, 50, 12, 19], [34, 52, 20, 15], [22, 56, 25, 10.5], [13, 60, 27, 7]), rough: 0.2, glow: 0.03 },
    // Lower jaw
    { ramp: FUR, balls: limb([38, 68, 18, 8], [26, 76, 20, 5.4], [17, 78, 20, 3.6]), rough: 0.2, glow: -0.05 },
    { ramp: PINK, balls: [{ x: 6.5, y: 59, z: 32, r: 3.8 }] },
    // Ears
    { ramp: FUR, balls: [{ x: 50, y: 27, z: 24, r: 10 }], rough: 0.14 },
    { ramp: PINK, balls: [{ x: 48.6, y: 29, z: 31, r: 6.4 }], glow: -0.16, rough: 0.14 },
    { ramp: RAT_FAR, balls: [{ x: 31, y: 34, z: 10, r: 7 }] },
    // Near legs
    { ramp: FUR, balls: limb([112, 78, 20, 17], [106, 94, 24, 8], [97, 101, 26, 6]), rough: 0.22, glow: 0.05 },
    { ramp: FUR, balls: limb([62, 68, 24, 12], [56, 86, 27, 7.6], [48, 98, 29, 6]), rough: 0.22, glow: 0.05 },
    ...[[40, 101], [88, 103], [27, 101]].map(([x, y], index): Part => ({
      ramp: index === 2 ? ['skin0', 'skin0', 'skin1'] : PINK,
      balls: [0, 1, 2, 3].flatMap((i) => limb([(x as number) + i * 4.6, y as number, index === 2 ? -8 : 32, 2.6], [(x as number) + i * 4.6 - 3, (y as number) + 3, index === 2 ? -8 : 33, 1.8])),
    })),
    ...[[37, 104], [85, 106]].map(([x, y]): Part => ({
      ramp: CREAM,
      balls: [0, 1, 2, 3].flatMap((i) => limb([(x as number) + i * 4.6, y as number, 35, 1.5], [(x as number) + i * 4.6 - 4, (y as number) + 3, 35, 0.7])),
    })),
  ]);
  canvas.draw(body.outline('ink'), 0, 0);

  // Open mouth with four long teeth
  canvas.polygon([[11, 67], [22, 68], [36, 66], [32, 73], [19, 76], [12, 73]], 'fire0');
  canvas.line(20, 73, 30, 71, 'skin0').line(21, 74, 30, 72, 'skin1');
  canvas.box(9, 65, 5, 12, 'stone4', 'ink').box(13, 65, 5, 11, 'bark4', 'ink').rect(10, 66, 1, 9, 'stone4').rect(13, 74, 4, 1, 'bark3');
  canvas.box(20, 71, 3, 6, 'bark4', 'ink').rect(26, 67, 2, 3, 'stone4').rect(31, 66, 2, 3, 'stone4');
  // Small eyes, lit by the brand
  canvas.ellipse(31, 47, 5, 3.6, 'ink').ellipse(30.4, 47, 3.4, 2.4, 'fire2').ellipse(30, 46.6, 2, 1.6, 'fire4').set(30, 46, 'stone4');
  canvas.line(24, 41, 37, 44, 'ink').line(24, 42, 37, 45, 'bark0');
  // Whiskers and scars
  canvas.line(14, 60, 0, 52, 'stone2').line(14, 62, 1, 64, 'stone2').line(16, 63, 3, 71, 'stone1');
  canvas.line(40, 57, 46, 63, 'skin0').line(43, 55, 49, 61, 'skin0');
  // The crown, bent around an ear
  const crown = new Canvas(width, height)
    .polygon([[40, 20], [59, 12], [61, 19], [43, 27]], 'fire3')
    .polygon([[40, 20], [39, 12], [45, 18]], 'fire4')
    .polygon([[46, 18], [47, 8], [53, 15]], 'fire4')
    .polygon([[53, 15], [57, 5], [60, 13]], 'fire4')
    .line(43, 26, 61, 18, 'bark2')
    .rect(46, 19, 2, 2, 'sky2')
    .rect(53, 16, 2, 2, 'fire1');
  canvas.draw(crown.outline('ink'), 0, 0);
  return brand(canvas, 82, 38);
};

/** Every enemy, by the name of its entry in the content. */
export function buildEnemies(): Record<string, Canvas> {
  return {
    'cellar-rat': cellarRat(),
    'flour-moth': flourMoth(),
    'barrel-beetle': barrelBeetle(),
    sporecap: sporecap(),
    candlewisp: candlewisp(),
    'burrow-thief': burrowThief(),
    gnawbrand: gnawbrand(),
  };
}
