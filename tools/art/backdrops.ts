import { VIEW } from '../../src/game/presenters/view';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

/** Where the wall of a backdrop meets the floor. */
const FLOOR = 88;

/** Picks a colour by brightness, with a little dithering between two steps. */
const shade = (ramp: Ramp, value: number, x: number, y: number): Colour => {
  const step = value * ramp.length - 0.5 + (dither(x, y) - 0.5) * 0.9;
  return ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(step)))] as Colour;
};

/** How bright a pixel is, given lights as [x, y, reach, strength]. */
const lit = (x: number, y: number, lights: readonly (readonly [number, number, number, number])[]): number =>
  lights.reduce(
    (sum, [lx, ly, reach, strength]) => sum + strength * Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * 1.25) / reach),
    0,
  );

/** The point of the floor that a pixel shows, so that its pattern runs into the distance. */
const onFloor = (x: number, y: number): readonly [number, number] => {
  const depth = 900 / (y - FLOOR + 9);
  return [((x - VIEW.width / 2) * depth) / 42 + 400, depth * 2.4];
};

/** Noise without edges, for ground that has no pattern. */
const smooth = (x: number, y: number, seed: number): number => {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - left, y - top].map((part) => part * part * (3 - 2 * part)) as [number, number];
  const row = (at: number): number => noise(left, at, seed) * (1 - a) + noise(left + 1, at, seed) * a;
  return row(top) * (1 - b) + row(top + 1) * b;
};

const lantern = (canvas: Canvas, x: number, y: number): Canvas =>
  canvas
    .rect(x + 3, y - 8, 1, 6, 'stone1')
    .box(x, y - 2, 7, 10, 'fire4', 'ink')
    .rect(x + 2, y, 3, 5, 'stone4')
    .rect(x - 1, y - 3, 9, 1, 'stone1')
    .rect(x - 1, y + 8, 9, 1, 'stone1');

const cellar = (): Canvas => {
  const lights = [[74, 34, 150, 0.62], [312, 34, 150, 0.62], [192, 150, 190, 0.4]] as const;
  const canvas = new Canvas(VIEW.width, VIEW.height).paint((x, y) => {
    const light = 0.08 + lit(x, y, lights);
    if (y < FLOOR) {
      // Two dark arches in a wall of bricks
      const arch = [122, 262].some(
        (cx) => Math.abs(x - cx) < 25 && (y > 42 || Math.hypot(x - cx, (y - 42) * 1.2) < 25),
      );
      if (arch) return y > 70 && dither(x, y) > 0.9 ? 'dusk' : 'ink';
      const rim = [122, 262].some(
        (cx) => Math.abs(x - cx) < 32 && (y > 42 || Math.hypot(x - cx, (y - 42) * 1.2) < 32),
      );
      const course = Math.floor(y / 8);
      const along = (x + (course % 2) * 9) % 18;
      const isJoint = y % 8 === 7 || along === 17;
      const tone = noise(Math.floor((x + (course % 2) * 9) / 18), course, 11) * 0.14;
      return shade(['ink', 'dusk', 'stone0', 'stone1', 'stone2'], light + tone + (rim ? 0.14 : 0) - (isJoint ? 0.26 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const row = Math.floor(v / 9);
    const isJoint = v % 9 < 0.09 * v ** 0.5 + 0.35 || (u + row * 6) % 13 < 0.5;
    const tone = noise(Math.floor((u + row * 6) / 13), row, 12) * 0.16;
    return shade(['ink', 'dusk', 'stone0', 'stone1', 'stone2'], light * 0.95 + tone - (isJoint ? 0.24 : 0), x, y);
  });
  // Barrels and sacks along the wall
  for (const [cx, r] of [[22, 19], [354, 22], [386, 19]] as const) {
    canvas.paint((x, y, current) => {
      const far = Math.hypot(x - cx, y - (FLOOR + 4 - r));
      if (far > r) return current;
      if (far > r - 2) return 'ink';
      if (far > r - 5) return y < FLOOR - r ? 'stone2' : 'stone0';
      return x % 7 === 0 ? 'bark0' : shade(['bark0', 'bark1', 'bark2', 'bark3'], 0.75 - far / r / 2 + (y < FLOOR - r ? 0.12 : 0), x, y);
    });
  }
  return lantern(lantern(canvas, 71, 28), 309, 28);
};

const barrow = (): Canvas => {
  const lights = [[192, 96, 210, 0.66], [60, 60, 80, 0.2], [330, 60, 80, 0.2]] as const;
  const canvas = new Canvas(VIEW.width, VIEW.height).paint((x, y) => {
    const light = lit(x, y, lights);
    const edge = FLOOR - 4 + Math.sin(x / 21) * 3 + noise(x >> 3, 0, 21) * 3;
    if (y < edge) {
      const lump = Math.sin(x / 17 + Math.sin(y / 11) * 1.7) * Math.cos(y / 13 + Math.sin(x / 29) * 1.3);
      const crack = Math.abs(Math.sin(x / 37 + y / 23) * Math.cos(x / 19 - y / 31)) < 0.035;
      return shade(['ink', 'dusk', 'bark0', 'bark1', 'bark2'], light * 0.92 + lump * 0.12 + (noise(x >> 1, y >> 1, 22) - 0.5) * 0.12 - (crack ? 0.2 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const clod = (smooth(u / 2.6, v / 5, 23) - 0.5) * 0.26 + (smooth(u / 0.9, v / 2, 26) - 0.5) * 0.14;
    return shade(['ink', 'bark0', 'bark1', 'bark1', 'bark2'], light + clod + 0.04, x, y);
  });
  // Teeth of rock from the ceiling
  for (const [cx, long, wide] of [[30, 34, 11], [58, 22, 8], [104, 14, 7], [286, 18, 8], [322, 40, 12], [352, 24, 9]] as const) {
    canvas.paint((x, y, current) => {
      const width = wide * (1 - y / long);
      if (y >= long || Math.abs(x - cx) > width) return current;
      if (Math.abs(x - cx) > width - 1.2) return 'ink';
      return x < cx - width * 0.3 ? 'bark2' : x < cx + width * 0.3 ? 'bark1' : 'bark0';
    });
  }
  // Standing stones, one of them fallen
  for (const [cx, tall, wide] of [[84, 46, 11], [128, 36, 9], [262, 38, 9], [306, 50, 12]] as const) {
    canvas.paint((x, y, current) => {
      const top = FLOOR + 5 - tall;
      const lean = (y - top) / tall;
      const width = wide * (0.72 + lean * 0.28) * (y < top + 5 ? Math.sqrt(Math.max(0, (y - top) / 5)) : 1);
      const across = (x - cx) / Math.max(0.1, width);
      if (y < top || y > FLOOR + 5 || Math.abs(across) > 1) return current;
      if (Math.abs(across) > 1 - 1.4 / width || y === FLOOR + 5) return 'ink';
      const isRune = Math.abs(across) < 0.35 && y > top + 9 && y < FLOOR - 6 && noise((x - cx) >> 1, y >> 1, 24) > 0.72;
      return isRune ? 'sky2' : shade(['dusk', 'stone0', 'stone1', 'stone2', 'stone3'], 0.62 - across * 0.3 + (noise(x >> 1, y >> 1, 25) - 0.5) * 0.2, x, y);
    });
  }
  return canvas;
};

/** The places where battles are fought, by name. */
export function buildBackdrops(): Record<string, Canvas> {
  return { cellar: cellar(), barrow: barrow() };
}
