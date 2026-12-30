import { FLOOR, lit, onFloor, shade } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import { CREAM, STEEL } from './creatureKit';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt } from './sculpt';
import { VIEW } from '../../src/game/presenters/view';

const SACK: Ramp = ['bark1', 'bark2', 'bark3', 'bark4'];

/** Two sacks, a broomstick and most of a kitchen. Brannoc built it to be hit. */
export function drawDummy(): Canvas {
  const [width, height] = [72, 78] as const;
  const canvas = new Canvas(width, height);
  // The post it stands on, which has a foot like a cross
  canvas.rect(34, 60, 5, 15, 'bark2').rect(34, 60, 2, 15, 'bark3').rect(20, 73, 33, 4, 'bark1').rect(20, 73, 33, 1, 'bark3');
  // Straw where the seams have given up
  const tuft = (x: number, y: number, way: 1 | -1, seed: number): void => {
    for (let index = 0; index < 7; index += 1) {
      const long = 5 + noise(index, seed, 4100) * 4;
      canvas.line(x, y, Math.round(x + way * long), Math.round(y + (index - 3) * 1.4), (['fire4', 'bark4', 'bark3'] as const)[index % 3] as Colour);
    }
  };
  tuft(25, 56, -1, 1);
  tuft(46, 60, 1, 2);
  tuft(28, 34, -1, 3);
  canvas.outline('ink');
  const body = sculpt(width, height, [
    // The broomstick that serves as arms
    { ramp: RAMPS.wood, balls: limb([10, 41, 0, 1.9], [62, 35, 0, 1.9]) },
    { ramp: SACK, balls: limb([36, 40, 2, 11], [36, 50, 3, 13.4], [36, 57, 2, 11]), rough: 0.18 },
    // A patch, and a belt of rope
    { ramp: ['sky0', 'sky1', 'sky2'], balls: [{ x: 43, y: 56, z: 11, r: 4.4 }] },
    { ramp: RAMPS.wood, balls: Array.from({ length: 18 }, (_, i) => ({ x: 27 + i * 1.06, y: 33 + Math.sin((i / 17) * Math.PI) * 2, z: 12, r: 1.3 })) },
    { ramp: CREAM, balls: [{ x: 36, y: 23, z: 6, r: 9.6 }], rough: 0.14 },
    // The mallet in its right hand
    { ramp: RAMPS.wood, balls: limb([11, 46, 8, 1.5], [11, 26, 8, 1.5]) },
  ]);
  canvas.draw(body.outline('ink'), 0, 0);
  canvas.draw(new Canvas(width, height).box(3, 18, 17, 9, 'bark2', 'ink').rect(4, 19, 15, 2, 'bark3').rect(4, 19, 3, 7, 'bark4').rect(16, 19, 3, 7, 'bark1'), 0, 0);
  // A dented pot for a helmet, with one handle
  const pot = sculpt(width, height, [
    { ramp: STEEL, balls: limb([30, 13, 12, 5.4], [36, 11, 14, 6.4], [42, 13, 12, 5.4]), rough: 0.1 },
  ]).outline('ink');
  canvas.draw(pot.rect(24, 17, 25, 2, 'stone3').rect(24, 19, 25, 1, 'ink').rect(49, 15, 4, 1, 'ink').rect(49, 16, 5, 2, 'stone1').rect(49, 18, 5, 1, 'ink'), 0, 0);
  canvas.set(33, 11, 'stone1').set(34, 12, 'stone1').set(34, 11, 'ink');
  // A face in chalk and charcoal, which does not know how it feels about this
  canvas.rect(30, 22, 4, 4, 'ink').rect(31, 23, 1, 1, 'stone4').rect(39, 22, 3, 3, 'ink').set(39, 22, 'stone4');
  canvas.line(29, 20, 34, 21, 'bark0').line(39, 20, 43, 19, 'bark0');
  canvas.line(32, 29, 35, 28, 'bark0').line(35, 28, 38, 29, 'bark0').line(38, 29, 40, 28, 'bark0');
  // Where to aim
  for (const [rx, colour] of [[6.4, 'fire1'], [4.4, 'bark4'], [2.4, 'fire1']] as const) canvas.ellipse(33, 47, rx, rx, colour);
  // The pot lid in its left hand
  const lid = new Canvas(width, height).paint((x, y): Colour | null => {
    const far = Math.hypot(x + 0.5 - 59, (y + 0.5 - 38) * 0.96);
    if (far > 11) return null;
    const light = 0.62 - ((x - 59) * 0.5 + (y - 38) * 0.7) / 26 - (Math.abs(far - 7.4) < 0.7 ? 0.24 : 0);
    return shade(['stone0', 'stone1', 'stone2', 'stone3', 'stone4'], light, x, y);
  });
  lid.outline('ink').ellipse(59, 38, 2.6, 2.6, 'ink').ellipse(59, 38, 1.7, 1.7, 'bark3').set(58, 37, 'bark4');
  return canvas.draw(lid, 0, 0);
}

