import { Canvas, dither, noise } from './canvas';
import { house, type House } from './house';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const BASALT: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const RED_STONE: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];
const COPPER: Ramp = ['bark0', 'bark1', 'fire3', 'fire4', 'stone4'];
const HORSE: Ramp = ['bark0', 'bark1', 'bark2', 'bark3', 'bark4'];
const GOAT: Ramp = ['stone1', 'stone2', 'stone3', 'stone4', 'stone4'];
const BURNT: Ramp = ['ink', 'dusk', 'bark0', 'stone0'];

/** The five bells of the keepers, each with the colour of its enamel, dark and light. */
export const BELL_COLOURS = {
  moor: ['bark1', 'bark2', 'bark3'],
  fern: ['leaf1', 'leaf2', 'leaf3'],
  salt: ['stone2', 'stone3', 'stone4'],
  amber: ['fire3', 'fire4', 'stone4'],
  rose: ['fire0', 'fire1', 'fire2'],
} as const satisfies Readonly<Record<string, readonly [Colour, Colour, Colour]>>;

type Bell = keyof typeof BELL_COLOURS;

/** The sign of each bell: what it is named after, in a handful of strokes. */
const BELL_SIGNS: Readonly<Record<Bell, readonly string[]>> = {
  moor: ['.......', '.......', '.#...#.', '#.#.#.#', '...#...', '.......', '#######'],
  fern: ['...#...', '.#.#.#.', '..###..', '#..#..#', '.#####.', '...#...', '...#...'],
  salt: ['...#...', '..#.#..', '.#...#.', '#..#..#', '.#...#.', '..#.#..', '...#...'],
  amber: ['..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
  rose: ['..##...', '.#..##.', '#.##..#', '#.#.#.#', '#..##.#', '.#...#.', '..###..'],
};

/** A pine that has had a dragon fly over it. */
const burntPine = (): Canvas => {
  const canvas = sculpt(20, 38, [{ ramp: BURNT, balls: limb([10, 36, 0, 2.6], [10, 20, 0, 2], [11, 3, 0, 0.9]), rough: 0.3 }]);
  for (const [y, long] of [[10, 4], [15, 6], [20, 7], [25, 8]] as const) canvas.line(10, y, 10 - long, y + 3, 'bark0').line(11, y + 2, 10 + long, y + 5, 'dusk').set(10 - long, y + 4, 'dusk');
  return canvas.outline('ink').set(10, 5, 'fire2').set(5, 23, 'fire1');
};

const ashRock = (): Canvas =>
  sculpt(20, 17, [
    { ramp: BASALT, balls: [{ x: 10, y: 10, z: 0, r: 6.4 }, { x: 5, y: 12, z: 1, r: 4 }, { x: 15, y: 12, z: 1, r: 3.8 }], rough: 0.3 },
    { ramp: ['stone1', 'stone2', 'stone3'], balls: limb([6, 7.6, 4, 2.2], [10, 5, 5, 2.8], [14, 8, 4, 2]) },
  ]).outline('ink');

/** Four columns that got further than the others. */
const basaltColumn = (): Canvas => {
  const canvas = new Canvas(16, 34);
  for (const [x, top] of [[9, 9], [1, 13], [5, 3], [11, 17]] as const) {
    canvas.rect(x, top, 5, 33 - top, 'stone0').rect(x, top, 1, 33 - top, 'stone1').rect(x + 4, top, 1, 33 - top, 'dusk').rect(x, top, 5, 2, 'stone2').rect(x + 1, top, 3, 1, 'stone3');
    for (let y = top + 9; y < 32; y += 10) canvas.rect(x, y, 5, 1, 'dusk');
  }
  return canvas.outline('ink');
};

/** Cinders with a last thought in them. */
const embersInAsh = (): Canvas => {
  const canvas = new Canvas(16, 14);
  for (const [x, y, colour] of [[3, 8, 'fire1'], [6, 5, 'fire2'], [9, 9, 'fire3'], [11, 6, 'fire1'], [7, 10, 'fire4'], [12, 11, 'fire2']] as const) canvas.rect(x - 1, y - 1, 3, 3, 'dusk').rect(x, y, 2, 1, colour);
  return canvas;
};

/** The mountain breathes out here. It does not smell as if it had slept well. */
const steamVent = (): Canvas => {
  const canvas = new Canvas(18, 28).ellipse(9, 23, 7.4, 4, 'stone0').ellipse(9, 22, 6, 3, 'stone1').ellipse(9, 22, 3.6, 1.8, 'ink').rect(7, 22, 3, 1, 'fire2');
  return canvas.paint((x, y, current) => {
    const across = Math.abs(x + 0.5 - 9 - Math.sin(y * 0.5) * 2.4) / (2 + (22 - y) * 0.2);
    return current === null && y < 22 && across < 1 && dither(x, y) > across * 0.5 + (22 - y) * 0.026 ? 'stone3' : current;
  });
};

/** A flower that only grows in ash. Nobody knows what it did before there was any. */
const cinderRose = (): Canvas => {
  const canvas = new Canvas(16, 20).line(8, 18, 8, 9, 'leaf0').line(8, 14, 4, 11, 'leaf1').line(8, 16, 12, 13, 'leaf1').rect(3, 10, 2, 2, 'leaf1').rect(12, 12, 2, 2, 'leaf1');
  canvas.ellipse(8, 6, 4.8, 4.4, 'fire1').ellipse(7.6, 5.6, 3.4, 3, 'fire2').ellipse(8, 6, 1.6, 1.4, 'fire4');
  return canvas.line(5, 4, 8, 3, 'fire3').line(10, 8, 11, 5, 'fire0').outline('ink');
};

/** A bell in its frame. The enamel has kept its colour, though nobody was there to look at it. */
const bell = (kind: Bell): Canvas => {
  const [dark, middle, light] = BELL_COLOURS[kind];
  const canvas = new Canvas(18, 34).rect(1, 5, 2, 28, 'bark1').rect(15, 5, 2, 28, 'bark0').rect(0, 3, 18, 3, 'bark2').rect(0, 3, 18, 1, 'bark3').rect(1, 31, 16, 2, 'bark1');
  canvas.paint((x, y, current) => {
    const down = (y - 7) / 17;
    if (down < 0 || down > 1) return current;
    const half = 2.4 + down * 2.4 + Math.max(0, down - 0.78) * 9;
    const across = (x + 0.5 - 9) / half;
    if (Math.abs(across) > 1) return current;
    if (down > 0.86) return across < 0.2 ? light : middle;
    return across < -0.3 ? light : across < 0.5 ? middle : dark;
  });
  canvas.rect(8, 5, 2, 3, 'stone1').rect(8, 24, 2, 3, 'stone0').rect(6, 18, 6, 1, dark);
  return canvas.outline('ink');
};

/** A plate beside a door, with a sign on it. It glows when the right bell has been struck. */
const signPlate = (sign: Bell | 'gone', isLit: boolean): Canvas => {
  const canvas = new Canvas(16, 16).box(1, 2, 14, 13, isLit ? 'bark1' : 'ink', isLit ? 'fire4' : 'bark2');
  if (sign === 'gone') {
    // Somebody took a chisel to it, and took care
    canvas.paint((x, y, current) => (Math.hypot(x - 7.5, y - 8) < 5 && noise(x, y, 2000) > 0.4 ? (isLit ? 'fire3' : 'stone0') : current));
    return canvas.line(4, 5, 11, 12, isLit ? 'stone4' : 'stone2').line(10, 4, 5, 11, isLit ? 'stone4' : 'stone2');
  }
  const [dark, middle, light] = BELL_COLOURS[sign];
  return canvas.letters(BELL_SIGNS[sign], { '#': isLit ? light : sign === 'moor' || sign === 'rose' ? light : middle, '.': isLit ? 'bark0' : 'ink' }, 4, 5).rect(2, 13, 12, 1, isLit ? 'fire4' : dark);
};

/** A door without a handle. In the middle of it there is an ear. */
const listeningDoor = (isOpen: boolean): Canvas => {
  const canvas = new Canvas(16, 30).rect(0, 0, 16, 30, 'bark2').rect(0, 0, 16, 1, 'bark3').rect(1, 2, 14, 28, 'ink');
  if (isOpen) return canvas.rect(1, 2, 2, 28, 'bark1').rect(13, 2, 2, 28, 'bark1').rect(3, 27, 10, 3, 'bark0');
  canvas.rect(1, 2, 7, 28, 'bark1').rect(8, 2, 7, 28, 'bark1').rect(1, 2, 7, 1, 'bark3').rect(8, 2, 7, 1, 'bark3').rect(7, 2, 1, 28, 'ink');
  canvas.ellipse(7.5, 14, 4.6, 6, 'fire3').ellipse(7.5, 14, 3.2, 4.4, 'bark0').ellipse(8.4, 13, 1.8, 2.6, 'fire3').ellipse(8.4, 13, 0.9, 1.6, 'ink').rect(7, 18, 2, 1, 'fire4');
  return canvas;
};

/** The gate of the keepers, in the side of the mountain. It is as high as something that has to walk in with folded wings. */
const keepersGate = (isOpen: boolean): Canvas => {
  const [width, height] = [84, 78] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const middle = Math.abs(x + 0.5 - 42);
    const top = 6 + Math.max(0, middle - 26) * 0.9;
    if (y < top) return null;
    const arch = Math.hypot(middle, Math.max(0, 40 - y));
    if (arch < 24) {
      if (arch > 21.4) return x < 42 ? 'fire4' : 'fire3';
      if (isOpen) return y > 72 ? 'bark0' : arch > 18 ? 'dusk' : 'ink';
      if (middle < 1) return 'ink';
      const plank = Math.floor(middle) % 7 === 0;
      return y % 16 === 4 ? 'fire3' : plank ? 'bark0' : noise(x >> 1, y >> 2, 2010) > 0.7 ? 'bark2' : 'bark1';
    }
    const row = y >> 3;
    if (y % 8 === 7 || (x + (row % 2) * 7) % 14 === 0) return 'ink';
    return y % 8 === 0 ? 'stone2' : noise((x + (row % 2) * 7) >> 3, row, 2011) > 0.6 ? 'stone1' : 'stone0';
  });
  // An ear on each side, so that it can tell where a sound comes from
  for (const x of [9, 75]) canvas.ellipse(x, 38, 6, 9, 'fire3').ellipse(x, 38, 4.4, 7, 'bark0').ellipse(x + (x < 40 ? 1 : -1), 36, 2.4, 3.6, 'fire3').ellipse(x + (x < 40 ? 1 : -1), 36, 1.2, 2.2, 'ink');
  return canvas.outline('ink');
};

