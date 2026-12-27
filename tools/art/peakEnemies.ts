import { Canvas, dither, noise } from './canvas';
import { eye } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const EMBER_FUR: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const GLOW: Ramp = ['fire1', 'fire2', 'fire3', 'fire4'];
const SHELL: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const LEATHER: Ramp = ['bark0', 'bark1', 'bark2', 'bark3'];
const SNAKE: Ramp = ['ink', 'fire0', 'fire1', 'fire2', 'fire3'];
const SMOKE: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
const COPPER: Ramp = ['bark0', 'bark1', 'bark2', 'fire3', 'fire4', 'stone4'];
const WOOL: Ramp = ['dusk', 'stone0', 'stone1', 'stone2', 'stone3'];

/** A hare whose tail is on fire. It has never looked round, and so it only thinks that it is fast. */
const cinderHare = (): Canvas => {
  const canvas = sculpt(74, 66, [
    { ramp: EMBER_FUR, balls: [...limb([50, 50, -4, 7], [58, 58, -4, 4], [48, 61, -3, 2.6]), ...limb([26, 48, -4, 4], [20, 60, -4, 2.4])], rough: 0.3, glow: -0.12 },
    { ramp: EMBER_FUR, balls: limb([48, 44, 0, 12.5], [36, 41, 1, 10], [27, 38, 2, 8.4]), rough: 0.32 },
    { ramp: EMBER_FUR, balls: [...limb([50, 50, 8, 8], [56, 59, 8, 4], [44, 62, 9, 3]), ...limb([28, 46, 8, 4.4], [24, 58, 8, 2.8], [19, 61, 9, 2.4])], rough: 0.3 },
    { ramp: EMBER_FUR, balls: [{ x: 22, y: 29, z: 8, r: 8.6 }, ...limb([18, 31, 13, 5.4], [13, 33, 14, 4])], rough: 0.26 },
    { ramp: EMBER_FUR, balls: [...limb([25, 22, 9, 3.6], [34, 12, 7, 3.4], [44, 6, 5, 1.6]), ...limb([21, 21, 7, 3.2], [26, 9, 4, 3], [34, 1, 2, 1.4])], rough: 0.24 },
  ]).outline('ink');
  // The tail, and what comes off it
  canvas.ellipse(62, 38, 6, 6.4, 'fire1').ellipse(62, 37, 4.8, 5.4, 'fire2').ellipse(61, 38, 3, 3.8, 'fire3').ellipse(60, 39, 1.6, 2, 'fire4').polygon([[58, 33], [66, 22], [67, 36]], 'fire2').polygon([[60, 34], [66, 26], [65, 36]], 'fire3');
  for (const [x, y, colour] of [[69, 28, 'fire3'], [71, 20, 'fire2'], [66, 14, 'fire4'], [72, 34, 'fire1']] as const) canvas.rect(x, y, 2, 2, colour);
  eye(canvas, 17, 25, 'fire4');
  return canvas.rect(9, 31, 3, 2, 'fire2').line(10, 35, 15, 36, 'ink').rect(12, 36, 2, 3, 'stone4').line(6, 33, 1, 31, 'stone2').line(6, 35, 1, 37, 'stone2').line(28, 20, 38, 9, 'fire1');
};

