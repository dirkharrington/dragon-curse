import { Canvas, dither, noise } from './canvas';
import { eye, STEEL } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt } from './sculpt';

const RUST: Ramp = ['ink', 'bark0', 'stone0', 'stone1', 'stone2'];

/** Cold light in the gaps of armour that nobody wears. */
const glow = (canvas: Canvas, x: number, y: number, wide: number): Canvas =>
  canvas.rect(x, y, wide, 2, 'sky2').rect(x + 1, y, wide - 2, 1, 'sky3');

/** It polished this armour for somebody else, and has never put it down. */
const paleSquire = (): Canvas => {
  const canvas = sculpt(64, 74, [
    { ramp: RUST, balls: limb([26, 52, -2, 5], [24, 62, -2, 4], [22, 70, 0, 3.4], [18, 71, 2, 2.6]), rough: 0.14 },
    { ramp: RUST, balls: limb([38, 52, -2, 5], [40, 62, -2, 4], [39, 70, 0, 3.4], [35, 71, 2, 2.6]), rough: 0.14, glow: -0.08 },
    { ramp: ['sky0', 'sky0', 'sky1'], balls: limb([31, 44, 0, 8.4], [31, 50, 0, 9]), rough: 0.2 },
    { ramp: STEEL, balls: limb([31, 32, 2, 10.4], [31, 40, 2, 9]), rough: 0.08 },
    { ramp: STEEL, balls: [{ x: 20, y: 29, z: 7, r: 6 }, { x: 43, y: 29, z: 5, r: 6 }], rough: 0.08 },
    { ramp: STEEL, balls: [{ x: 30, y: 15, z: 8, r: 9 }], rough: 0.06, glow: 0.05 },
    { ramp: STEEL, balls: [{ x: 26, y: 20, z: 11, r: 6.4 }], rough: 0.06 },
    // Sword arm
    { ramp: RUST, balls: limb([45, 34, 6, 4], [51, 41, 9, 3.6], [49, 46, 12, 3.4]), rough: 0.1 },
  ]).outline('ink');
  const sword = new Canvas(64, 74).polygon([[47, 42], [51, 40], [61, 10], [58, 8]], 'stone2').line(48, 41, 58, 9, 'stone4').line(43, 41, 55, 45, 'bark3').line(43, 42, 55, 46, 'bark1');
  canvas.draw(sword.outline('ink'), 0, 0);
  const shield = sculpt(64, 74, [{ ramp: ['bark0', 'bark1', 'bark2', 'bark3'], balls: [{ x: 13, y: 43, z: 0, r: 11 }], rough: 0.14 }])
    .outline('ink')
    .line(5, 43, 21, 43, 'stone1')
    .line(13, 35, 13, 51, 'stone1')
    .ellipse(13, 43, 3, 3, 'stone2')
    .set(12, 42, 'stone4');
  canvas.draw(shield, 0, 0);
  // Nobody looks out
  canvas.rect(18, 13, 16, 4, 'ink').rect(22, 21, 1, 3, 'ink').rect(26, 21, 1, 3, 'ink');
  glow(glow(canvas, 20, 14, 4), 28, 14, 4);
  canvas.line(32, 6, 30, 24, 'stone0');
  glow(canvas, 25, 26, 10);
  for (const [x, y] of [[28, 2], [36, 0], [44, 5], [24, 1]] as const) canvas.set(x, y, 'sky3').set(x, y + 1, 'sky1');
  return canvas;
};