/** The mountain's river where the path goes through it. */
const lavaFlow = (): Canvas =>
  new Canvas(36, 36).paint((x, y) => {
    const rim = Math.min(x, 35 - x) - Math.sin(y * 0.7) * 0.8;
    if (rim < 1.4) return 'ink';
    if (rim < 2.6) return 'fire1';
    if (rim < 4) return 'fire4';
    const flow = Math.sin(x * 0.4 + Math.sin(y * 0.8) * 0.9) * 0.5 + Math.sin(y * 0.4 + x * 0.8 + 1) * 0.5;
    if (flow < -0.72) return 'fire1';
    if (flow > 0.82) return 'fire4';
    return flow > 0.1 || noise(x, y, 2020) > 0.92 ? 'fire3' : 'fire2';
  });

/** A bay of the lake in the crater, wide enough to hide the edges of the ground below it. */
const lavaBay = (): Canvas =>
  new Canvas(46, 54).paint((x, y) => {
    // Behind it stands the rock: at the top all along, and on the right down to where the lake gets wider
    if (x > 40 && y < 18) return null;
    const rim = Math.min(y - 6, y < 24 ? Math.max(38 - x, y - 23) : 9) + Math.sin(x * 0.7) * 0.9;
    const shore = 52 - y + Math.sin(x * 0.5) * 0.9;
    if (rim < 0 || shore < 0) return 'ink';
    if (shore < 1) return 'fire1';
    if (shore < 2) return 'fire4';
    if (rim < 1.2) return 'fire0';
    if (rim < 2.4) return 'fire2';
    const flow = Math.sin(x * 0.4 + Math.sin(y * 0.8) * 0.9) * 0.5 + Math.sin(y * 0.4 + x * 0.8 + 1) * 0.5;
    if (flow < -0.72) return 'fire1';
    if (flow > 0.82) return 'fire4';
    return flow > 0.1 || noise(x, y, 2020) > 0.92 ? 'fire3' : 'fire2';
  });