/** The same dummy as it stands in the corner of the smithy. */
export function drawDummyProp(): Canvas {
  // A cross of two sticks, with a sack on each and a pot on top
  const canvas = new Canvas(20, 29)
    .rect(9, 20, 2, 7, 'bark2')
    .rect(5, 26, 10, 2, 'bark1')
    .rect(5, 26, 10, 1, 'bark3')
    .rect(1, 13, 18, 2, 'bark2')
    .rect(1, 13, 18, 1, 'bark3')
    .rect(6, 12, 8, 10, 'bark3')
    .rect(6, 12, 3, 10, 'bark4')
    .rect(13, 13, 1, 9, 'bark2')
    .rect(6, 21, 8, 1, 'bark2')
    .rect(6, 5, 8, 7, 'bark4')
    .rect(13, 6, 1, 6, 'bark3')
    .rect(6, 11, 8, 1, 'bark1')
    .rect(5, 1, 10, 4, 'stone2')
    .rect(6, 1, 5, 1, 'stone4')
    .rect(4, 5, 12, 1, 'stone1')
    .outline('ink');
  canvas.rect(7, 7, 2, 2, 'ink').rect(11, 7, 2, 2, 'ink').rect(9, 9, 3, 1, 'bark1');
  canvas.rect(8, 15, 4, 4, 'fire1').rect(9, 16, 2, 2, 'bark4');
  // The mallet on one side, the pot lid on the other
  canvas.box(0, 8, 5, 5, 'bark2', 'ink').rect(1, 9, 3, 1, 'bark4');
  return canvas.ellipse(16.5, 14, 3.4, 3.8, 'ink').ellipse(16.5, 14, 2.4, 2.8, 'stone2').rect(15, 12, 2, 1, 'stone4').set(16, 14, 'ink');
}

