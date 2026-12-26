import { Canvas, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, sculpt } from './sculpt';

const OLIVE: Ramp = ['leaf0', 'leaf1', 'leaf2', 'leaf3', 'stone3'];
const OLD_BARK: Ramp = ['ink', 'bark0', 'bark1', 'stone1', 'bark3'];
const CLAY: Ramp = ['bark1', 'fire1', 'bark2', 'bark3', 'bark4'];

/** What a house in Dunmarrow looks like. All of them are white, and none has a sloping roof. */
interface ClayHouse {
  readonly width: number;
  readonly height: number;
  /** Where the roof ends and the wall begins. */
  readonly eaves: number;
  readonly door: number;
  readonly windows: readonly number[];
  /** The colour of doors, shutters, and the line along the foot of the wall. */
  readonly trim: readonly [dark: Colour, light: Colour];
  readonly awning?: readonly [one: Colour, other: Colour];
  readonly dome?: number;
}

const clayHouse = ({ width, height, eaves, door, windows, trim, awning, dome }: ClayHouse): Canvas => {
  const canvas = new Canvas(width, height);
  if (dome !== undefined) {
    canvas.paint((x, y, current) => {
      const far = Math.hypot((x + 0.5 - dome) / 19, (y - eaves + 12) / 17);
      if (far > 1 || y > eaves - 10) return current;
      return x > dome + 9 ? 'stone2' : x > dome + 3 ? 'stone3' : 'stone4';
    });
    canvas.rect(dome - 1, eaves - 33, 2, 6, 'bark2').ellipse(dome, eaves - 34, 1.8, 1.8, 'fire4');
  }
  // The flat roof, seen from above, inside its low wall
  canvas.rect(2, eaves - 14, width - 4, 15, 'stone4').rect(5, eaves - 11, width - 10, 9, 'bark4').rect(5, eaves - 11, width - 10, 2, 'bark3').rect(5, eaves - 11, 1, 9, 'bark3');
  canvas.rect(2, eaves, width - 4, 1, 'stone2').rect(width - 4, eaves - 14, 2, 15, 'stone3');
  // Whitewash, thinner in some places than in others
  canvas.paint((x, y, current) => {
    if (y <= eaves || x < 3 || x > width - 4) return current;
    const foot = height - 1 - y;
    if (foot < 6) return foot === 5 ? trim[1] : trim[0];
    if (y < eaves + 3) return 'stone2';
    if (x > width - 7) return 'stone3';
    const patch = noise(x >> 3, y >> 2, 900 + width);
    return patch > 0.9 ? 'bark4' : noise(x, y, 901) > 0.96 ? 'stone3' : 'stone4';
  });
  for (let x = 9; x < width - 6; x += 12) canvas.rect(x, eaves + 3, 3, 3, 'bark2').rect(x, eaves + 5, 3, 1, 'bark0');
  // Small windows, because the light finds its way in anyway
  for (const x of windows) {
    const y = eaves + 11;
    canvas.box(x - 4, y, 8, 11, 'dusk', 'bark1').rect(x - 3, y + 1, 6, 2, 'bark0').rect(x - 8, y, 4, 11, trim[0]).rect(x + 4, y, 4, 11, trim[0]);
    canvas.rect(x - 7, y + 1, 2, 9, trim[1]).rect(x + 5, y + 1, 2, 9, trim[1]).rect(x - 5, y + 11, 10, 1, 'stone2').rect(x - 1, y + 5, 3, 5, 'fire3').set(x, y + 6, 'fire4');
  }
  // A door with a round top
  const top = height - 23;
  canvas.ellipse(door, top + 6, 8, 8, 'bark3').rect(door - 8, top + 6, 17, 17, 'bark3').ellipse(door, top + 6, 6, 6.4, 'ink').rect(door - 6, top + 6, 13, 17, 'ink');
  canvas.ellipse(door, top + 7, 5, 6, trim[0]).rect(door - 5, top + 7, 11, 16, trim[0]);
  for (const x of [-3, 0, 3]) canvas.rect(door + x, top + 3, 1, 20, trim[1]);
  canvas.rect(door + 2, top + 12, 2, 2, 'fire4');
  if (awning !== undefined) {
    canvas.paint((x, y, current) => {
      const down = y - top + 5;
      const half = 12 + down * 0.5;
      if (down < 0 || down > 8 + ((x + 60 - door) % 6 < 3 ? 1 : 0) || Math.abs(x - door) > half) return current;
      return Math.floor((x + 60 - door) / 4) % 2 === 0 ? awning[0] : awning[1];
    });
    canvas.rect(door - 12, top - 5, 25, 1, 'bark1');
  }
  return canvas.outline('ink');
};