/** The same place, once somebody has turned the wheel. It has gone hard, and it carries. */
const lavaCrust = (): Canvas =>
  new Canvas(36, 36).paint((x, y) => {
    const rim = Math.min(x, 35 - x) - Math.sin(y * 0.7) * 0.8;
    if (rim < 1.4) return 'ink';
    const crack = Math.min(Math.abs(((x * 3 + y * 2) % 37) - 18 - Math.sin(y * 0.9) * 3), Math.abs(((x * 2 - y * 3 + 144) % 41) - 20 - Math.sin(x * 0.8) * 3));
    if (crack < 0.8) return 'fire1';
    if (crack < 1.6) return 'fire0';
    return noise(x >> 1, y >> 1, 2021) > 0.72 ? 'stone0' : 'dusk';
  });

/** A wheel for four hands, or for one Rowan. It lets the water in. */
const sluiceWheel = (isTurned: boolean): Canvas => {
  const canvas = new Canvas(20, 28).rect(8, 16, 4, 11, 'stone0').rect(8, 16, 1, 11, 'stone1').rect(4, 25, 12, 2, 'stone1');
  const rim: Colour = isTurned ? 'sky2' : 'fire3';
  canvas.ellipse(10, 11, 8, 8, rim).ellipse(10, 11, 6, 6, null);
  for (let at = 0; at < 6; at += 1) {
    const angle = (at / 6) * Math.PI * 2 + (isTurned ? 0.52 : 0);
    canvas.line(10, 11, Math.round(10 + Math.cos(angle) * 8.6), Math.round(11 + Math.sin(angle) * 8.6), rim);
  }
  canvas.ellipse(10, 11, 2, 2, 'stone3').outline('ink');
  return isTurned ? canvas.rect(3, 22, 1, 3, 'sky3').rect(16, 21, 1, 4, 'sky3').set(5, 26, 'sky3') : canvas;
};