/** A handful of soot with very strong opinions. There are never fewer than three of them, even if there is only one. */
const smut = (): Canvas => {
  const [width, height] = [58, 52] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const angle = Math.atan2(y - 27, x - 29);
    const spikes = 17 + Math.sin(angle * 13) * 2.6 + (noise(Math.round(angle * 9), 3, 2100) - 0.5) * 6;
    const far = Math.hypot(x - 29, y - 27) / spikes;
    if (far > 1) return null;
    return far > 0.86 ? 'ink' : (['stone1', 'stone0', 'dusk', 'ink'] as const)[Math.min(3, Math.max(0, Math.floor(Math.hypot(x - 23, y - 19) / 8 + dither(x, y) * 0.9)))] as Colour;
  });
  for (const [x, y] of [[21, 22], [35, 21]] as const) canvas.ellipse(x, y, 5.4, 6, 'stone4').ellipse(x + 0.6, y + 1, 3, 3.6, 'fire2').ellipse(x + 0.6, y + 1, 1.6, 2, 'ink').set(x - 1, y - 2, 'stone4');
  canvas.line(15, 13, 24, 16, 'ink').line(32, 15, 42, 11, 'ink').line(15, 14, 24, 17, 'ink').line(32, 16, 42, 12, 'ink');
  canvas.polygon([[20, 34], [38, 33], [34, 41], [24, 41]], 'fire0').rect(23, 34, 2, 2, 'stone4').rect(28, 34, 2, 2, 'stone4').rect(33, 34, 2, 2, 'stone4').rect(26, 39, 6, 1, 'fire2');
  // Two feet, and hands that are always up
  canvas.line(22, 44, 20, 50, 'ink').line(36, 44, 38, 50, 'ink').rect(17, 50, 5, 2, 'ink').rect(36, 50, 5, 2, 'ink').line(11, 28, 3, 18, 'ink').line(47, 27, 55, 16, 'ink');
  for (const [x, y] of [[3, 17], [55, 15]] as const) canvas.line(x, y, x - 2, y - 4, 'ink').line(x, y, x + 1, y - 5, 'ink').line(x, y, x + 3, y - 3, 'ink');
  canvas.outline('fire0');
  for (const [x, y] of [[8, 6], [48, 4], [29, 3], [4, 36], [53, 33]] as const) canvas.rect(x, y, 2, 2, 'dusk').set(x, y, 'fire1');
  return canvas;
};

/** It carries its own mountain about. It is in no hurry to get to the other one. */
const slagback = (): Canvas => {
  const leg = (x: number, z: number): Part => ({ ramp: LEATHER, balls: limb([x, 54, z, 7], [x - 1, 64, z + 1, 6]), rough: 0.24 });
  const canvas = sculpt(104, 74, [
    leg(38, -4),
    leg(82, -4),
    { ramp: LEATHER, balls: limb([88, 54, 0, 5], [97, 58, 0, 3], [102, 62, 0, 1.4]), rough: 0.2 },
    { ramp: SHELL, balls: [...limb([42, 42, 0, 17], [58, 34, 0, 23], [74, 42, 0, 17]), ...limb([36, 50, 2, 9], [82, 50, 2, 9])], rough: 0.46 },
    { ramp: LEATHER, balls: [...limb([32, 52, 6, 7], [22, 46, 9, 7]), ...limb([19, 42, 12, 8.4], [11, 45, 13, 6])], rough: 0.24 },
    leg(32, 9),
    leg(76, 9),
  ]);
  // Where the plates of the shell meet, one can see how warm it is inside
  canvas.paint((x, y, colour) => {
    if (colour === null || y > 56 || x < 30 || !(SHELL as readonly Colour[]).includes(colour)) return colour;
    const seam = Math.min(Math.abs(Math.hypot(x - 58, (y - 50) * 1.15) - 22), Math.abs(((x + Math.sin(y * 0.3) * 3) % 19) - 9.5));
    return seam < 0.8 ? (y < 26 ? 'fire3' : 'fire2') : seam < 1.8 ? 'fire0' : colour;
  });
  canvas.polygon([[48, 18], [54, 4], [60, 14]], 'stone0').polygon([[60, 16], [68, 6], [72, 20]], 'stone0').polygon([[52, 12], [54, 4], [57, 9]], 'fire3').polygon([[66, 10], [68, 6], [70, 13]], 'fire3').outline('ink');
  eye(canvas, 13, 37, 'fire4');
  // Eyebrows. It has had time to grow them.
  return canvas.rect(11, 35, 7, 1, 'stone3').rect(10, 36, 3, 1, 'stone3').line(4, 48, 15, 50, 'ink').rect(6, 43, 2, 1, 'ink').set(8, 49, 'stone4');
};