/** It nests between the pages, and it drinks. */
const inkBat = (): Canvas => {
  const [width, height] = [84, 52] as const;
  const wing = new Canvas(width, height);
  wing.paint((x, y) => {
    const u = (x - 46) / 36;
    if (u < 0 || u > 1) return null;
    const top = 16 - Math.sin(u * Math.PI * 0.9) * 13 + u * 6;
    // Three hollows in between the fingers
    const bottom = 34 - u * 8 - Math.abs(Math.sin(u * Math.PI * 3)) * 6 + (Math.sin(u * Math.PI * 3) < 0.2 ? 2 : 0);
    if (y < top || y > bottom) return null;
    const finger = Math.abs(Math.sin(u * Math.PI * 3)) < 0.1;
    if (y < top + 2) return 'plum1';
    return finger ? 'plum0' : noise(x >> 1, y >> 1, 270) > 0.75 ? 'dusk' : 'plum0';
  });
  wing.paint((x, y, current) => (current === 'plum0' && (x + y * 2) % 11 === 0 ? 'dusk' : current));
  // Drops fall from the hem
  for (const [x, y] of [[54, 34], [64, 33], [74, 29]] as const) wing.rect(x, y, 2, 5, 'dusk').set(x, y + 6, 'dusk').set(x, y + 8, 'plum0');
  const canvas = new Canvas(width, height).draw(wing.outline('ink'), 0, 0).draw(wing.outline('ink').mirrored(), 0, 0);
  const fur: Ramp = ['ink', 'dusk', 'plum0', 'plum0', 'plum1'];
  const body = sculpt(width, height, [
    { ramp: fur, balls: [...limb([36, 12, 2, 4], [33, 2, 0, 1.4]), ...limb([48, 12, 2, 4], [51, 2, 0, 1.4])] },
    { ramp: fur, balls: limb([42, 27, 0, 8.6], [42, 34, 0, 6.4]), rough: 0.4 },
    { ramp: fur, balls: [{ x: 42, y: 17, z: 6, r: 9 }], rough: 0.3, glow: 0.06 },
    { ramp: ['skin0', 'skin1'], balls: [{ x: 42, y: 20, z: 13, r: 2.4 }] },
    { ramp: ['ink', 'dusk', 'plum0'], balls: [...limb([39, 39, 3, 1.4], [38, 44, 3, 1.2]), ...limb([45, 39, 3, 1.4], [46, 44, 3, 1.2])] },
  ]);
  canvas.draw(body.outline('ink'), 0, 0);
  eye(eye(canvas, 35, 13, 'leaf4'), 46, 13, 'leaf4');
  canvas.rect(38, 24, 9, 2, 'ink').rect(39, 25, 1, 3, 'stone4').rect(45, 25, 1, 3, 'stone4');
  return canvas.set(42, 47, 'dusk').set(42, 49, 'plum0');
};

/** What is left of a cold night when everybody else has gone. */
const shiver = (): Canvas => {
  const canvas = new Canvas(56, 66);
  canvas.paint((x, y) => {
    const down = (y - 4) / 56;
    if (down < 0 || down > 1) return null;
    const half = down < 0.24 ? 13 * Math.sqrt(1 - ((0.24 - down) / 0.24) ** 2) : 13 + (down - 0.24) * 9;
    const across = (x + 0.5 - 27 - Math.sin(down * 6) * 2) / half;
    // The hem hangs in frozen points
    const hem = 0.86 + Math.abs(((x + 2) % 9) - 4.5) * 0.034;
    if (Math.abs(across) > 1 || down > hem) return null;
    const fold = Math.sin(across * 9 + down * 4) * 0.13;
    const light = 0.62 - across * 0.36 + fold - down * 0.16 + (dither(x, y) - 0.5) * 0.16;
    return light > 0.86 ? 'stone4' : light > 0.6 ? 'sky3' : light > 0.36 ? 'sky2' : light > 0.18 ? 'sky1' : 'sky0';
  });
  canvas.outline('ink');
  const arms = sculpt(56, 66, [
    { ramp: ['sky0', 'sky1', 'sky2', 'sky3', 'stone4'], balls: limb([16, 28, 2, 4], [8, 32, 6, 3.4], [5, 26, 8, 2.6]), rough: 0.1 },
    { ramp: ['sky0', 'sky1', 'sky2', 'sky3'], balls: limb([39, 28, 2, 4], [47, 32, 6, 3.4], [50, 26, 8, 2.6]), rough: 0.1 },
  ]).outline('ink');
  canvas.draw(arms, 0, 0);
  for (const [x, y] of [[3, 20], [6, 19], [8, 22], [48, 22], [51, 19], [53, 21]] as const) canvas.rect(x, y, 1, 5, 'stone4').set(x, y - 1, 'sky3');
  // A face that is trying to remember being warm
  canvas.ellipse(21.5, 18, 2.6, 3.6, 'ink').ellipse(32.5, 18, 2.6, 3.6, 'ink').set(21, 17, 'sky3').set(32, 17, 'sky3');
  canvas.ellipse(27, 27, 2.4, 3.2, 'ink').line(17, 12, 23, 14, 'sky1').line(37, 12, 31, 14, 'sky1');
  for (const [x, y] of [[4, 8], [48, 6], [44, 12], [10, 13], [2, 44], [53, 46], [51, 38]] as const) {
    canvas.set(x, y, 'stone4').set(x - 1, y, 'sky3').set(x + 1, y, 'sky3').set(x, y - 1, 'sky3').set(x, y + 1, 'sky3');
  }
  return canvas;
};