/** A keeper in red stone, with one hand behind an ear. */
const keeperStatue = (): Canvas => {
  const canvas = sculpt(22, 44, [
    { ramp: RED_STONE, balls: limb([11, 36, 0, 6.4], [11, 24, 1, 5.6], [11, 17, 2, 4.6]), rough: 0.16 },
    { ramp: RED_STONE, balls: [{ x: 11, y: 9, z: 4, r: 5 }], rough: 0.12, glow: 0.08 },
    { ramp: RED_STONE, balls: limb([15, 19, 4, 2.6], [19, 14, 6, 2.2], [17, 9, 8, 2]), rough: 0.12, glow: 0.08 },
    { ramp: RED_STONE, balls: limb([7, 19, 4, 2.6], [5, 26, 7, 2.2], [11, 28, 9, 2]), rough: 0.12 },
  ]).outline('ink');
  return canvas.rect(2, 38, 18, 5, 'bark1').rect(2, 38, 18, 1, 'bark3').rect(2, 42, 18, 1, 'bark0').set(9, 9, 'ink').set(12, 9, 'ink').rect(10, 12, 2, 1, 'bark0');
};

/** Sixteen pairs, in a row, with the toes to the wall. One did not wear boots here. It might have been asleep. */
const feltSlippers = (): Canvas => {
  const canvas = new Canvas(34, 16).rect(0, 3, 34, 3, 'bark1').rect(0, 3, 34, 1, 'bark2');
  for (const [index, x] of [1, 9, 17, 25].entries()) {
    const colour: Colour = (['plum1', 'leaf1', 'fire1', 'sky1'] as const)[index] as Colour;
    for (const dx of [0, 4]) canvas.ellipse(x + dx + 1.5, 9, 1.8, 3.6, colour).rect(x + dx + 1, 10, 1, 2, 'ink').set(x + dx + 1, 6, 'stone3');
  }
  return canvas;
};

/** A slate as long as a wall. The children learned seven notes on it, and then somebody came with a sponge. */
const keepersSlate = (): Canvas => {
  const canvas = new Canvas(46, 20).box(0, 0, 46, 19, 'dusk', 'bark2').rect(0, 18, 46, 2, 'bark3');
  for (const y of [5, 8, 11, 14]) canvas.rect(3, y, 40, 1, 'stone0');
  for (const [index, [height, colour]] of ([[14, 'bark3'], [11, 'leaf3'], [7, 'fire4'], [4, 'fire2'], [7, 'fire4'], [9, 'stone4'], [14, 'bark3']] as const).entries()) canvas.rect(5 + index * 6, height - 1, 3, 2, colour).rect(7 + index * 6, height - 5, 1, 4, 'stone2');
  return canvas;
};

/** A pipe that goes up through the whole mountain. Whoever puts an ear to it hears the sky. */
const listeningPipe = (): Canvas => {
  const canvas = new Canvas(16, 38).rect(6, 0, 4, 26, 'bark2').rect(6, 0, 1, 26, 'fire3').rect(9, 0, 1, 26, 'bark1');
  for (const y of [5, 16]) canvas.rect(5, y, 6, 2, 'fire3').rect(5, y, 6, 1, 'fire4');
  canvas.polygon([[5, 25], [11, 25], [15, 35], [1, 35]], 'fire3').polygon([[5, 25], [8, 25], [6, 35], [1, 35]], 'fire4').ellipse(8, 35, 7, 2, 'bark0').ellipse(8, 35, 5.4, 1.2, 'ink');
  return canvas.outline('ink');
};

/** Large enough to bake for sixteen people, and for somebody who eats like sixty. */
const keepersOven = (isWarm: boolean): Canvas => {
  const canvas = new Canvas(36, 40).paint((x, y) => {
    const half = y < 14 ? 8 + y * 0.6 : 17;
    if (Math.abs(x + 0.5 - 18) > half) return null;
    const row = y >> 2;
    if (y % 4 === 3 || (x + (row % 2) * 4) % 8 === 0) return 'bark0';
    return noise((x + (row % 2) * 4) >> 3, row, 2030) > 0.6 ? 'bark3' : 'bark2';
  });
  canvas.ellipse(18, 27, 9, 8, 'ink').rect(9, 27, 19, 9, 'ink').rect(8, 35, 21, 2, 'stone1');
  if (isWarm) canvas.ellipse(18, 32, 6, 4, 'fire1').ellipse(18, 33, 4, 2.6, 'fire3').rect(15, 33, 6, 1, 'fire4');
  return canvas.outline('ink');
};