/** The smithy at Hearthmere, seen from where the dummy hangs. */
export function drawSmithyBackdrop(): Canvas {
  const { width, height } = VIEW;
  const lights = [[70, 66, 210, 0.74], [318, 30, 130, 0.34]] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.17 + lit(x, y, lights);
    if (y >= FLOOR) {
      // The same flagstones as on the map, with the light of the fire on them
      const [u, v] = onFloor(x, y);
      const row = Math.floor(v / 9);
      const across = (u + (row % 2) * 5) / 10;
      // Far away, the gaps are too narrow to be seen
      const isJoint = y > FLOOR + 14 && (v % 9 < 0.5 + v * 0.02 || across - Math.floor(across) < 0.05);
      const tone = y > FLOOR + 8 ? (noise(Math.floor(across), row, 4111) - 0.5) * 0.14 : 0;
      return shade(['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'bark4'], 0.08 + light * 0.78 + tone - (isJoint ? 0.2 : 0), x, y);
    }
    // Rough stones between dark beams
    const isBeam = [8, 146, 252, 372].some((at) => Math.abs(x - at) < 6) || y < 7 || Math.abs(y - 50) < 3;
    if (isBeam) {
      const isEdge = [8, 146, 252, 372].some((at) => Math.abs(x - at) === 5) || y === 6 || Math.abs(y - 50) === 2;
      return isEdge ? 'ink' : shade(['ink', 'bark0', 'bark1', 'bark2'], light * 0.9 + (noise(x, y >> 3, 4113) - 0.5) * 0.12, x, y);
    }
    const course = Math.floor(y / 9);
    const along = Math.floor((x + (course % 2) * 8) / 16);
    const isJoint = y % 9 === 8 || (x + (course % 2) * 8) % 16 === 15;
    return shade(['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'bark4'], light * 0.84 + (noise(along, course, 4114) - 0.5) * 0.16 - (isJoint ? 0.2 : 0), x, y);
  });
  // The hearth, with its hood
  canvas.paint((x, y, current) => {
    const across = Math.abs(x + 0.5 - 72);
    if (y < 36 && across < 18 + y * 0.7) return across > 16 + y * 0.7 ? 'ink' : shade(['ink', 'stone0', 'stone1', 'stone2'], 0.5 - (x - 72) * 0.008, x, y);
    if (y >= 36 && y < FLOOR + 6 && across < 50) {
      if (across < 34 && y > 44 && y < FLOOR - 8) {
        const flame = FLOOR - 8 - (18 + Math.sin(x * 0.3) * 4 + Math.sin(x * 0.13 + 1) * 6 + noise(x >> 1, 1, 4115) * 5) * (1.15 - across / 44);
        if (y < flame) return dither(x, y) > 0.7 ? 'fire0' : 'ink';
        return y < flame + 3 ? 'fire1' : y < flame + 7 ? 'fire2' : y < flame + 13 ? 'fire3' : 'fire4';
      }
      const row = Math.floor(y / 7);
      const isJoint = y % 7 === 6 || (x + (row % 2) * 7) % 14 === 0;
      return across > 48 ? 'ink' : shade(['ink', 'stone0', 'stone1', 'stone2', 'bark4'], 0.56 - across * 0.004 - (isJoint ? 0.26 : 0), x, y);
    }
    return current;
  });
  // Tongs, hammers and horseshoes on the wall, and one very ambitious ladle
  canvas.rect(168, 20, 70, 3, 'bark3').rect(168, 23, 70, 1, 'ink');
  for (const [x, long] of [[176, 18], [190, 14], [204, 20]] as const) {
    canvas.rect(x, 23, 2, long, 'bark3').rect(x + 1, 23, 1, long, 'bark1');
    canvas.box(x - 4, 23 + long, 10, 6, 'stone1', 'ink').rect(x - 3, 24 + long, 8, 1, 'stone3');
  }
  canvas.rect(224, 23, 2, 17, 'stone2').rect(225, 23, 1, 17, 'stone0').ellipse(225, 43, 7, 4.4, 'ink').ellipse(225, 42, 5.6, 3.2, 'stone2').ellipse(224, 41.4, 3.6, 1.6, 'stone0');
  for (const x of [272, 290]) canvas.ellipse(x, 28, 5.4, 6, 'ink').ellipse(x, 28, 4.4, 5, 'stone2').ellipse(x, 29, 2, 3, 'dusk').rect(x - 2, 31, 4, 4, 'dusk');
  // A window with the morning in it
  canvas.box(306, 14, 30, 26, 'sky3', 'ink').rect(307, 28, 28, 11, 'leaf3').rect(307, 26, 28, 2, 'leaf2').rect(320, 15, 2, 24, 'bark1').rect(307, 26, 28, 2, 'bark1').rect(304, 40, 34, 2, 'bark3');
  // The anvil on its block
  canvas.box(342, FLOOR - 4, 24, 16, 'bark1', 'ink').rect(343, FLOOR - 3, 5, 14, 'bark2').ellipse(354, FLOOR - 4, 11, 2.4, 'bark3');
  return canvas.draw(
    new Canvas(48, 20).rect(12, 2, 26, 5, 'stone2').rect(12, 2, 26, 1, 'stone4').polygon([[12, 2], [2, 3], [12, 7]], 'stone2').rect(20, 7, 11, 5, 'stone1').rect(15, 12, 21, 4, 'stone1').rect(15, 12, 21, 1, 'stone2').outline('ink'),
    330,
    FLOOR - 21,
  );
}