/** The treasury has always had trouble keeping staff. */
const strongbox = (): Canvas => {
  const [width, height] = [66, 60] as const;
  const canvas = new Canvas(width, height);
  const boards = (x0: number, y0: number, wide: number, tall: number, light: Colour, dark: Colour): void => {
    canvas.box(x0, y0, wide, tall, light, 'bark0');
    for (let y = y0 + 5; y < y0 + tall - 1; y += 6) canvas.rect(x0 + 1, y, wide - 2, 1, dark);
    canvas.rect(x0 + 1, y0 + 1, wide - 2, 1, 'bark4');
    for (const x of [x0 + 4, x0 + wide - 9]) canvas.rect(x, y0, 5, tall, 'stone1').rect(x, y0, 1, tall, 'stone3').rect(x + 4, y0, 1, tall, 'stone0').set(x + 2, y0 + 3, 'stone4');
  };
  // The lid, thrown back; the mouth; the box
  canvas.polygon([[8, 22], [12, 5], [54, 3], [60, 21]], 'bark1').polygon([[11, 20], [14, 7], [52, 5], [56, 19]], 'bark2');
  canvas.line(13, 12, 54, 10, 'bark1').line(12, 16, 55, 14, 'bark1').line(14, 7, 52, 5, 'bark4');
  for (const [a, b] of [[18, 17], [46, 48]] as const) canvas.polygon([[a, 6], [a + 5, 6], [b + 6, 21], [b, 21]], 'stone1').line(a, 6, b, 21, 'stone3');
  canvas.rect(8, 21, 53, 12, 'fire0').rect(8, 21, 53, 2, 'ink');
  boards(5, 32, 58, 24, 'bark2', 'bark1');
  canvas.outline('ink');
  // Gold it has not finished
  for (const [x, y] of [[14, 30], [20, 31], [47, 30], [53, 31], [41, 31]] as const) canvas.ellipse(x, y, 3, 1.8, 'fire3').ellipse(x, y - 0.6, 2.2, 1, 'fire4');
  // Teeth above and below
  for (let index = 0; index < 7; index += 1) {
    const x = 11 + index * 7;
    canvas.polygon([[x, 21], [x + 5, 21], [x + 2.5, 28]], 'stone4').line(x + 4, 21, x + 3, 26, 'bark4');
    if (index < 6) canvas.polygon([[x + 3.5, 34], [x + 8.5, 34], [x + 6, 27]], 'stone4').line(x + 8, 33, x + 7, 29, 'bark4');
  }
  const tongue = sculpt(width, height, [{ ramp: ['fire0', 'fire1', 'fire2', 'skin1'], balls: limb([32, 29, 0, 4], [27, 36, 6, 4.4], [22, 44, 8, 4.4], [25, 51, 9, 3.4]), rough: 0.1 }]).outline('ink');
  canvas.draw(tongue, 0, 0);
  // Two eyes in the dark under the lid
  canvas.ellipse(24, 14, 4, 3.4, 'ink').ellipse(24, 14, 2.6, 2.2, 'fire4').rect(23, 13, 2, 3, 'ink').ellipse(42, 13, 4, 3.4, 'ink').ellipse(42, 13, 2.6, 2.2, 'fire4').rect(41, 12, 2, 3, 'ink');
  return canvas.box(37, 36, 9, 10, 'fire4', 'bark0').rect(40, 39, 3, 2, 'ink').rect(41, 41, 1, 3, 'ink');
};