/** A dish for somebody with a very large tongue. */
const feedingBowl = (): Canvas => {
  const canvas = new Canvas(36, 24).ellipse(18, 14, 17, 9, 'bark1').ellipse(18, 12, 17, 8, 'bark3').ellipse(18, 12, 15, 6.4, 'bark0').ellipse(18, 13, 11, 4, 'dusk');
  return canvas.line(3, 17, 9, 21, 'fire3').line(26, 21, 33, 17, 'fire3').rect(15, 18, 6, 2, 'fire3').outline('ink');
};

/** Four beds, one on top of the other, cut into the rock. Somebody small slept at the top. */
const keepersBunks = (): Canvas => {
  const canvas = new Canvas(36, 42).rect(0, 0, 36, 42, 'bark0').rect(0, 0, 36, 1, 'bark3');
  for (const [index, y] of [3, 16, 29].entries()) canvas.rect(2, y, 32, 11, 'ink').rect(2, y + 6, 32, 4, (['fire0', 'leaf0', 'plum0'] as const)[index] as Colour).rect(3, y + 5, 7, 3, 'stone2').rect(2, y + 10, 32, 1, 'bark2');
  return canvas.rect(29, 3, 1, 39, 'bark3').rect(33, 3, 1, 39, 'bark3').rect(29, 12, 5, 1, 'bark3').rect(29, 20, 5, 1, 'bark3').rect(29, 28, 5, 1, 'bark3').rect(29, 36, 5, 1, 'bark3');
};

/** Scales, each as large as a shield, stacked by somebody who liked order. */
const shedScales = (): Canvas => {
  const canvas = new Canvas(20, 20);
  for (const [x, y] of [[4, 13], [12, 14], [8, 9], [13, 7], [6, 4]] as const) canvas.ellipse(x + 2, y + 2, 5.4, 3.4, 'fire0').ellipse(x + 2, y + 1, 4.6, 2.6, 'fire1').ellipse(x + 1, y, 2.4, 1.2, 'fire3');
  return canvas.outline('ink');
};

/** A lamp of the keepers: a copper cup with a coal in it that never needed anybody. */
const keepersLamp = (): Canvas => {
  const canvas = new Canvas(14, 30).rect(6, 12, 2, 16, 'bark2').rect(6, 12, 1, 16, 'fire3').rect(3, 27, 8, 2, 'bark2').polygon([[2, 7], [12, 7], [9, 13], [5, 13]], 'fire3').polygon([[2, 7], [6, 7], [6, 13], [5, 13]], 'fire4');
  return canvas.ellipse(7, 6, 3.6, 2.6, 'fire2').ellipse(7, 5, 2.4, 1.8, 'fire4').set(7, 2, 'fire3').outline('ink');
};

const keepersPillar = (): Canvas => {
  const canvas = new Canvas(16, 38).rect(2, 4, 12, 32, 'bark1').rect(2, 4, 3, 32, 'bark2').rect(11, 4, 3, 32, 'bark0').rect(0, 1, 16, 4, 'bark2').rect(0, 1, 16, 1, 'bark3').rect(0, 34, 16, 4, 'bark1').rect(0, 34, 16, 1, 'bark3');
  for (let y = 6; y < 34; y += 1) canvas.set(Math.round(7.5 + Math.sin(y * 0.45) * 3), y, 'fire3');
  return canvas.outline('ink');
};

/** Stairs so wide that two could go down them who had wings. */
const keepersRelief = (): Canvas => {
  const canvas = new Canvas(48, 24).box(0, 1, 48, 22, 'bark1', 'bark3');
  // A dragon in flight, and little people underneath, all with one hand behind an ear
  canvas.polygon([[8, 9], [18, 3], [24, 8], [33, 2], [40, 9], [30, 10], [24, 13], [17, 10]], 'fire3').line(24, 10, 44, 13, 'fire3').line(8, 9, 4, 11, 'fire3').set(4, 10, 'fire4');
  for (const x of [8, 14, 20, 26, 32, 38]) canvas.rect(x, 16, 2, 5, 'bark3').rect(x, 14, 2, 2, 'bark4').set(x + 2, 15, 'bark4');
  return canvas;
};

/** An easel, with a picture of the mountain. It is grey, and it is a very good likeness. */
const easel = (hasColour: boolean): Canvas => {
  const canvas = new Canvas(24, 32).line(6, 30, 11, 2, 'bark2').line(18, 30, 13, 2, 'bark2').line(12, 6, 12, 30, 'bark1').rect(3, 20, 18, 2, 'bark3');
  canvas.box(3, 5, 18, 15, hasColour ? 'sky3' : 'stone2', 'bark4').polygon([[5, 19], [11, 8], [14, 11], [19, 19]], hasColour ? 'plum1' : 'stone0');
  if (hasColour) canvas.rect(10, 8, 3, 2, 'fire3').rect(4, 17, 16, 2, 'fire2').set(8, 14, 'fire4').set(15, 15, 'leaf3');
  else canvas.rect(4, 17, 16, 2, 'stone1').set(12, 8, 'stone3');
  return canvas.outline('ink');
};