const BLUE = ['sky0', 'sky1'] as const;
const GREEN = ['leaf0', 'leaf1'] as const;
const RED = ['fire0', 'fire1'] as const;

/** The board above a door, with one large digit or a sign on it. */
const board = (canvas: Canvas, x: number, y: number, rows: readonly string[], ink: Colour = 'bark0'): Canvas => {
  const wide = (rows[0]?.length ?? 0) + 6;
  return canvas.box(x - (wide >> 1), y, wide, rows.length + 4, 'fire3', 'bark0').rect(x - (wide >> 1) + 1, y + 1, wide - 2, 1, 'fire4').letters(rows, { '#': ink }, x - (wide >> 1) + 3, y + 2);
};

/** Seven rows of beads on the roof. Nobody in Dunmarrow thinks that this is too many. */
const countingHouse = (): Canvas => {
  const canvas = new Canvas(112, 92).draw(clayHouse({ width: 112, height: 84, eaves: 34, door: 56, windows: [20, 92], trim: BLUE }), 0, 8);
  canvas.box(26, 2, 60, 27, 'bark4', 'bark0').box(28, 4, 56, 23, 'bark0', 'bark2');
  for (let row = 0; row < 4; row += 1) {
    const y = 7 + row * 5;
    canvas.rect(29, y + 1, 54, 1, 'stone2');
    for (let bead = 0; bead < 9; bead += 1) {
      const x = 31 + bead * 4 + (bead >= 2 + row ? 14 : 0);
      canvas.rect(x, y, 3, 3, row % 2 === 0 ? 'fire2' : 'sky2').set(x, y, row % 2 === 0 ? 'fire4' : 'sky3');
    }
  }
  return board(canvas, 56, 52, ['.#', '##', '.#', '.#', '.#']);
};

/** The sun goes in at the front, and comes out in five colours. */
const glassHouse = (): Canvas => {
  const canvas = clayHouse({ width: 112, height: 84, eaves: 30, door: 40, windows: [], trim: GREEN, dome: 86 });
  canvas.box(58, 39, 44, 28, 'bark1', 'bark0');
  const panes: readonly Colour[] = ['sky2', 'fire3', 'leaf3', 'plum2', 'sky3', 'fire2', 'leaf2', 'fire4'];
  for (let index = 0; index < 8; index += 1) {
    const [x, y] = [60 + (index % 4) * 10, 41 + (index >> 2) * 12];
    canvas.rect(x, y, 9, 11, panes[index] as Colour).line(x + 1, y + 5, x + 4, y + 1, 'stone4').rect(x + 8, y, 1, 11, 'bark0');
  }
  canvas.box(6, 36, 18, 22, 'stone1', 'stone0').rect(8, 47, 14, 9, 'fire1').rect(10, 49, 10, 7, 'fire3').rect(13, 51, 4, 5, 'fire4');
  return canvas.rect(10, 6, 10, 20, 'stone1').rect(10, 6, 3, 20, 'stone2').rect(9, 5, 12, 3, 'stone0').outline('ink');
};

const inn = (): Canvas => {
  const canvas = clayHouse({ width: 112, height: 88, eaves: 34, door: 56, windows: [18, 94], trim: RED, awning: ['fire2', 'stone4'] });
  canvas.rect(20, 14, 72, 1, 'bark1');
  // Sheets on the roof. Everything dries in Dunmarrow, whether it wants to or not.
  for (const [x, tone] of [[24, 'stone4'], [40, 'sky3'], [58, 'stone4'], [74, 'fire4']] as const) canvas.rect(x, 15, 13, 11, tone).rect(x, 15, 13, 1, 'stone2').rect(x + 4, 17, 1, 8, 'stone3');
  canvas.rect(19, 8, 2, 20, 'bark1').rect(92, 8, 2, 20, 'bark1').outline('ink');
  return board(canvas, 84, 60, ['####', '#..#', '####', '...#', '####']);
};

