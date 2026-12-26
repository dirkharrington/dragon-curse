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

/** The open Vale: mountains, a river and far away the towers of the capital. */
const vale = (): Canvas => {
  const { width, height } = VIEW;
  const canvas = new Canvas(width, height);
  const hills = (x: number, seed: number, base: number, high: number): number =>
    base - Math.abs(Math.sin(x / 47 + seed)) * high * 0.6 - smooth(x / 24, seed, 300) * high * 0.6;
  canvas.paint((x, y) => {
    if (y < FLOOR) {
      // Sky with two layers of cloud
      const cloud = smooth(x / 34, y / 7, 301) * 0.7 + smooth(x / 13, y / 4, 302) * 0.3;
      if (cloud > 0.62 && y < 62) return cloud > 0.7 + (dither(x, y) - 0.5) * 0.06 ? 'stone4' : 'stone3';
      return shade(['sky1', 'sky2', 'sky3', 'stone4'], 0.24 + (y / FLOOR) * 0.62, x, y);
    }
    const [u, v] = onFloor(x, y);
    const blade = (smooth(u / 1.3, v / 2, 303) - 0.5) * 0.34 + (smooth(u / 9, v / 16, 304) - 0.5) * 0.4;
    return shade(['leaf0', 'leaf1', 'leaf2', 'leaf2', 'leaf3'], 0.44 + (y - FLOOR) / 420 + blade, x, y);
  });
  // Mountains, one row behind the other
  canvas.paint((x, y, current) => {
    const far = 74 - Math.abs(((x + 40) % 96) - 48) * -0.1 - Math.max(0, 40 - Math.abs(((x + 30) % 110) - 55)) * 0.85 - noise(x >> 2, 0, 305) * 4;
    if (y >= FLOOR || y < far) return current;
    const isSnow = y < far + 8 + noise(x >> 1, 1, 305) * 6 && far < 52;
    const isLit = ((x + 30) % 110) - 55 < Math.sin(y / 5) * 3;
    return isSnow ? (isLit ? 'stone4' : 'stone3') : isLit ? 'stone2' : 'stone1';
  });
  // The capital
  for (const [x, tall] of [[288, 20], [296, 28], [304, 18], [310, 14]] as const) {
    canvas.rect(x, 80 - tall, 6, tall, 'stone3').rect(x + 4, 80 - tall, 2, tall, 'stone2').polygon([[x - 1, 81 - tall], [x + 3, 72 - tall], [x + 7, 81 - tall]], 'sky1');
  }
  canvas.rect(280, 74, 42, 8, 'stone2').rect(280, 74, 42, 1, 'stone4');
  canvas.paint((x, y, current) => {
    const [back, front] = [hills(x, 1, 86, 14), hills(x, 4, 91, 11)];
    if (y >= FLOOR + 3 || y < Math.min(back, front)) return current;
    if (y >= front) return y < front + 1.4 ? 'leaf3' : noise(x >> 1, y, 306) > 0.8 ? 'leaf1' : 'leaf2';
    return y < back + 1.4 ? 'leaf2' : noise(x >> 1, y, 307) > 0.86 ? 'leaf0' : 'leaf1';
  });
  // The road runs from the front into the hills
  canvas.paint((x, y, current) => {
    if (y < FLOOR + 1) return current;
    const deep = (y - FLOOR) / (height - FLOOR);
    const middle = 262 - deep * 170 + Math.sin(deep * 5) * 14;
    const half = 3 + deep * 50;
    const across = Math.abs(x - middle) + (noise(x >> 1, y, 308) - 0.5) * 3;
    if (across > half) return current;
    if (across > half - 1.6) return 'bark1';
    return shade(['bark2', 'bark3', 'bark3', 'bark4'], 0.5 + (noise(x >> 1, y >> 1, 309) - 0.5) * 0.5, x, y);
  });
  // Tufts in the foreground
  for (let index = 0; index < 46; index += 1) {
    const x = Math.floor(noise(index, 0, 310) * width);
    const y = FLOOR + 14 + Math.floor(noise(index, 1, 310) * (height - FLOOR - 16));
    const tall = 3 + Math.round((y - FLOOR) / 18);
    if (canvas.get(x, y)?.startsWith('leaf') !== true) continue;
    for (const lean of [-2, 0, 2]) canvas.line(x + lean, y, Math.round(x + lean * 1.8), y - tall, lean === 0 ? 'leaf4' : 'leaf3');
  }
  return canvas;
};