/** Eleven umbrellas. It is not raining. He has explained it to several people. */
const umbrellas = (): Canvas => {
  const canvas = new Canvas(34, 32);
  for (const [x, y, dark, light] of [[9, 12, 'fire1', 'fire2'], [25, 11, 'sky1', 'sky2'], [17, 6, 'leaf2', 'leaf3']] as const) {
    canvas.line(x, y, x, y + 14, 'bark1');
    canvas.paint((px, py, current) => (py <= y && Math.hypot(px - x, (py - y) * 1.1) < 8.4 ? (Math.floor((px - x + 24) / 4) % 2 === 0 ? dark : light) : current));
  }
  return canvas.box(5, 21, 24, 10, 'bark2', 'bark0').rect(6, 22, 22, 1, 'bark3').outline('ink');
};

/** A horse with a good saddle, tied up beside enough hay for a month. */
const horse = (): Canvas => {
  const legs = [15, 20, 34, 39].map((x, index): Part => ({ ramp: HORSE, balls: limb([x, 27, index % 2 === 0 ? 3 : -4, 3], [x, 34, index % 2 === 0 ? 3 : -4, 1.8], [x - 0.5, 41, index % 2 === 0 ? 3 : -4, 2]) }));
  const canvas = sculpt(52, 46, [
    ...legs,
    { ramp: HORSE, balls: limb([17, 22, 0, 7.4], [27, 22, 0, 6.8], [37, 21, 0, 7.6]), rough: 0.12 },
    { ramp: HORSE, balls: [...limb([14, 19, 2, 5.4], [10, 11, 3, 3.8]), ...limb([10, 9, 5, 3.6], [4, 14, 6, 2.6])], rough: 0.12 },
    { ramp: ['ink', 'dusk', 'bark0'], balls: [...limb([13, 5, 1, 1.8], [18, 14, 0, 2.2]), ...limb([44, 18, -1, 2], [48, 28, -1, 2.2], [47, 35, -1, 1])] },
  ]);
  canvas.rect(23, 13, 10, 9, 'fire0').rect(23, 13, 10, 1, 'fire2').rect(24, 11, 8, 3, 'bark1').rect(27, 21, 2, 7, 'bark1').outline('ink');
  return canvas.set(7, 9, 'ink').set(8, 9, 'stone4').line(3, 12, 11, 7, 'fire1').line(9, 5, 10, 2, 'bark1').set(12, 3, 'bark1');
};

/** She has been standing on that for a while. She does not want to talk about how she got up. */
const goat = (): Canvas => {
  const canvas = sculpt(30, 30, [
    ...[9, 13, 21, 24].map((x, index): Part => ({ ramp: GOAT, balls: limb([x, 20, index % 2 === 0 ? 2 : -3, 2], [x, 27, index % 2 === 0 ? 2 : -3, 1.4]) })),
    { ramp: GOAT, balls: limb([11, 17, 0, 5], [22, 17, 0, 5]), rough: 0.3 },
    { ramp: GOAT, balls: [...limb([9, 14, 2, 3.4], [6, 9, 3, 3]), ...limb([6, 8, 5, 3], [3, 11, 6, 1.8])], rough: 0.2 },
    { ramp: ['bark0', 'bark2', 'bark3'], balls: [...limb([7, 5, 4, 1.4], [12, 1, 3, 0.8]), ...limb([5, 5, 5, 1.4], [9, 0, 5, 0.8])] },
  ]).outline('ink');
  return canvas.rect(5, 8, 2, 1, 'fire4').set(5, 8, 'ink').line(3, 13, 3, 16, 'stone3').line(27, 13, 28, 10, 'stone3');
};

