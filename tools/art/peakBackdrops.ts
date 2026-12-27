import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import type { Ramp } from './palette';

const { width, height } = VIEW;
const SMOKE: Ramp = ['ink', 'dusk', 'stone0', 'stone1'];
const ASH: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const RED_STONE: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];
const FIRE: Ramp = ['fire0', 'fire1', 'fire2', 'fire3', 'fire4'];

/** How far a pixel of the floor is from the nearest crack, on a pattern of plates. */
const crackAt = (u: number, v: number, seed: number): number => {
  let [first, second] = [9, 9];
  for (let row = -1; row <= 1; row += 1) {
    for (let column = -1; column <= 1; column += 1) {
      const [cx, cy] = [Math.floor(u) + column, Math.floor(v) + row];
      const far = Math.hypot(u - cx - noise(cx, cy, seed), v - cy - noise(cx, cy, seed + 1));
      if (far < first) [first, second] = [far, first];
      else if (far < second) second = far;
    }
  }
  return second - first;
};

/** The slopes of Ashen Peak. The mountain stands behind them, and has all day. */
const ashSlopes = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y >= FLOOR - 3 + Math.sin(x / 34) * 3) {
      const [u, v] = onFloor(x, Math.max(FLOOR, y));
      const isStone = smooth(u / 3, v / 3, 2201) > 0.72;
      return shade(ASH, 0.5 + (smooth(u / 5, v / 5, 2200) - 0.5) * 0.5 + (isStone ? 0.14 : 0) + (y - FLOOR) * 0.0008, x, y);
    }
    // The peak itself, with the light of the crater on the underside of the smoke
    const slope = Math.abs(x - 250) * (x < 250 ? 0.46 : 0.62);
    const top = 20 + Math.max(0, slope - 9) + Math.sin(x / 7) * 1.6 + noise(x >> 2, 1, 2202) * 3;
    if (y > top) {
      const vein = Math.abs(x - 240 - Math.sin(y / 9) * 9 + (y - 30) * 0.7);
      if (y > 27 && vein < 1.3) return vein < 0.6 ? 'fire3' : 'fire1';
      if (x > 236 && x < 262 && y < top + 2) return 'fire3';
      // Ridges run down from the top, wider apart the lower they get.
      const fold = Math.sin(((x - 250) / (12 + (y - 16) * 0.55)) * 7 + smooth(x / 14, y / 10, 2205) * 2.4);
      return shade(SMOKE, 0.42 + fold * 0.12 + (x < 250 ? 0.05 : -0.04) + (y - top) * 0.002, x, y);
    }
    const smoke = smooth(x / 34 + y / 60, y / 13, 2203) * 0.7 + smooth(x / 12, y / 7, 2204) * 0.3;
    const glow = Math.max(0, 1 - Math.hypot((x - 250) / 120, (y - 14) / 44));
    if (glow * smoke > 0.3) return shade(['fire0', 'fire1', 'fire2'], glow * smoke * 1.3 - 0.1, x, y);
    return shade(['dusk', 'plum0', 'fire0', 'stone0'], 0.1 + smoke * 0.5 + (y / FLOOR) * 0.4, x, y);
  });
  // What is left of the wood
  for (const [x, foot, tall] of [[24, 98, 46], [52, 92, 30], [356, 98, 40], [334, 92, 26]] as const) {
    canvas.line(x, foot, x + 1, foot - tall, 'ink').line(x + 1, foot, x + 2, foot - tall + 3, 'ink').line(x + 2, foot, x + 2, foot - (tall >> 1), 'ink');
    for (let at = 0.3; at < 0.95; at += 0.16) {
      const y = Math.round(foot - tall * at);
      const long = Math.round((1 - at) * tall * 0.34) + 2;
      canvas.line(x + 1, y, x - long, y + 4, 'ink').line(x + 1, y + 2, x + 2 + long, y + 7, 'ink');
    }
  }
  return canvas;
};