const smithy = (): Canvas => {
  const canvas = new Canvas(112, 92).draw(clayHouse({ width: 112, height: 84, eaves: 32, door: 40, windows: [], trim: ['stone0', 'stone1'] }), 0, 8);
  canvas.box(60, 48, 40, 34, 'ink', 'bark1').rect(62, 74, 36, 7, 'bark0').ellipse(80, 72, 11, 7, 'fire1').ellipse(80, 73, 8, 5, 'fire3').ellipse(80, 74, 4, 3, 'fire4');
  canvas.box(74, 0, 13, 32, 'stone1', 'ink').rect(75, 1, 3, 30, 'stone2').rect(72, 0, 17, 3, 'stone0');
  // Everything he had to stop making
  canvas.rect(10, 50, 12, 1, 'stone1');
  for (const x of [10, 14, 18]) canvas.rect(x, 46, 1, 16, 'stone1').ellipse(x, 45, 1.4, 1.4, 'stone2');
  return board(canvas, 40, 45, ['###', '#..', '##.', '..#', '##.'], 'ink');
};

/** It was here before the city, and nobody has dared to give it a number. */
const oldTree = (hasTags: boolean): Canvas => {
  const [width, height] = [96, 104] as const;
  const crown = [
    [48, 26, 0, 21], [28, 34, 2, 16], [68, 33, 2, 17], [16, 46, 4, 11], [81, 47, 4, 11], [40, 42, 7, 14], [59, 45, 7, 13],
  ] as const;
  const canvas = sculpt(width, height, [
    { ramp: OLD_BARK, balls: [...limb([48, 96, 0, 11], [45, 80, 0, 8], [52, 66, 0, 8], [46, 50, 0, 7]), ...limb([51, 68, 1, 5], [66, 54, 1, 4], [72, 44, 1, 3]), ...limb([46, 62, 1, 5], [30, 52, 1, 4], [24, 42, 1, 3])], rough: 0.3 },
    { ramp: OLD_BARK, balls: [...limb([44, 94, 4, 6], [30, 101, 5, 3]), ...limb([53, 94, 4, 6], [68, 101, 5, 3])], rough: 0.3 },
    { ramp: OLIVE, balls: crown.map(([x, y, z, r]) => ({ x, y, z, r })), rough: 0.4 },
  ]);
  canvas.ellipse(50, 76, 3, 5, 'ink');
  canvas.paint((x, y, current) => (current !== null && y < 62 && current.startsWith('leaf') && noise(x, y, 910) > 0.95 ? 'ink' : current)).outline('ink');
  if (!hasTags) return canvas;
  // Nine thousand four hundred and twelve, less one that somebody lost
  for (let index = 0; index < 44; index += 1) {
    const [x, y] = [10 + Math.floor(noise(index, 0, 911) * 76), 14 + Math.floor(noise(index, 1, 911) * 44)];
    if (canvas.get(x, y) === null || canvas.get(x, y + 3) === null) continue;
    canvas.rect(x, y, 1, 2, 'bark0').rect(x - 1, y + 2, 3, 3, index % 3 === 0 ? 'fire4' : 'fire3').set(x + 1, y + 4, 'bark1').set(x - 1, y + 2, 'stone4');
  }
  return canvas;
};

/** A street lamp. Each of them has a number, and somebody who comes to fill it. */
const brassLamp = (needsNoOil: boolean): Canvas => {
  const canvas = new Canvas(16, 36).rect(6, 12, 3, 21, 'bark2').rect(6, 12, 1, 21, 'fire4').rect(4, 31, 7, 4, 'bark1').rect(4, 31, 7, 1, 'fire3').rect(5, 20, 5, 1, 'fire4');
  canvas.box(3, 3, 9, 10, needsNoOil ? 'fire2' : 'fire4', 'bark0').polygon([[2, 3], [7.5, -1], [13, 3]], 'bark2').rect(6, 0, 3, 1, 'fire4');
  if (needsNoOil) canvas.rect(5, 6, 5, 5, 'fire3').rect(6, 7, 3, 4, 'fire4').rect(7, 9, 1, 2, 'stone4');
  else canvas.rect(6, 6, 3, 5, 'stone4').rect(5, 11, 5, 1, 'fire3');
  return canvas.outline('ink');
};