/** It lies on the warm stones and looks like a crack in them, until the crack looks back. */
const emberAdder = (): Canvas => {
  const canvas = sculpt(82, 70, [
    { ramp: SNAKE, balls: limb([70, 60, -4, 2], [76, 52, -4, 3.4], [62, 46, -3, 5], [40, 50, 0, 6.4], [22, 58, 2, 6.6]), rough: 0.16 },
    { ramp: SNAKE, balls: limb([22, 58, 2, 6.6], [40, 62, 5, 7.4], [58, 57, 6, 7.4], [56, 44, 6, 7.2], [40, 38, 7, 6.8], [30, 26, 9, 6.6]), rough: 0.16 },
    { ramp: SNAKE, balls: [...limb([30, 24, 10, 7], [26, 15, 12, 7.4]), ...limb([24, 14, 14, 6.4], [13, 16, 16, 4.4])], rough: 0.14, glow: 0.05 },
  ]).outline('ink');
  // A pattern as if it were cooling down, and breaking open again
  canvas.paint((x, y, colour) => (colour !== null && colour !== 'ink' && y > 22 && (x * 2 + y * 3 + Math.floor(Math.sin(x * 0.4) * 3)) % 13 < 3 ? 'ink' : colour));
  for (const [x, y] of [[36, 34], [47, 39], [58, 49], [50, 60], [36, 61], [60, 45]] as const) canvas.rect(x, y, 3, 2, 'fire4');
  eye(canvas, 20, 10, 'fire4');
  canvas.line(9, 18, 21, 20, 'ink').rect(12, 19, 1, 4, 'stone4').rect(16, 19, 1, 4, 'stone4').line(8, 18, 1, 21, 'fire4').line(1, 21, 0, 24, 'fire4').line(3, 20, 0, 18, 'fire4');
  return canvas.polygon([[25, 8], [33, 0], [33, 10]], 'fire1').polygon([[27, 8], [32, 3], [32, 9]], 'fire3');
};

/** The keepers' sheep had bells on, so that nobody would step on them. This one has kept its own, and does the stepping. */
const bellRam = (): Canvas => {
  const leg = (x: number, z: number, step: number): Part => ({ ramp: LEATHER, balls: limb([x, 50, z, 4.4], [x + step, 60, z, 2.8], [x + step - 1, 70, z + 1, 3]) });
  const curls = (cx: number, cy: number, z: number, count: number): Part['balls'] => Array.from({ length: count }, (_, at) => ({ x: cx + Math.cos(at * 2.4) * 13 * Math.sqrt(at / count) * 1.6, y: cy + Math.sin(at * 2.4) * 9 * Math.sqrt(at / count) * 1.4, z: z - at * 0.2, r: 6.4 }));
  const horn = (z: number, dx: number): Part => ({ ramp: ['bark0', 'bark2', 'bark3', 'bark4'], balls: Array.from({ length: 34 }, (_, at) => ({ x: 28 + dx + Math.cos(-1.6 + at * 0.17) * (13 - at * 0.2), y: 30 + Math.sin(-1.6 + at * 0.17) * (12 - at * 0.18), z, r: 4.8 - at * 0.11 })), rough: 0.2 });
  const canvas = sculpt(96, 78, [
    leg(44, -4, -1),
    leg(74, -4, 2),
    { ramp: WOOL, balls: [...limb([46, 40, 0, 14], [74, 40, 0, 14]), ...(curls(48, 36, 10, 12) ?? []), ...(curls(72, 36, 10, 12) ?? [])], rough: 0.4 },
    leg(38, 8, -3),
    leg(68, 8, 1),
    { ramp: LEATHER, balls: [...limb([32, 32, 12, 9], [20, 38, 16, 7], [13, 46, 17, 5])], rough: 0.16 },
    horn(24, 0),
  ]).outline('ink');
  for (let at = 0; at < 34; at += 4) canvas.set(Math.round(28 + Math.cos(-1.6 + at * 0.17) * (13 - at * 0.2)), Math.round(30 + Math.sin(-1.6 + at * 0.17) * (12 - at * 0.18)), 'bark1');
  eye(canvas, 18, 33, 'fire2');
  canvas.rect(15, 31, 7, 1, 'ink').rect(9, 45, 2, 1, 'ink').line(9, 49, 15, 50, 'ink');
  // The bell. It has rubbed itself bright.
  canvas.line(30, 44, 38, 48, 'fire1').line(30, 45, 38, 49, 'fire1');
  const bell = sculpt(24, 24, [{ ramp: COPPER, balls: limb([12, 7, 0, 4], [12, 12, 0, 5.4], [12, 16, 0, 7]) }]).cut(0, 0, 24, 20).outline('ink').rect(5, 18, 14, 1, 'ink').rect(10, 19, 4, 3, 'stone0');
  return canvas.draw(bell, 24, 46);
};