/** Warm water between black stones, with steam on it. There is a queue, and nobody pushes. */
const hotSpring = (): Canvas => {
  const canvas = new Canvas(68, 44).paint((x, y) => {
    const edge = 1 + Math.sin(Math.atan2(y - 26, x - 34) * 7) * 0.05;
    const far = Math.hypot((x - 34) / 32, (y - 26) / 16) / edge;
    if (far > 1) return null;
    if (far > 0.84) return (x + (y >> 1)) % 7 === 0 ? 'ink' : y < 24 ? 'stone1' : 'stone0';
    if (far > 0.76) return 'sky3';
    return (x + (y >> 2) * 5) % 13 < 3 && y % 4 === 1 ? 'sky3' : 'sky2';
  });
  // A wolf, up to the ears. A hare, up to the chin. Something with a shell, that takes its time.
  canvas.draw(sculpt(20, 16, [{ ramp: ['dusk', 'stone0', 'stone1', 'stone3'], balls: [{ x: 10, y: 11, z: 0, r: 5 }, ...limb([7, 11, 4, 2.4], [2, 12, 5, 1.6]), ...limb([7, 7, 1, 1.6], [6, 2, 0, 0.8]), ...limb([12, 7, 1, 1.6], [14, 2, 0, 0.8])], rough: 0.2 }]).outline('ink').set(8, 9, 'ink').set(12, 9, 'ink'), 10, 12);
  canvas.draw(sculpt(14, 18, [{ ramp: ['bark1', 'bark3', 'bark4', 'skin2'], balls: [{ x: 7, y: 13, z: 0, r: 4 }, ...limb([5, 9, 1, 1.5], [4, 2, 0, 1.1]), ...limb([9, 9, 1, 1.5], [11, 2, 0, 1.1])] }]).outline('ink').set(5, 12, 'ink').set(9, 12, 'ink'), 30, 9);
  canvas.draw(sculpt(24, 18, [{ ramp: ['ink', 'stone0', 'stone1', 'stone2'], balls: [{ x: 14, y: 13, z: 0, r: 8 }], rough: 0.4 }, { ramp: ['bark0', 'bark2', 'bark3'], balls: limb([6, 14, 5, 2.6], [3, 12, 6, 2.4]) }]).outline('ink').set(2, 11, 'ink'), 42, 14);
  canvas.rect(9, 27, 22, 2, 'sky2').rect(29, 26, 16, 2, 'sky2').rect(41, 31, 26, 1, 'sky3');
  return canvas.paint((x, y, current) => (y < 24 && noise(x >> 2, y >> 2, 2040) > 0.7 && dither(x, y) > 0.72 ? 'stone4' : current));
};

const PLAIN_ROOF: Ramp = ['fire0', 'fire1', 'fire2', 'fire3'];

/** One of the houses in the valley: red stone below, a red roof above, and beans all the way up. */
const keepersHouse = (plan: Pick<House, 'width' | 'height' | 'wall' | 'door' | 'windows' | 'chimney'>, beans: number): Canvas => {
  const canvas = house({ walls: 'stone', roof: PLAIN_ROOF, ...plan });
  canvas.paint((x, y, current) => {
    const isBeans = Math.abs(x - beans - Math.sin(y * 0.4) * 2) < 4 && y > plan.height - plan.wall - 4 && current !== null;
    if (!isBeans) return current;
    const leaf = noise(x >> 1, y >> 1, 2050);
    return leaf > 0.84 ? 'fire2' : leaf > 0.5 ? 'leaf3' : leaf > 0.24 ? 'leaf2' : 'leaf1';
  });
  return canvas;
};

/** The bell of the valley. It has a crack, and has been forgiven. */
const valleyBell = (): Canvas => {
  const canvas = new Canvas(36, 46).rect(3, 6, 4, 38, 'bark1').rect(29, 6, 4, 38, 'bark0').rect(0, 3, 36, 5, 'bark2').rect(0, 3, 36, 1, 'bark4').polygon([[0, 3], [18, 0], [36, 3]], 'fire1');
  canvas.draw(sculpt(36, 46, [{ ramp: COPPER, balls: limb([18, 14, 0, 6], [18, 24, 0, 8], [18, 31, 0, 10]) }]).cut(0, 0, 36, 35), 0, 0);
  return canvas.rect(8, 32, 20, 3, 'fire3').rect(8, 32, 20, 1, 'fire4').rect(16, 35, 4, 4, 'stone0').line(23, 22, 25, 34, 'ink').outline('ink');
};

/** The place where it sleeps, when it is allowed to: a hollow, melted smooth. */
const dragonsHollow = (): Canvas =>
  new Canvas(112, 56).paint((x, y) => {
    const far = Math.hypot((x - 56) / 54, (y - 28) / 26);
    if (far > 1) return null;
    const ring = Math.sin(far * 16);
    if (far > 0.93) return 'fire0';
    if (ring > 0.82) return dither(x, y) > 0.5 ? 'fire1' : 'fire0';
    return noise(x >> 2, y >> 1, 2060) > 0.86 ? 'stone0' : 'dusk';
  });

/** From up here one sees how far it is, and that somebody has left a light on. */
const spireFar = (): Canvas => {
  const canvas = new Canvas(66, 58).polygon([[6, 57], [22, 38], [34, 34], [46, 40], [62, 57]], 'dusk').polygon([[22, 38], [34, 34], [34, 57], [12, 57]], 'stone0');
  canvas.polygon([[29, 38], [32, 12], [34, 0], [36, 12], [40, 38]], 'plum0').polygon([[29, 38], [32, 12], [34, 0], [34, 38]], 'plum1');
  for (const [x, y] of [[33, 14], [31, 22], [36, 27], [34, 32]] as const) canvas.rect(x, y, 2, 2, 'fire4');
  canvas.line(27, 24, 32, 20, 'plum1').line(36, 18, 42, 22, 'plum0').rect(25, 22, 2, 4, 'plum1').rect(42, 20, 2, 4, 'plum0');
  return canvas.outline('ink').ellipse(34, 0, 3, 2, 'plum2').set(34, 0, 'stone4');
};