const palm = (): Canvas => {
  const canvas = new Canvas(44, 56);
  let at = 24;
  for (let y = 55; y > 16; y -= 1) {
    at = 22 + Math.round(Math.sin((55 - y) / 26) * 4);
    canvas.rect(at - 2, y, 5, 1, y % 4 === 0 ? 'bark0' : 'bark2').set(at - 2, y, 'bark3').set(at + 2, y, 'bark1');
  }
  for (const [dx, dy, tone] of [[-19, 9, 'leaf1'], [19, 10, 'leaf1'], [-20, -2, 'leaf2'], [18, -2, 'leaf2'], [-12, -10, 'leaf3'], [11, -11, 'leaf3'], [-9, 16, 'leaf1'], [9, 17, 'leaf1']] as const) {
    for (let step = 0; step <= 20; step += 1) {
      const t = step / 20;
      const [x, y] = [Math.round(at + dx * t), Math.round(16 + dy * t - Math.sin(t * Math.PI) * 6)];
      canvas.rect(x, y, 2, 2, tone);
      if (step % 2 === 0 && step > 3) canvas.rect(x, y + 1, 1, 4 - Math.floor(t * 2), tone === 'leaf3' ? 'leaf2' : tone);
    }
  }
  return canvas.ellipse(at - 2, 19, 2, 2, 'fire1').ellipse(at + 3, 20, 2, 2, 'bark2').outline('ink');
};

const cactus = (): Canvas => {
  const canvas = sculpt(18, 28, [{ ramp: ['leaf0', 'leaf1', 'leaf2', 'leaf3'], balls: [...limb([9, 25, 0, 3.6], [9, 6, 0, 3.6]), ...limb([9, 17, 0, 2], [3, 16, 1, 2], [3, 10, 1, 2]), ...limb([9, 14, 0, 2], [14, 13, 1, 2], [14, 7, 1, 2])] }]);
  for (let y = 4; y < 26; y += 3) canvas.set(8 + (y % 2) * 2, y, 'stone4');
  return canvas.ellipse(9, 2.5, 2, 1.6, 'plum2').set(9, 2, 'fire4').outline('ink');
};

const amphora = (): Canvas => {
  const canvas = sculpt(18, 24, [{ ramp: CLAY, balls: [...limb([9, 14, 0, 6.4], [9, 19, 0, 4]), ...limb([9, 8, 0, 2.6], [9, 4, 0, 2.6])] }]);
  canvas.rect(5, 2, 8, 2, 'bark3').rect(6, 2, 6, 1, 'ink').line(5, 6, 3, 10, 'bark2').line(13, 6, 15, 10, 'bark1');
  for (let x = 4; x < 15; x += 1) if (canvas.get(x, 13) !== null) canvas.set(x, 13, 'sky1').set(x, 15, x % 2 === 0 ? 'sky2' : 'sky1');
  return canvas.outline('ink');
};

/** Hooks for nine thousand brass tags, sorted. Only the last row is ever untidy. */
const tagBoard = (): Canvas => {
  const canvas = new Canvas(34, 32).box(1, 1, 32, 26, 'bark1', 'bark0').rect(2, 2, 30, 1, 'bark3').rect(4, 27, 3, 5, 'bark0').rect(27, 27, 3, 5, 'bark0');
  for (let row = 0; row < 4; row += 1) for (let column = 0; column < 7; column += 1) {
    if (row === 3 && column > 3) continue;
    const [x, y] = [4 + column * 4, 4 + row * 6];
    canvas.rect(x, y, 1, 1, 'ink').rect(x - 1, y + 1, 3, 4, 'fire3').set(x - 1, y + 1, 'fire4').set(x, y + 3, 'bark1');
  }
  return canvas.outline('ink');
};

const abacus = (): Canvas => {
  const canvas = new Canvas(34, 26).box(1, 1, 32, 20, 'bark4', 'bark1').rect(1, 1, 32, 1, 'bark3').rect(3, 21, 3, 5, 'bark1').rect(28, 21, 3, 5, 'bark1');
  for (let row = 0; row < 3; row += 1) {
    canvas.rect(2, 6 + row * 5, 30, 1, 'stone1');
    for (let bead = 0; bead < 6; bead += 1) canvas.rect(4 + bead * 3 + (bead > row + 1 ? 9 : 0), 5 + row * 5, 2, 3, (['fire2', 'sky1', 'leaf2'] as const)[row] as Colour);
  }
  return canvas.outline('ink');
};