/** Sir Halvard, who swore not to leave his post, and has not. */
export const halvard = (): Canvas => {
  const [width, height] = [128, 122] as const;
  const plate: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
  const cape: Ramp = ['ink', 'dusk', 'sky0', 'sky0', 'sky1'];
  const canvas = sculpt(width, height, [
    // A cape in rags
    { ramp: cape, balls: [...limb([50, 40, -22, 14], [44, 72, -24, 17], [38, 102, -24, 14]), ...limb([80, 40, -22, 14], [92, 72, -24, 17], [100, 104, -24, 13])], rough: 0.2 },
    // Legs
    { ramp: plate, balls: limb([56, 84, 0, 10], [52, 98, 2, 8.4], [50, 109, 4, 7.4]), rough: 0.1 },
    { ramp: plate, balls: limb([76, 84, 0, 10], [82, 98, 2, 8.4], [84, 109, 4, 7.4]), rough: 0.1 },
    { ramp: plate, balls: [{ x: 51, y: 97, z: 9, r: 6 }, { x: 82, y: 97, z: 9, r: 6 }], rough: 0.06 },
    { ramp: plate, balls: [...limb([49, 114, 6, 7], [40, 116, 9, 5]), ...limb([85, 114, 6, 7], [77, 116, 9, 5])], rough: 0.08 },
    // Skirt of mail, breastplate
    { ramp: ['ink', 'dusk', 'stone0', 'stone1'], balls: limb([54, 80, 2, 13], [66, 82, 4, 14], [78, 80, 2, 13]), rough: 0.5 },
    { ramp: plate, balls: limb([66, 50, 4, 21], [66, 64, 4, 17]), rough: 0.07 },
    // Shoulders
    { ramp: plate, balls: [{ x: 42, y: 42, z: 14, r: 13 }, { x: 91, y: 42, z: 12, r: 13 }], rough: 0.07, glow: 0.04 },
    { ramp: plate, balls: [{ x: 40, y: 49, z: 14, r: 10 }, { x: 94, y: 49, z: 12, r: 10 }], rough: 0.07, glow: -0.06 },
    // Helmet
    { ramp: plate, balls: [{ x: 64, y: 22, z: 14, r: 14 }, { x: 63, y: 28, z: 15, r: 12 }], rough: 0.05, glow: 0.05 },
    // Sword arm
    { ramp: plate, balls: limb([95, 56, 10, 7.4], [104, 70, 14, 6.6], [100, 80, 18, 6.6]), rough: 0.08 },
  ]).outline('ink');

  // The cape has seen two hundred years
  canvas.paint((x, y, current) => {
    const ragged = 97 + noise(x >> 2, 0, 281) * 20;
    const isCape = current === 'sky0' || current === 'sky1' || (current === 'dusk' && (x < 40 || x > 94));
    return isCape && y > ragged ? null : current;
  });

  // Plume and visor
  const plume = sculpt(width, height, [{ ramp: ['sky0', 'sky0', 'sky1', 'sky2'], balls: limb([64, 9, 0, 4], [74, 3, 0, 5], [86, 7, 0, 4.4], [93, 17, 0, 3], [95, 26, 0, 1.4]), rough: 0.4 }]).outline('ink');
  canvas.draw(plume, 0, 0);
  canvas.rect(50, 21, 24, 5, 'ink').rect(61, 26, 2, 12, 'ink').rect(53, 22, 7, 3, 'sky1').rect(54, 22, 5, 2, 'sky3').rect(64, 22, 7, 3, 'sky1').rect(65, 22, 5, 2, 'sky3').set(56, 23, 'stone4').set(67, 23, 'stone4');
  for (const [x, y] of [[54, 30], [57, 31], [66, 31], [69, 30], [55, 34], [68, 34]] as const) canvas.rect(x, y, 1, 2, 'ink');
  canvas.line(50, 18, 76, 18, 'stone4').line(63, 8, 62, 20, 'stone4');
  // Belt and rivets
  canvas.rect(50, 72, 33, 4, 'bark1').rect(50, 72, 33, 1, 'bark2').box(62, 70, 9, 8, 'fire3', 'bark0').rect(64, 72, 5, 4, 'bark0');
  for (const x of [52, 58, 74, 80]) canvas.set(x, 45, 'stone4').set(x, 46, 'dusk');

  // The sword, point down on the stones
  const sword = new Canvas(width, height);
  sword.polygon([[98, 84], [106, 84], [112, 114], [109, 120], [105, 115]], 'stone2').line(99, 85, 107, 115, 'stone4').line(100, 85, 108, 116, 'stone4').line(103, 86, 109, 110, 'stone0');
  sword.polygon([[88, 79], [115, 77], [116, 81], [89, 84]], 'fire3').line(88, 79, 115, 77, 'fire4').rect(99, 62, 5, 16, 'bark1').rect(99, 62, 1, 16, 'bark2').ellipse(101, 60, 4, 4, 'fire3').set(100, 59, 'fire4');
  canvas.draw(sword.outline('ink'), 0, 0);
  const glove = sculpt(width, height, [{ ramp: plate, balls: limb([97, 70, 4, 5], [105, 71, 4, 4.6]), rough: 0.08 }]).outline('ink');
  canvas.draw(glove, 0, 0);

  // A shield as tall as a door, with the arms of a house that nobody remembers
  const shield = new Canvas(width, height);
  shield.paint((x, y) => {
    const top = 50 + Math.abs(x - 28) * 0.12;
    const half = y < 88 ? 21 : 21 * Math.sqrt(Math.max(0, 1 - ((y - 88) / 28) ** 2));
    const across = (x + 0.5 - 28) / Math.max(half, 0.1);
    if (y < top || y > 115 || Math.abs(across) > 1) return null;
    if (Math.abs(across) > 1 - 3 / Math.max(half, 3) || y < top + 3) return across < 0 ? 'stone3' : 'stone1';
    const worn = noise(x >> 1, y >> 1, 282);
    const quarter = (x < 28) === (y < 80);
    const light = -across * 0.4 + (worn - 0.5) * 0.3;
    return quarter ? (light > 0.12 ? 'sky2' : light > -0.25 ? 'sky1' : 'sky0') : light > 0.12 ? 'stone4' : light > -0.25 ? 'stone3' : 'stone2';
  });
  // A rising sun: the sign of the Dawn
  shield.ellipse(28, 82, 8, 8, 'fire3').ellipse(28, 82, 6, 6, 'fire4').rect(18, 83, 21, 7, 'bark0').rect(18, 83, 21, 1, 'fire1');
  for (const [dx, dy] of [[0, -14], [-8, -11], [8, -11], [-13, -5], [13, -5]] as const) shield.line(28 + Math.round(dx * 0.72), 82 + Math.round(dy * 0.72), 28 + dx, 82 + dy, 'fire4');
  for (const [x0, y0, x1, y1] of [[14, 60, 22, 72], [36, 98, 41, 90], [20, 98, 24, 106]] as const) shield.line(x0, y0, x1, y1, 'stone0').line(x0 + 1, y0, x1 + 1, y1, 'stone4');
  canvas.draw(shield.outline('ink'), 0, 0);
  // His breath, if he still had any
  for (const [x, y] of [[46, 12], [80, 14], [110, 48], [8, 44], [118, 100], [6, 96], [86, 2]] as const) canvas.set(x, y, 'sky3').set(x, y + 1, 'sky2').set(x, y + 2, 'sky1');
  return canvas;
};

/** Everything that keeps watch in the Undercroft. */
export function buildCryptEnemies(): Record<string, Canvas> {
  return {
    'pale-squire': paleSquire(),
    'ink-bat': inkBat(),
    shiver: shiver(),
    strongbox: strongbox(),
    halvard: halvard(),
  };
}