/** The halls of the keepers. Copper runs along the walls, up and down, like something that is sung. */
const keepersHalls = (): Canvas => {
  const lights = [[76, 40, 110, 0.5], [308, 40, 110, 0.5], [192, 88, 120, 0.36]] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.12 + lit(x, y, lights);
    if (y < FLOOR) {
      const across = Math.abs(x + 0.5 - 192);
      // The way on: an arch as high as something with folded wings, and a glow at the end of it
      const arch = Math.hypot(across, Math.max(0, 48 - y) * 1.1);
      if (arch < 40) {
        if (arch > 36) return x < 192 ? 'fire4' : 'fire3';
        if (arch > 33) return 'bark0';
        const deep = Math.max(0, 1 - Math.hypot(across / 26, (y - 84) / 40));
        return deep > 0.16 ? shade(['dusk', 'fire0', 'fire1', 'fire2'], deep * 0.9, x, y) : 'ink';
      }
      // Two lines of copper, and a stud on every note
      for (const [line, seed] of [[24, 0], [62, 2]] as const) {
        const wave = line + Math.sin((x + seed * 19) / 15) * 5;
        if (Math.hypot((((x + seed * 19) % 24) + 24) % 24 - 12, y - line - Math.sin((x - (((x + seed * 19) % 24) - 12) + seed * 19) / 15) * 5) < 2) return 'fire4';
        if (Math.abs(y - wave) < 0.8) return light > 0.4 ? 'fire3' : 'bark2';
      }
      const row = Math.floor(y / 15);
      const joint = y % 15 === 14 || (x + (row % 2) * 21) % 42 === 0;
      return shade(RED_STONE, light + (noise(Math.floor((x + (row % 2) * 21) / 42), row, 2210) - 0.5) * 0.14 - (joint ? 0.16 : 0) + (y % 15 === 0 ? 0.07 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    const isJoint = Math.abs(u / 6 - Math.round(u / 6)) < 0.03 || Math.abs(v / 4 - Math.round(v / 4)) < 0.05;
    const worn = Math.max(0, 1 - Math.abs(x - 192) / (44 + (y - FLOOR) * 1.4)) * 0.16;
    return shade(RED_STONE, light * 0.7 + 0.12 + worn + (smooth(u / 3, v / 3, 2211) - 0.5) * 0.16 - (isJoint ? 0.18 : 0) - (y < FLOOR + 3 ? 0.14 : 0), x, y);
  });
  // Coals in copper cups, that nobody has had to look after
  for (const x of [76, 308]) {
    canvas.rect(x - 1, 46, 3, 44, 'bark1').rect(x - 1, 46, 1, 44, 'fire3').polygon([[x - 9, 38], [x + 9, 38], [x + 4, 47], [x - 4, 47]], 'bark2').rect(x - 9, 37, 19, 2, 'fire3');
    canvas.ellipse(x, 34, 6, 5, 'fire2').ellipse(x, 34, 4, 4, 'fire3').ellipse(x, 35, 2.4, 2.4, 'fire4').set(x - 2, 27, 'fire3').set(x + 3, 25, 'fire2');
  }
  return canvas;
};

/** The crater. There is a floor, and there is what the floor is swimming on. */
const crater = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y >= FLOOR) {
      const [u, v] = onFloor(x, y);
      const crack = crackAt(u / 5, v / 3.4, 2220);
      // Far away the cracks run together, and only their light is left.
      const near = Math.min(1, (y - FLOOR) / 46);
      if (crack < 0.06 * near) return crack < 0.026 * near ? 'fire4' : 'fire3';
      if (crack < 0.12 * near) return dither(x, y) > 0.4 ? 'fire1' : 'fire0';
      if (dither(x, y) < (0.5 - near) * 0.9) return 'fire0';
      return shade(['ink', 'dusk', 'stone0', 'stone1'], 0.42 + (smooth(u / 3, v / 3, 2222) - 0.5) * 0.4 + (y < FLOOR + 3 ? -0.1 : 0), x, y);
    }
    if (y > FLOOR - 13) {
      const flow = Math.sin(x / 11 + Math.sin(x / 29) * 3) * 0.16 + smooth(x / 9, y / 2.4, 2223) * 0.7;
      return y === FLOOR - 12 ? 'fire4' : shade(FIRE, 0.2 + flow, x, y);
    }
    // The wall of the crater, in columns, with the sky in the hole above
    const rim = 22 + Math.hypot((x - 192) / 9, 0) * -0.5 + Math.sin(x / 13) * 3 + noise(x >> 3, 2, 2224) * 5 + Math.abs(x - 192) * 0.03;
    if (y < rim) {
      const smoke = smooth(x / 30, y / 9, 2225);
      if (smoke < 0.34 && noise(x, y, 2226) > 0.985) return 'stone4';
      return shade(['dusk', 'sky0', 'plum0', 'fire0'], 0.12 + smoke * 0.55 + (y / rim) * 0.3, x, y);
    }
    const column = Math.floor(x / 7);
    const step = Math.floor((y + noise(column, 1, 2227) * 22) / 24);
    const edge = x % 7 === 0 || (y + Math.floor(noise(column, 1, 2227) * 22)) % 24 === 23;
    const under = Math.max(0, (y - 34) / 44);
    const base = 0.4 + (noise(column, step, 2228) - 0.5) * 0.24 - (edge ? 0.22 : 0) + (x % 7 === 1 ? 0.12 : 0);
    if (under > 0.35 && dither(x, y) < (under - 0.35) * 0.8) return edge ? 'fire0' : 'fire1';
    return shade(SMOKE, base, x, y);
  });
  // Sparks. They all go up, and none of them comes back.
  for (let at = 0; at < 46; at += 1) {
    const [x, y] = [Math.floor(noise(at, 1, 2229) * width), Math.floor(noise(at, 2, 2229) * 84)];
    canvas.rect(x, y, 1, 1 + (at % 2), at % 3 === 0 ? 'fire4' : 'fire2');
  }
  return canvas;
};

/** Where battles are fought on Ashen Peak. */
export function buildPeakBackdrops(): Record<string, Canvas> {
  return { ash: ashSlopes(), halls: keepersHalls(), crater: crater() };
}