/** Where sand goes in, and glass comes out. */
const kiln = (): Canvas => {
  const canvas = new Canvas(50, 52).paint((x, y) => {
    const far = Math.hypot((x - 24.5) / 23, (y - 44) / 38);
    if (y > 46 || far > 1) return null;
    const joint = y % 6 === 5 || (x + ((y / 6) | 0) * 4) % 9 === 0;
    return joint ? 'bark1' : x > 36 ? 'fire1' : noise(x >> 3, (y / 6) | 0, 920) > 0.6 ? 'bark2' : x < 14 ? 'bark3' : 'fire1';
  });
  canvas.rect(20, 0, 10, 10, 'stone0').rect(20, 0, 3, 10, 'stone1').outline('ink');
  return canvas.ellipse(25, 38, 10, 10, 'ink').rect(15, 38, 21, 9, 'ink').ellipse(25, 40, 8, 8, 'fire2').rect(17, 40, 17, 7, 'fire2').ellipse(25, 42, 5, 5, 'fire3').ellipse(25, 44, 3, 3, 'fire4').rect(13, 47, 25, 3, 'stone1').rect(13, 47, 25, 1, 'stone3');
};

const glassShelf = (): Canvas => {
  const canvas = new Canvas(32, 32).box(0, 1, 32, 30, 'bark0', 'ink').rect(1, 2, 30, 2, 'bark2');
  const tones: readonly (readonly [Colour, Colour])[] = [['sky1', 'sky3'], ['fire2', 'fire4'], ['leaf1', 'leaf3'], ['plum1', 'plum2'], ['stone2', 'stone4']];
  for (let row = 0; row < 2; row += 1) {
    const foot = 16 + row * 13;
    canvas.rect(1, foot, 30, 2, 'bark2').rect(1, foot, 30, 1, 'bark3');
    for (let index = 0; index < 5; index += 1) {
      const [dark, light] = tones[(index + row * 2) % 5] as readonly [Colour, Colour];
      const tall = 5 + ((index * 3 + row * 2) % 5);
      const x = 2 + index * 6;
      canvas.rect(x, foot - tall, 4, tall, dark).rect(x, foot - tall, 1, tall - 1, light).rect(x + 1, foot - tall - 2, 2, 2, dark);
    }
  }
  return canvas;
};

/** A lens on a stand. In front of it, the floor has a small brown spot. */
const lens = (): Canvas =>
  new Canvas(18, 30).rect(8, 17, 2, 10, 'bark2').rect(4, 27, 10, 2, 'bark1').ellipse(9, 9, 8, 8, 'bark1').ellipse(9, 9, 7, 7, 'fire3').ellipse(9, 9, 6, 6, 'sky2').line(5, 9, 9, 4, 'stone4').line(6, 10, 10, 5, 'sky3').line(12, 12, 13, 9, 'sky1').outline('ink');

const birdCage = (hasBird: boolean): Canvas => {
  const canvas = new Canvas(18, 28).rect(8, 0, 2, 3, 'bark2').rect(3, 22, 12, 2, 'bark2').rect(5, 24, 8, 3, 'bark1');
  if (hasBird) canvas.ellipse(9, 16, 3.4, 3, 'fire4').ellipse(7, 13, 2.2, 2.2, 'fire4').set(6, 13, 'ink').rect(4, 14, 1, 1, 'fire2').line(12, 17, 14, 19, 'fire3').rect(8, 19, 1, 2, 'fire2').rect(10, 19, 1, 2, 'fire2');
  canvas.rect(4, 20, 10, 1, 'bark3');
  for (const x of [3, 6, 9, 11, 14]) canvas.rect(x, 7, 1, 15, 'fire3');
  return canvas.line(3, 7, 8, 3, 'fire3').line(14, 7, 9, 3, 'fire3').line(6, 7, 8, 4, 'fire3').line(11, 7, 9, 4, 'fire3').outline('ink');
};

/** Number 643. He answers to Biscuit, and to anything else that sounds like supper. */
const dog = (): Canvas => {
  const canvas = sculpt(24, 20, [
    { ramp: ['bark1', 'bark2', 'bark3', 'bark4'], balls: [...limb([9, 11, 0, 4.4], [17, 11, 0, 4.2]), ...limb([8, 14, 1, 1.5], [8, 18, 1, 1.4]), ...limb([12, 14, 2, 1.4], [12, 18, 2, 1.3]), ...limb([18, 14, 1, 1.5], [18, 18, 1, 1.4]), ...limb([20, 9, 0, 1.3], [22, 4, 0, 1]), { x: 6, y: 7, z: 5, r: 4 }, { x: 3, y: 9, z: 6, r: 2.2 }], rough: 0.2 },
    { ramp: ['bark0', 'bark1', 'bark1'], balls: limb([8, 5, 8, 1.6], [10, 9, 8, 1.4]) },
  ]).outline('ink');
  return canvas.set(1, 8, 'ink').set(5, 6, 'ink').rect(7, 11, 4, 1, 'fire2').set(8, 12, 'fire4').set(2, 11, 'fire1');
};