/** The last hut before the mountain. It has no roof any more, but the hearth is still the hearth. */
const oldHearth = (): Canvas => {
  const canvas = new Canvas(34, 34).rect(2, 10, 30, 22, 'stone0');
  canvas.paint((x, y, current) => (current === null ? null : y % 6 === 5 || (x + (Math.floor(y / 6) % 2) * 5) % 10 === 0 ? 'ink' : noise(x >> 2, y >> 2, 2070) > 0.6 ? 'stone2' : 'stone1'));
  canvas.rect(8, 0, 12, 11, 'stone1').rect(8, 0, 12, 1, 'stone3').rect(14, 0, 1, 11, 'ink').rect(8, 5, 12, 1, 'ink');
  return canvas.ellipse(17, 25, 8, 7, 'ink').rect(9, 25, 17, 7, 'ink').rect(10, 30, 14, 2, 'stone2').rect(0, 31, 34, 2, 'stone0').outline('ink');
};

/** A gap in the rock, as wide as a goat. The steam goes in here, and something green comes out. */
const warmCrack = (): Canvas => {
  const canvas = new Canvas(16, 20);
  ['.......k........', '......kk........', '......kgk.......', '.....kkgk.......', '.....kdgkk......', '....kkdggk......', '....kddggkk.....', '....kddgggk.....', '...kkddgggk.....', '...kdddggLk.....', '...kddgggLkk....', '..kkddgggLgk....', '..kdddggLLgk....', '..kddgggLLgk....', '..kddgggLLgkk...', '.kkddggLLLggk...', '.kddgggLLLggk...', '.kddgggLLLggk...', '.kkkkkkkkkkkk...'].forEach((row, y) => {
    Array.from(row).forEach((letter, x) => {
      const colour = ({ k: 'ink', d: 'leaf0', g: 'leaf1', L: 'leaf2' } as const)[letter];
      if (colour !== undefined) {
        canvas.set(x, y, colour);
      }
    });
  });
  return canvas;
};

/** Everything that stands on Ashen Peak, and in it, and behind it. */
export function buildPeakProps(): Record<string, Canvas> {
  const bells = Object.fromEntries((Object.keys(BELL_COLOURS) as Bell[]).map((kind) => [`bell-${kind}`, bell(kind)]));
  const signs = Object.fromEntries(
    ([...Object.keys(BELL_COLOURS), 'gone'] as (Bell | 'gone')[]).flatMap((kind) => [
      [`sign-${kind}`, signPlate(kind, false)],
      [`sign-${kind}-lit`, signPlate(kind, true)],
    ]),
  );
  return {
    ...bells,
    ...signs,
    'burnt-pine': burntPine(),
    'ash-rock': ashRock(),
    'basalt-column': basaltColumn(),
    'ash-embers': embersInAsh(),
    'steam-vent': steamVent(),
    'cinder-rose': cinderRose(),
    'listening-door': listeningDoor(false),
    'listening-door-open': listeningDoor(true),
    'keepers-gate': keepersGate(false),
    'keepers-gate-open': keepersGate(true),
    'lava-flow': lavaFlow(),
    'lava-bay': lavaBay(),
    'lava-crust': lavaCrust(),
    'sluice-wheel': sluiceWheel(false),
    'sluice-wheel-turned': sluiceWheel(true),
    'keeper-statue': keeperStatue(),
    'felt-slippers': feltSlippers(),
    'keepers-slate': keepersSlate(),
    'listening-pipe': listeningPipe(),
    'keepers-oven': keepersOven(false),
    'keepers-oven-warm': keepersOven(true),
    'feeding-bowl': feedingBowl(),
    'keepers-bunks': keepersBunks(),
    'shed-scales': shedScales(),
    'keepers-lamp': keepersLamp(),
    'keepers-pillar': keepersPillar(),
    'keepers-relief': keepersRelief(),
    easel: easel(false),
    'easel-bright': easel(true),
    umbrellas: umbrellas(),
    horse: horse(),
    goat: goat(),
    'hot-spring': hotSpring(),
    'keepers-house': keepersHouse({ width: 96, height: 84, wall: 36, door: 40, windows: [16, 80], chimney: 74 }, 62),
    'sefas-house': keepersHouse({ width: 112, height: 90, wall: 38, door: 56, windows: [16, 36, 96], chimney: 24 }, 76),
    'valley-bell': valleyBell(),
    'dragons-hollow': dragonsHollow(),
    'spire-far': spireFar(),
    'old-hearth': oldHearth(),
    'warm-crack': warmCrack(),
  };
}