/** The smoke in the halls has learned to stand up. It has put on what the keepers left on the hooks. */
const smokeWarden = (): Canvas => {
  const [width, height] = [84, 104] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const down = (y - 14) / 88;
    if (down < 0 || down > 1) return null;
    const sway = Math.sin(down * 6) * 4 * down;
    const half = 13 + Math.sin(down * 3) * 13 + down * 5;
    const curl = Math.sin(y * 0.33 + x * 0.12) * 2.4 + (noise(x >> 2, y >> 2, 2110) - 0.5) * 6;
    const across = (x + 0.5 - 42 - sway) / (half + curl);
    if (Math.abs(across) > 1) return null;
    if (dither(x, y) < (down - 0.72) * 3 || (Math.abs(across) > 0.82 && dither(x, y) > 0.55)) return null;
    const light = 0.62 - across * 0.24 - down * 0.24 + Math.sin(x * 0.18 + y * 0.24) * 0.12 + (dither(x, y) - 0.5) * 0.18;
    return SMOKE[Math.max(1, Math.min(5, Math.round(light * 5)))] as Colour;
  });
  // The apron, the copper collar, and a hood that keeps its shape out of habit
  canvas.paint((x, y, colour) => {
    const half = 11 + (y - 40) * 0.12;
    if (y < 42 || y > 84 || Math.abs(x - 42) > half || (y > 78 && noise(x >> 1, 1, 2111) > 0.5)) return colour;
    if (Math.abs(x - 42) > half - 1.4 || y < 44) return 'bark0';
    return y === 58 || (y > 58 && y < 68 && Math.abs(Math.abs(x - 42) - 6) < 0.8) ? 'bark0' : noise(x >> 1, y >> 1, 2112) > 0.74 ? 'bark2' : 'bark1';
  });
  canvas.ellipse(42, 20, 15, 16, 'bark0').ellipse(42, 21, 13, 14, 'bark1').ellipse(41, 23, 9.4, 11, 'ink').rect(27, 34, 30, 5, 'fire3').rect(27, 34, 30, 1, 'fire4').rect(27, 38, 30, 1, 'bark1');
  canvas.ellipse(37, 22, 2.4, 2.8, 'fire2').ellipse(46, 22, 2.4, 2.8, 'fire2').rect(36, 21, 2, 2, 'fire4').rect(45, 21, 2, 2, 'fire4');
  // Hands of smoke, and in one of them the stick that the bells were struck with
  const hands = sculpt(width, height, [
    { ramp: SMOKE, balls: limb([26, 46, 6, 6], [15, 56, 10, 5], [12, 66, 14, 4.4]), rough: 0.3 },
    { ramp: SMOKE, balls: limb([58, 46, 6, 6], [70, 52, 10, 5], [73, 42, 14, 4.4]), rough: 0.3 },
  ]);
  canvas.draw(hands, 0, 0).line(74, 10, 74, 78, 'bark2').line(75, 10, 75, 78, 'bark1').ellipse(74.5, 9, 6, 5.4, 'fire3').ellipse(73, 8, 3, 2.6, 'fire4').ellipse(74.5, 9, 1, 1, 'bark1');
  return canvas.rect(70, 41, 9, 5, 'stone1').rect(70, 41, 9, 1, 'stone3');
};

/** Sparks for whatever still burns, taken from the ramp of the fire. */
export const sparks = (canvas: Canvas, count: number, seed: number): Canvas => {
  for (let at = 0; at < count; at += 1) {
    const [x, y] = [Math.floor(noise(at, 1, seed) * canvas.width), Math.floor(noise(at, 2, seed) * canvas.height)];
    if (canvas.get(x, y) === null) canvas.rect(x, y, 1 + (at % 2), 1 + (at % 2), GLOW[at % 4] as Colour);
  }
  return canvas;
};

/** Whatever has got used to living with a dragon. */
export function buildPeakEnemies(): Record<string, Canvas> {
  return {
    'cinder-hare': cinderHare(),
    smut: smut(),
    slagback: slagback(),
    'ember-adder': emberAdder(),
    'bell-ram': bellRam(),
    'smoke-warden': sparks(smokeWarden(), 14, 2113),
  };
}