/** The tower with the wheel that lowers people into the ground, and is meant to bring them back up. */
const pitHead = (): Canvas => {
  const [width, height] = [80, 116] as const;
  const canvas = new Canvas(width, height);
  const beam = (x0: number, y0: number, x1: number, y1: number): void => {
    for (let wide = 0; wide < 4; wide += 1) canvas.line(x0 + wide, y0, x1 + wide, y1, wide === 0 ? 'bark3' : wide === 3 ? 'bark0' : 'bark2');
  };
  beam(8, 114, 28, 26);
  beam(68, 114, 48, 26);
  beam(16, 80, 60, 50);
  beam(60, 80, 18, 50);
  canvas.rect(22, 46, 36, 4, 'bark2').rect(22, 46, 36, 1, 'bark4').rect(12, 78, 56, 4, 'bark2').rect(12, 78, 56, 1, 'bark4');
  canvas.ellipse(39, 22, 20, 20, 'stone0').ellipse(39, 22, 18, 18, 'stone2').ellipse(39, 22, 15, 15, null);
  for (let spoke = 0; spoke < 8; spoke += 1) canvas.line(39, 22, Math.round(39 + Math.cos((spoke * Math.PI) / 4) * 16), Math.round(22 + Math.sin((spoke * Math.PI) / 4) * 16), 'stone1');
  canvas.ellipse(39, 22, 3, 3, 'fire3').rect(24, 26, 32, 4, 'bark2').rect(24, 26, 32, 1, 'bark4');
  canvas.rect(57, 24, 1, 66, 'stone3');
  // The way in, between two timbers
  canvas.rect(26, 86, 28, 30, 'bark1').rect(26, 86, 28, 1, 'bark3').rect(26, 86, 3, 30, 'bark3').rect(29, 90, 22, 26, 'ink').rect(31, 110, 18, 2, 'dusk').rect(33, 114, 14, 2, 'stone0');
  return canvas.outline('ink');
};

/** What is left of the last of the miners' tea: a table, and twenty-three cups. */
const cups = (): Canvas => {
  const canvas = new Canvas(34, 24).box(1, 8, 32, 6, 'bark3', 'bark0').rect(2, 9, 30, 1, 'bark4').rect(3, 14, 3, 9, 'bark1').rect(28, 14, 3, 9, 'bark1');
  for (let index = 0; index < 9; index += 1) canvas.rect(3 + index * 3 + (index % 2), 5 + (index % 3) * 2, 2, 3, index % 3 === 1 ? 'sky2' : 'stone4').set(3 + index * 3 + (index % 2), 5 + (index % 3) * 2, 'bark0');
  return canvas.outline('ink');
};

/** Everything that stands in Dunmarrow and its houses. */
export function buildDesertProps(): Record<string, Canvas> {
  const house = (trim: ClayHouse['trim'], more: Partial<ClayHouse> = {}): Canvas => clayHouse({ width: 80, height: 68, eaves: 26, door: 40, windows: [16, 64], trim, ...more });
  return {
    'clay-house': house(BLUE),
    'clay-house-green': house(GREEN, { awning: ['leaf2', 'stone4'] }),
    'clay-house-dome': house(BLUE, { dome: 40, height: 80, eaves: 38 }),
    'counting-house': countingHouse(),
    'glass-house': glassHouse(),
    'clay-inn': inn(),
    'clay-smithy': smithy(),
    'old-tree': oldTree(false),
    'old-tree-tags': oldTree(true),
    'brass-lamp': brassLamp(false),
    'brass-lamp-ember': brassLamp(true),
    palm: palm(),
    cactus: cactus(),
    amphora: amphora(),
    'tag-board': tagBoard(),
    abacus: abacus(),
    kiln: kiln(),
    'glass-shelf': glassShelf(),
    lens: lens(),
    'bird-cage': birdCage(false),
    'bird-cage-home': birdCage(true),
    'pit-head': pitHead(),
    cups: cups(),
    dog: dog(),
  };
}