/** The great hall on the day of the jubilee, while it burns. */
const hall = (): Canvas => {
  const lights = [[192, 40, 230, 0.5], [40, 96, 120, 0.42], [350, 92, 120, 0.42]] as const;
  const canvas = new Canvas(VIEW.width, VIEW.height).paint((x, y) => {
    const light = 0.16 + lit(x, y, lights);
    if (y < FLOOR) {
      const course = Math.floor(y / 10);
      const along = (x + (course % 2) * 11) % 22;
      const isJoint = y % 10 === 9 || along === 21;
      const tone = noise(Math.floor((x + (course % 2) * 11) / 22), course, 320) * 0.12;
      return shade(['dusk', 'stone0', 'stone1', 'stone2', 'stone3'], light + tone - (isJoint ? 0.2 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const isLight = (Math.floor(u / 11) + Math.floor(v / 11)) % 2 === 0;
    const isCarpet = Math.abs(u - 400) < 13;
    if (isCarpet) return Math.abs(u - 400) > 11.6 ? 'fire4' : shade(['fire0', 'fire0', 'fire1', 'fire1', 'fire2'], light + 0.06, x, y);
    return shade(['dusk', 'stone0', 'stone1', 'stone2', 'stone3'], light * 0.95 + (isLight ? 0.1 : -0.06), x, y);
  });
  // The hole in the roof, and the evening behind it
  canvas.paint((x, y, current) => {
    const edge = 30 + Math.sin(x / 7) * 4 + noise(x >> 2, 0, 321) * 9 - Math.abs(x - 192) * 0.24;
    if (y > edge || Math.abs(x - 192) > 116) return current;
    if (y > edge - 2.5) return 'ink';
    const smoke = smooth(x / 26, y / 7, 322);
    return smoke > 0.6 ? 'dusk' : shade(['plum0', 'fire0', 'fire1', 'fire2', 'fire3'], 0.1 + (y / 34) * 0.8 + smoke * 0.2, x, y);
  });
  // Tall windows and what is left of the banners
  for (const cx of [62, 322]) {
    canvas.paint((x, y, current) => {
      const inside = Math.abs(x - cx) < 11 && (y > 40 || Math.hypot(x - cx, y - 40) < 11) && y < 78;
      if (!inside) return current;
      const isLead = Math.abs(x - cx) > 9 || (x - cx) % 5 === 0 || y % 8 === 0;
      const pane = noise(Math.floor((x - cx) / 5), y >> 3, 323);
      return isLead ? 'ink' : pane > 0.66 ? 'fire3' : pane > 0.4 ? 'plum1' : pane > 0.2 ? 'sky1' : 'fire1';
    });
  }
  // Pillars, one of them broken off
  for (const [cx, top] of [[22, 0], [104, 0], [282, 46], [362, 0]] as const) {
    canvas.paint((x, y, current) => {
      const across = (x + 0.5 - cx) / 10;
      const ragged = top + (top === 0 ? 0 : noise(x, 0, 324) * 9);
      if (Math.abs(across) > 1.3 || y < ragged || y > FLOOR + 9) return current;
      const isBase = y > FLOOR + 1;
      if (Math.abs(across) > 1 && !isBase) return current;
      if (Math.abs(across) > (isBase ? 1.2 : 0.9) || y === FLOOR + 9) return 'ink';
      return shade(['stone0', 'stone1', 'stone2', 'stone3', 'stone4'], 0.62 - across * 0.3 + (Math.sin(across * 9) > 0.3 ? 0.08 : -0.04), x, y);
    });
  }
  // Fire along the walls
  for (const [cx, wide, tall] of [[46, 34, 30], [84, 18, 16], [132, 14, 12], [250, 16, 13], [304, 24, 22], [340, 36, 32]] as const) {
    canvas.paint((x, y, current) => {
      const across = Math.abs(x + 0.5 - cx) / (wide / 2);
      const up = (FLOOR + 9 - y) / tall;
      if (up < 0 || up > 1 || across > 1) return current;
      const heat = 1 - across ** 2 - up * (0.75 + noise(x >> 1, cx, 325) * 0.6);
      return heat > 0.66 ? 'stone4' : heat > 0.44 ? 'fire4' : heat > 0.2 ? 'fire3' : heat > 0 ? 'fire2' : current;
    });
  }
  // Sparks
  for (let index = 0; index < 60; index += 1) {
    const [x, y] = [Math.floor(noise(index, 0, 326) * VIEW.width), Math.floor(noise(index, 1, 326) * 120)];
    canvas.set(x, y, index % 3 === 0 ? 'fire4' : 'fire2');
  }
  return canvas;
};

/** Halls of the dead, lit by flames that give no warmth. */
const crypt = (): Canvas => {
  const lights = [[52, 40, 110, 0.5], [332, 40, 110, 0.5], [192, 130, 200, 0.4], [192, 30, 90, 0.2]] as const;
  const canvas = new Canvas(VIEW.width, VIEW.height).paint((x, y) => {
    const light = 0.06 + lit(x, y, lights);
    if (y < FLOOR) {
      const bay = ((x + 26) % 70) - 35;
      const isNiche = Math.abs(bay) < 20 && y > 26 && (y > 42 || Math.hypot(bay, (y - 42) * 1.25) < 20) && y < 80;
      if (isNiche) {
        const isBed = y > 66;
        if (y === 66) return 'stone1';
        return isBed ? shade(['ink', 'dusk', 'stone0', 'stone1'], light * 0.9, x, y) : dither(x, y) > 0.94 ? 'sky0' : 'ink';
      }
      const course = Math.floor(y / 9);
      const isJoint = y % 9 === 8 || (x + (course % 2) * 12) % 24 === 23;
      const rib = Math.abs(bay) > 29 ? 0.14 : 0;
      return shade(['ink', 'dusk', 'sky0', 'stone0', 'stone1'], light + rib + noise(Math.floor((x + (course % 2) * 12) / 24), course, 330) * 0.12 - (isJoint ? 0.24 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const isJoint = v % 14 < 0.1 * v ** 0.5 + 0.4 || (u + Math.floor(v / 14) * 7) % 16 < 0.5;
    const tone = noise(Math.floor((u + Math.floor(v / 14) * 7) / 16), Math.floor(v / 14), 331) * 0.16;
    return shade(['ink', 'dusk', 'sky0', 'stone0', 'stone1'], light * 0.96 + tone - (isJoint ? 0.24 : 0), x, y);
  });
  // Skulls and shrouded sleepers in the niches
  for (let bay = 0; bay < 6; bay += 1) {
    const x = 9 + bay * 70;
    canvas.rect(x - 14, 61, 26, 5, 'stone1').rect(x - 14, 61, 26, 1, 'stone2').ellipse(x - 13, 61, 4, 3.6, 'stone2').set(x - 15, 61, 'ink').set(x - 12, 61, 'ink');
  }
  // Torches that burn blue
  for (const x of [52, 332]) {
    canvas.paint((px, py, current) => {
      const far = Math.hypot(px - x, (py - 32) * 0.9);
      return far < 20 && dither(px, py) > 0.4 + far / 30 && py < FLOOR ? 'sky1' : current;
    });
    canvas.rect(x - 1, 38, 3, 14, 'stone1').rect(x - 4, 37, 9, 3, 'stone0').ellipse(x, 32, 3.4, 5, 'sky2').ellipse(x, 33, 2, 3, 'sky3').set(x, 26, 'sky2').set(x, 34, 'stone4');
  }
  return canvas;
};

/** Deep in Thornwood, where the light has to ask its way down. */
const wood = (): Canvas => {
  const { width, height } = VIEW;
  // Where the sun comes through the leaves
  const shafts = [[96, 26], [214, 40], [318, 20]] as const;
  const ray = (x: number, y: number): number =>
    shafts.reduce((sum, [sx, wide]) => sum + Math.max(0, 1 - Math.abs(x - sx - (y - 40) * 0.34) / wide) * 0.26, 0);
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y < FLOOR) {
      const haze = 0.34 + Math.exp(-(((y - 70) / 34) ** 2)) * 0.34 + ray(x, y) * 0.8;
      return shade(['ink', 'leaf0', 'leaf0', 'leaf1', 'leaf2', 'leaf3'], haze * 0.86 + (smooth(x / 9, y / 7, 340) - 0.5) * 0.12, x, y);
    }
    const [u, v] = onFloor(x, y);
    const blade = (smooth(u / 1.2, v / 2, 341) - 0.5) * 0.3 + (smooth(u / 8, v / 14, 342) - 0.5) * 0.4;
    return shade(['ink', 'leaf0', 'leaf1', 'leaf1', 'leaf2', 'leaf3'], 0.36 + blade + ray(x, y) * 1.3, x, y);
  });
  // Trunks, the far ones first and pale with mist
  const trunk = (cx: number, half: number, foot: number, ramp: Ramp, seed: number): void => {
    canvas.paint((x, y, current) => {
      if (y > foot) return current;
      const flare = Math.max(0, (y - foot + 16) / 16) ** 2 * half * 0.9;
      const bend = Math.sin(y / 31 + seed) * half * 0.24;
      const across = (x + 0.5 - cx - bend) / (half + flare);
      if (Math.abs(across) > 1) return current;
      if (Math.abs(across) > 1 - 1.3 / half) return ramp[0];
      const ridge = Math.sin(x * 0.9 + Math.sin(y * 0.13 + seed) * 2) * 0.12;
      return shade(ramp, 0.62 - across * 0.34 + ridge + (noise(x, y >> 2, 343 + seed) - 0.5) * 0.14, x, y);
    });
  };
  for (const [cx, half] of [[30, 5], [78, 4], [128, 5], [168, 4], [236, 5], [276, 4], [330, 5], [366, 4]] as const) trunk(cx, half, FLOOR + 1, ['leaf0', 'leaf0', 'leaf1', 'leaf1'], cx);
  for (const [cx, half] of [[58, 9], [150, 7], [258, 8], [350, 9]] as const) trunk(cx, half, FLOOR + 6, ['ink', 'bark0', 'bark0', 'bark1', 'bark2'], cx);
  for (const [cx, half] of [[4, 19], [384, 21]] as const) trunk(cx, half, FLOOR + 22, ['ink', 'bark0', 'bark1', 'bark2', 'bark3'], cx);
  // A roof of leaves
  canvas.paint((x, y, current) => {
    const edge = 17 + Math.sin(x / 23) * 6 + smooth(x / 8, 0, 344) * 16 + Math.abs(x - 192) * 0.07;
    if (y > edge) return current;
    const leaves = smooth(x / 5, y / 4, 345) + ray(x, y) * 0.5 - (edge - y < 3 ? 0.3 : 0);
    return shade(['ink', 'leaf0', 'leaf0', 'leaf1', 'leaf2'], leaves * 0.8 + 0.06, x, y);
  });
  // Ferns, and mushrooms that glow a little
  for (let index = 0; index < 26; index += 1) {
    const x = Math.floor(noise(index, 0, 346) * width);
    const y = FLOOR + 5 + Math.floor(noise(index, 1, 346) ** 2 * 70);
    const size = 4 + (y - FLOOR) / 9;
    for (const [dx, dy] of [[-1, -0.3], [-0.7, -0.8], [0, -1.1], [0.7, -0.8], [1, -0.3]] as const) {
      canvas.line(x, y, Math.round(x + dx * size), Math.round(y + dy * size), dx === 0 ? 'leaf3' : 'leaf2');
    }
  }
  for (const [x, y] of [[36, 104], [41, 107], [300, 99], [340, 118], [346, 121], [352, 117]] as const) {
    canvas.rect(x, y, 2, 4, 'stone3').ellipse(x + 1, y, 3.4, 2.2, 'sky2').set(x, y - 1, 'sky3').set(x + 1, y - 1, 'stone4');
  }
  return canvas;
};

/** Among the roots of the Hollow Oak, where the names are kept. */
const roots = (): Canvas => {
  const lights = [[192, 46, 150, 0.56], [58, 92, 96, 0.34], [330, 92, 96, 0.34], [192, 150, 220, 0.3]] as const;
  const canvas = new Canvas(VIEW.width, VIEW.height).paint((x, y) => {
    const light = 0.05 + lit(x, y, lights);
    if (y < FLOOR) {
      // Rings of wood around the hollow
      const ring = Math.sin(Math.hypot((x - 192) * 0.55, (y - 50) * 1.3) * 0.62 + smooth(x / 30, y / 16, 350) * 4);
      return shade(['ink', 'bark0', 'bark0', 'bark1', 'bark2', 'bark3'], light + ring * 0.1 - (ring < -0.86 ? 0.14 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const grain = Math.sin(v * 1.1 + smooth(u / 9, v / 9, 351) * 5) * 0.1 + (smooth(u / 2, v / 2, 352) - 0.5) * 0.16;
    return shade(['ink', 'bark0', 'bark1', 'bark1', 'bark2', 'bark3'], light + grain + 0.06, x, y);
  });
  // Roots hang down like the ribs of something
  for (const [cx, half, long, lean] of [[24, 13, 96, 16], [78, 8, 74, -10], [122, 6, 48, 8], [262, 6, 52, -8], [306, 8, 78, 10], [364, 14, 98, -18]] as const) {
    canvas.paint((x, y, current) => {
      if (y > long) return current;
      const thin = half * (1 - (y / long) * 0.72);
      const across = (x + 0.5 - cx - Math.sin(y / 19 + cx) * 4 - (y / long) * lean) / thin;
      if (Math.abs(across) > 1) return current;
      if (Math.abs(across) > 1 - 1.4 / thin) return 'ink';
      return shade(['bark0', 'bark1', 'bark2', 'bark3'], 0.2 + lit(x, y, lights) * 0.6 - across * 0.24 + (noise(x, y >> 2, 353) - 0.5) * 0.16, x, y);
    });
  }
  // Names in the wood, row upon row, most of them gone dark
  for (let row = 0; row < 9; row += 1) {
    for (let word = 0; word < 15; word += 1) {
      const [x, y] = [138 + Math.floor((noise(word, row, 354) * 0.6 + word) * 7.4), 14 + row * 7];
      const long = 2 + Math.floor(noise(word, row, 355) * 4);
      if (Math.hypot((x - 192) * 0.9, (y - 44) * 1.2) > 52) continue;
      canvas.rect(x, y, long, 1, noise(word, row, 356) > 0.8 ? 'fire4' : noise(word, row, 356) > 0.62 ? 'fire2' : 'bark0');
    }
  }
  // Old sap that still gives light
  for (const [x, y, r] of [[52, 92, 15], [334, 94, 17]] as const) {
    canvas.paint((px, py, current) => {
      const far = Math.hypot(px - x, (py - y) * 2.7) / r;
      return far > 1 ? current : far > 0.86 ? 'bark0' : far > 0.7 ? 'fire2' : far > 0.36 ? 'fire3' : 'fire4';
    });
  }
  return canvas;
};

/** The places where battles are fought, by name. */
export function buildBackdrops(): Record<string, Canvas> {
  return { cellar: cellar(), barrow: barrow(), vale: vale(), hall: hall(), crypt: crypt(), wood: wood(), roots: roots() };
}
