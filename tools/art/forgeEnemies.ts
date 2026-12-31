import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const STEEL: Ramp = ['ink', 'stone0', 'stone1', 'stone2', 'stone3', 'stone4'];
const IRON: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];
const SKIN: Ramp = ['bark1', 'skin0', 'skin1', 'skin2', 'skin2'];

/** What fell off the anvil in nine hundred years. It has pulled itself together. */
const offcut = (): Canvas => {
  const canvas = sculpt(84, 70, [
    { ramp: IRON, balls: limb([42, 36, 0, 15], [44, 44, 2, 16]), rough: 0.5 },
    { ramp: STEEL, balls: [...limb([28, 40, 8, 5], [14, 32, 12, 4], [8, 44, 14, 3]), ...limb([56, 40, 8, 5], [70, 30, 12, 4], [76, 42, 14, 3])], rough: 0.4 },
    { ramp: IRON, balls: [...limb([34, 54, 4, 5], [28, 66, 6, 4]), ...limb([52, 54, 4, 5], [58, 66, 6, 4])], rough: 0.4 },
  ]).outline('ink');
  // Bent nails, half a hinge, a horseshoe that did not work out, and the wrong end of a sword
  canvas.polygon([[36, 24], [40, 2], [45, 22]], 'stone3').line(40, 3, 43, 22, 'stone4').line(37, 23, 40, 3, 'stone1');
  canvas.polygon([[52, 26], [62, 10], [58, 30]], 'stone2').line(54, 26, 62, 11, 'stone4');
  canvas.box(20, 28, 10, 6, 'bark2', 'ink').rect(21, 29, 8, 1, 'bark3').set(23, 31, 'ink').set(27, 31, 'ink');
  canvas.paint((x, y, colour) => {
    const far = Math.hypot(x - 43, (y - 46) * 1.05);
    return far > 6 && far < 9.4 && y < 52 ? (x < 42 ? 'stone3' : 'stone1') : colour;
  });
  for (const [x, y] of [[36, 44], [38, 40], [48, 40], [50, 44]] as const) canvas.set(x, y, 'ink');
  // Two sparks that never went out
  canvas.ellipse(39, 31, 3, 2.6, 'ink').ellipse(50, 32, 3, 2.6, 'ink').ellipse(39, 31, 1.6, 1.6, 'fire3').ellipse(50, 32, 1.6, 1.6, 'fire3').set(39, 30, 'fire4').set(50, 31, 'fire4');
  for (const [x, y, u, v] of [[8, 44, 4, 52], [8, 44, 10, 52], [76, 42, 72, 50], [76, 42, 79, 50]] as const) canvas.line(x, y, u, v, 'stone3');
  return canvas.outline('ink');
};

/** It breathed for somebody else all its life. Now it breathes for itself, and enjoys it far too much. */
const oldBellows = (): Canvas => {
  const [width, height] = [104, 76] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const across = (x - 24) / 66;
    if (across < 0 || across > 1) return null;
    const half = 6 + Math.sin(Math.min(1, across * 1.15) * Math.PI * 0.62) * 25;
    const off = (y + 0.5 - 37) / half;
    if (Math.abs(off) > 1) return null;
    // Leather in folds, between two boards
    if (Math.abs(off) > 0.8) return off < 0 ? (Math.abs(off) > 0.93 ? 'bark4' : 'bark3') : Math.abs(off) > 0.93 ? 'bark0' : 'bark1';
    const fold = Math.sin(off * 13);
    const light = 0.5 - off * 0.34 + fold * 0.26 + (noise(x >> 1, y >> 1, 3400) - 0.5) * 0.14 + (dither(x, y) - 0.5) * 0.12;
    return (['bark0', 'fire0', 'bark1', 'bark2', 'bark3'] as const)[Math.max(0, Math.min(4, Math.round(light * 4)))] as Colour;
  });
  canvas.outline('ink').draw(sculpt(width, height, [{ ramp: STEEL, balls: limb([26, 37, 6, 7], [13, 38, 8, 5], [3, 39, 8, 4]), rough: 0.12 }]).outline('ink'), 0, 0);
  // The handles are its ears
  canvas.polygon([[82, 14], [98, 4], [101, 8], [88, 20]], 'bark2').line(83, 14, 98, 5, 'bark4').polygon([[82, 60], [98, 70], [101, 66], [88, 54]], 'bark1').line(88, 55, 101, 66, 'bark3');
  for (let at = 0; at < 9; at += 1) canvas.set(30 + at * 6, Math.round(37 - (6 + Math.sin(Math.min(1, ((6 + at * 6) / 66) * 1.15) * Math.PI * 0.62) * 25) * 0.87), 'fire4');
  // A face that has only ever wanted to blow
  canvas.ellipse(38, 29, 5, 5, 'ink').ellipse(38, 29, 3.6, 3.6, 'stone4').ellipse(37, 30, 1.6, 1.8, 'ink').ellipse(52, 26, 5, 5, 'ink').ellipse(52, 26, 3.6, 3.6, 'stone4').ellipse(51, 27, 1.6, 1.8, 'ink');
  canvas.line(33, 22, 41, 23, 'ink').line(47, 19, 56, 19, 'ink');
  const whole = new Canvas(width + 8, height).draw(canvas, 7, 0);
  for (const [x, y, r] of [[6, 27, 2.4], [3, 50, 2], [11, 55, 1.6]] as const) whole.ellipse(x, y, r, r, 'stone2');
  return whole.outline('ink');
};

/** Every apprentice made one. Nobody ever finished it, and it has not forgiven anybody. */
const practicePiece = (): Canvas => {
  const [width, height] = [92, 108] as const;
  const canvas = sculpt(width, height, [
    { ramp: IRON, balls: [...limb([39, 68, 0, 7], [36, 86, 2, 6], [35, 100, 4, 5]), ...limb([54, 68, 0, 7], [58, 84, 2, 5])], rough: 0.16 },
    { ramp: STEEL, balls: limb([46, 40, 4, 15], [46, 56, 4, 12]), rough: 0.1, glow: 0.02 },
    { ramp: STEEL, balls: [{ x: 28, y: 34, z: 11, r: 9 }, { x: 65, y: 35, z: 9, r: 7 }], rough: 0.1 },
    { ramp: IRON, balls: [...limb([26, 40, 12, 5], [18, 54, 15, 4.6], [24, 66, 18, 4]), ...limb([66, 40, 10, 5], [76, 50, 12, 4])], rough: 0.14 },
    { ramp: STEEL, balls: [{ x: 46, y: 18, z: 10, r: 11 }, { x: 46, y: 23, z: 10, r: 9 }], rough: 0.08 },
  ]).outline('ink');
  // The visor sits crooked. Behind it there is nobody, and a little light.
  canvas.polygon([[36, 17], [56, 14], [56, 19], [36, 22]], 'ink').rect(40, 18, 3, 2, 'fire3').rect(50, 16, 3, 2, 'fire3').line(46, 22, 47, 31, 'stone0');
  // Holes in the breastplate, where the rivets were going to go, and the chalk marks beside them
  for (const [x, y] of [[36, 38], [36, 46], [38, 54], [56, 38], [56, 46], [54, 54]] as const) canvas.ellipse(x, y, 1.4, 1.4, 'ink').line(x + 3, y - 1, x + 4, y + 1, 'stone4');
  // One leg stops at the knee, because it was Friday
  canvas.line(52, 86, 64, 84, 'ink').rect(55, 87, 6, 18, 'bark2').rect(55, 87, 2, 18, 'bark3').rect(53, 104, 10, 3, 'bark1');
  // A hammer, and an arm that only goes as far as the elbow
  canvas.line(25, 68, 12, 28, 'bark3').line(26, 68, 13, 28, 'bark2').line(27, 68, 14, 28, 'bark1').box(2, 16, 22, 13, 'stone1', 'ink').rect(3, 17, 20, 2, 'stone3').rect(3, 26, 20, 2, 'stone0');
  canvas.ellipse(77, 51, 4, 4, 'ink').ellipse(77, 51, 2.4, 2.4, 'dusk');
  // A tag with a mark on it. It is not a good one.
  canvas.box(60, 58, 13, 15, 'bark4', 'bark1').line(66, 54, 66, 58, 'stone2').line(63, 63, 69, 69, 'fire1').line(69, 63, 63, 69, 'fire1');
  return canvas.outline('ink');
};

/** Una. She has rolled up her sleeves. */
const una = (): Canvas => {
  const [width, height] = [128, 124] as const;
  const blouse: Ramp = ['ink', 'bark0', 'fire0', 'fire1', 'fire2'];
  const hair: Ramp = ['stone1', 'stone2', 'stone3', 'stone4', 'stone4'];
  const canvas = sculpt(width, height, [
    { ramp: ['ink', 'dusk', 'stone0', 'stone1'], balls: [...limb([54, 88, -4, 13], [50, 106, -2, 12], [49, 116, 0, 9]), ...limb([74, 88, -4, 13], [80, 106, -2, 12], [81, 116, 0, 9])], rough: 0.14 },
    { ramp: blouse, balls: [...limb([64, 48, 0, 22], [64, 68, 0, 22]), { x: 42, y: 46, z: 4, r: 13 }, { x: 87, y: 46, z: 3, r: 13 }], rough: 0.1 },
    // Arms like other people's legs
    { ramp: SKIN, balls: [...limb([33, 54, 12, 9.6], [22, 68, 16, 9], [20, 82, 20, 8]), ...limb([95, 52, 10, 9.6], [108, 42, 14, 9], [106, 24, 18, 8])], rough: 0.06 },
    { ramp: blouse, balls: [...limb([38, 48, 12, 10.6], [33, 55, 12, 10.4]), ...limb([90, 48, 10, 10.6], [96, 51, 10, 10.4])], rough: 0.2, glow: 0.05 },
    { ramp: SKIN, balls: [...limb([64, 34, 6, 7], [64, 40, 6, 8]), { x: 64, y: 21, z: 12, r: 13 }, { x: 64, y: 28, z: 13, r: 10.4 }], rough: 0.05 },
    { ramp: hair, balls: [{ x: 64, y: 14, z: 6, r: 13.6 }, ...limb([52, 14, 14, 5], [58, 8, 17, 5], [70, 8, 17, 5], [77, 15, 14, 5])], rough: 0.18 },
    { ramp: SKIN, balls: [...limb([18, 86, 24, 7], [23, 89, 25, 6]), ...limb([105, 18, 22, 7], [107, 13, 24, 6])] },
  ]).outline('ink');
  // An apron with nine hundred years of sparks in it
  canvas.paint((x, y, colour) => {
    if (colour === null || y < 52 || y > 108) return colour;
    const half = y < 72 ? 15 : 15 + (y - 72) * 0.36;
    const off = x + 0.5 - 64;
    if (Math.abs(off) > half) return colour;
    if (Math.abs(off) > half - 1.4 || y === 52 || y > 106) return 'bark0';
    if (noise(x >> 1, y >> 1, 3410) > 0.92) return 'ink';
    return y === 53 ? 'bark4' : off < -half * 0.35 ? 'bark3' : off > half * 0.55 ? 'bark1' : 'bark2';
  });
  canvas.line(52, 52, 55, 40, 'bark2').line(53, 52, 56, 40, 'bark1').line(76, 52, 73, 40, 'bark1').line(77, 52, 74, 40, 'bark0').rect(46, 74, 37, 3, 'bark0').rect(46, 74, 37, 1, 'bark3');
  canvas.box(56, 82, 17, 13, 'bark1', 'bark0').rect(57, 83, 15, 1, 'bark3').line(60, 78, 60, 86, 'stone3').line(65, 76, 65, 86, 'bark4').line(66, 76, 66, 86, 'bark3').line(70, 79, 70, 86, 'stone2');
  // A face that has looked into a fire, and thought about it
  canvas.rect(55, 21, 5, 4, 'stone4').rect(69, 21, 5, 4, 'stone4').rect(57, 22, 3, 3, 'bark1').rect(70, 22, 3, 3, 'bark1').set(58, 23, 'ink').set(71, 23, 'ink');
  canvas.line(53, 18, 60, 19, 'stone2').line(53, 17, 60, 18, 'stone4').line(68, 19, 75, 18, 'stone2').line(68, 18, 75, 17, 'stone4').line(64, 23, 63, 28, 'skin0').line(63, 28, 66, 28, 'skin0');
  canvas.line(58, 32, 69, 32, 'fire0').set(57, 31, 'skin0').set(70, 31, 'skin0').line(52, 25, 50, 27, 'skin0').line(76, 25, 78, 27, 'skin0').ellipse(73, 29, 2, 1.4, 'stone0');
  // Her hammer. Two people could sit on it.
  const hammer = new Canvas(width, height).line(103, 2, 111, 46, 'bark1').line(104, 2, 112, 46, 'bark3').line(105, 2, 113, 46, 'bark3').line(106, 2, 114, 46, 'bark1');
  canvas.draw(hammer.outline('ink'), 0, 0).draw(sculpt(width, height, [{ ramp: SKIN, balls: limb([104, 17, 4, 6.4], [111, 16, 5, 5.4]) }]).outline('ink'), 0, 0);
  canvas.polygon([[84, 0], [122, 0], [124, 13], [86, 16]], 'stone1').polygon([[84, 0], [122, 0], [122, 3], [84, 4]], 'stone3').polygon([[86, 13], [124, 10], [124, 13], [86, 16]], 'stone0').line(98, 1, 99, 15, 'ink').line(113, 0, 114, 13, 'ink');
  // And tongs, with something in them that is still white
  canvas.line(22, 90, 44, 112, 'stone0').line(23, 89, 45, 111, 'stone2').line(26, 88, 46, 106, 'stone1').ellipse(47, 110, 5, 4, 'fire3').ellipse(47, 110, 3, 2.4, 'stone4');
  canvas.outline('ink');
  // Her hair is up, so that it does not get into the fire. A pencil holds it.
  const bun = sculpt(width, 24, [{ ramp: hair, balls: [{ x: 64, y: 9, z: 0, r: 7.6 }] }]).line(54, 13, 76, 4, 'fire3').line(54, 14, 76, 5, 'bark1').outline('ink');
  return new Canvas(width, height + 11).draw(bun, 0, 0).draw(canvas, 0, 11);
};

/** A coat, and in it the place where somebody is not. */
const hollow = (coat: Ramp, wide: number, extra: (canvas: Canvas) => Canvas): Canvas => {
  const [width, height] = [120, 118] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const down = (y - 28) / 88;
    if (down < 0 || down > 1) return null;
    const ragged = down > 0.9 ? noise(x >> 1, 0, 3420) * 0.16 : 0;
    if (down + ragged > 1) return null;
    const half = 12 + Math.min(1, down * 5) * wide + down * 7;
    const across = (x + 0.5 - 60) / half;
    if (Math.abs(across) > 1) return null;
    // It hangs open, and it is dark in there
    if (Math.abs(across) < 0.2 + down * 0.14 && down > 0.05) return noise(x >> 1, y >> 1, 3421) > 0.95 ? 'plum0' : 'ink';
    const fold = Math.sin(across * 10 + down * 3);
    const light = 0.52 - across * 0.26 + fold * 0.15 - down * 0.1 + (dither(x, y) - 0.5) * 0.14;
    return coat[Math.max(0, Math.min(coat.length - 1, Math.round(light * (coat.length - 1))))] as Colour;
  });
  canvas.draw(
    sculpt(width, height, [
      { ramp: coat, balls: [...limb([60 - wide - 8, 42, 8, 8], [60 - wide - 20, 60, 12, 7], [60 - wide - 14, 76, 16, 6.4]), ...limb([60 + wide + 8, 42, 8, 8], [60 + wide + 22, 56, 12, 7], [60 + wide + 26, 72, 16, 6.4])], rough: 0.08 } satisfies Part,
    ]),
    0,
    0,
  );
  canvas.outline('ink').ellipse(60 - wide - 13, 81, 5, 3, 'ink').ellipse(60 + wide + 26, 78, 5, 3, 'ink');
  // Where the face would be, there are the five holes of a name that has been unpicked
  canvas.paint((x, y, colour) => {
    const far = Math.hypot((x - 59.5) / 11, (y - 18) / 13);
    if (far > 1) return colour;
    return far > 0.86 ? (dither(x, y) > 0.4 ? 'plum1' : 'plum0') : noise(x >> 1, y >> 1, 3422) > 0.93 ? 'plum0' : 'ink';
  });
  return extra(canvas).outline('ink');
};

const eyes = (canvas: Canvas, colour: Colour): Canvas => canvas.rect(54, 17, 4, 2, colour).rect(63, 17, 4, 2, colour);

/** The coat of a soldier. It stands to attention, because the coat remembers how. */
const asSoldier = (): Canvas =>
  hollow(['ink', 'sky0', 'sky0', 'sky1', 'sky2'], 15, (canvas) => {
    for (let y = 40; y < 84; y += 8) canvas.rect(45, y, 3, 3, 'fire4').rect(73, y, 3, 3, 'fire4');
    canvas.rect(33, 34, 14, 4, 'fire4').rect(73, 34, 14, 4, 'fire4');
    for (const x of [33, 36, 39, 42, 74, 77, 80, 83]) canvas.rect(x, 38, 2, 4, 'fire3');
    canvas.rect(36, 76, 48, 4, 'bark1').rect(36, 76, 48, 1, 'bark3').box(56, 75, 8, 6, 'fire4', 'bark0');
    canvas.polygon([[46, 9], [74, 9], [70, 1], [50, 1]], 'sky0').rect(44, 8, 32, 3, 'ink').rect(50, 1, 20, 1, 'sky2').rect(57, 3, 6, 4, 'fire4');
    // Somebody else's sword
    canvas.line(30, 80, 6, 26, 'stone4').line(31, 80, 7, 26, 'stone2').line(32, 80, 8, 26, 'stone1').line(24, 79, 38, 73, 'fire4').line(24, 80, 38, 74, 'bark2');
    return eyes(canvas, 'sky3');
  });

/** The gown of a scholar. There is still a biscuit in the pocket. */
const asScholar = (): Canvas =>
  hollow(['ink', 'plum0', 'plum0', 'plum1', 'plum2'], 18, (canvas) => {
    canvas.polygon([[40, 32], [52, 28], [56, 56], [48, 62]], 'fire0').polygon([[80, 32], [68, 28], [64, 56], [72, 62]], 'fire0').line(41, 33, 48, 61, 'fire2').line(79, 33, 72, 61, 'fire2');
    canvas.polygon([[42, 7], [60, 1], [78, 7], [60, 13]], 'dusk').line(42, 7, 60, 1, 'plum1').line(60, 1, 78, 7, 'plum1').line(74, 8, 76, 18, 'fire4').rect(75, 18, 3, 4, 'fire4');
    // Pages, going round it, in no order
    for (let at = 0; at < 9; at += 1) {
      const angle = at * 0.7 + 0.3;
      const [x, y] = [Math.round(60 + Math.cos(angle) * 52), Math.round(62 + Math.sin(angle) * 40)];
      if (canvas.get(x, y) === null) canvas.polygon([[x - 5, y - 3], [x + 4, y - 5], [x + 5, y + 3], [x - 4, y + 5]], 'stone4').line(x - 3, y - 1, x + 3, y - 2, 'stone1').line(x - 3, y + 2, x + 3, y + 1, 'stone1');
    }
    return eyes(canvas, 'plum2');
  });

/** A coat of feathers. It came from a man who said that he could fly. Now it can. */
const asFeathers = (isUp: boolean): Canvas => {
  const canvas = hollow(['ink', 'dusk', 'stone0', 'stone1', 'stone2'], 13, (canvas) => {
    for (const side of [-1, 1]) {
      for (let at = 0; at < 7; at += 1) {
        const from = [60 + side * (26 + at * 1.5), 40 + at * 3] as const;
        const to = [60 + side * (isUp ? 58 - at * 2.5 : 46 - at * 2), isUp ? 12 + at * 10 : 78 + at * 5] as const;
        canvas.polygon([[from[0], from[1] - 3], [to[0], to[1]], [from[0], from[1] + 5]], at % 2 === 0 ? 'stone0' : 'stone1').line(Math.round(from[0]), from[1], Math.round(to[0]), to[1], 'stone3');
      }
    }
    canvas.paint((x, y, colour) => (colour !== null && y > 40 && y < 112 && Math.abs(x - 60) > 9 && Math.abs(x - 60) < 34 && (y + ((x >> 3) % 2) * 4) % 8 === 0 ? 'stone3' : colour));
    canvas.polygon([[52, 22], [68, 22], [60, 34]], 'fire3').line(52, 22, 60, 33, 'fire4');
    return eyes(canvas, 'fire4');
  });
  // In the air it pulls up its hem, by two rows of feathers.
  const [waist, hem] = [78, 94];
  return isUp
    ? new Canvas(canvas.width, canvas.height - hem + waist)
        .draw(canvas.cut(0, 0, canvas.width, waist), 0, 0)
        .draw(canvas.cut(0, hem, canvas.width, canvas.height - hem), 0, waist)
    : canvas;
};

/** The coat that was one too many. There is something of everybody in it. */
const asYours = (): Canvas =>
  hollow(['ink', 'sky0', 'sky0', 'sky1', 'sky2'], 15, (canvas) => {
    // Rowan's scarf, and an apron like the one in the smithy
    canvas.polygon([[46, 66], [74, 66], [80, 112], [40, 112]], 'bark1').polygon([[48, 68], [60, 68], [57, 110], [43, 110]], 'bark2').line(46, 66, 74, 66, 'bark3');
    canvas.rect(42, 29, 36, 6, 'fire4').rect(42, 34, 36, 1, 'fire3').polygon([[66, 34], [76, 34], [80, 56], [70, 58]], 'fire4').line(76, 35, 80, 55, 'fire3').line(70, 58, 80, 56, 'fire3');
    // Somebody's cloak over one shoulder, and somebody's spoon in the pocket
    canvas.polygon([[30, 34], [44, 32], [40, 78], [26, 72]], 'leaf1').line(31, 35, 28, 71, 'leaf2').line(40, 36, 37, 76, 'leaf0');
    canvas.box(62, 82, 13, 12, 'bark0', 'ink').line(70, 74, 68, 84, 'bark4').line(71, 74, 69, 84, 'bark3').ellipse(71, 71, 3, 4, 'bark4').ellipse(71, 71, 1.4, 2.4, 'bark3');
    // A pair of glasses, folded, and a hammer that hangs a little too low
    canvas.ellipse(84, 48, 3, 3, 'fire4').ellipse(84, 48, 1.6, 1.6, 'sky3').ellipse(91, 50, 3, 3, 'fire4').ellipse(91, 50, 1.6, 1.6, 'sky3');
    canvas.line(104, 72, 112, 100, 'bark3').line(105, 72, 113, 100, 'bark1').box(104, 98, 16, 9, 'stone2', 'ink').rect(105, 99, 14, 2, 'stone4');
    return eyes(canvas, 'fire4');
  });

/** The small coat. It does not reach down to the ground, and there is nothing under it. */
const asItself = (): Canvas => {
  const canvas = new Canvas(120, 118).paint((x, y) => {
    const down = (y - 58) / 42;
    if (down < 0 || down > 1) return null;
    const half = 9 + down * 11;
    const across = (x + 0.5 - 60) / half;
    if (Math.abs(across) > 1) return null;
    if (Math.abs(across) < 0.1) return 'ink';
    return Math.sin(across * 7) * 0.2 - across * 0.4 + (dither(x, y) - 0.5) * 0.2 > 0.1 ? 'sky2' : across > 0.5 ? 'sky0' : 'sky1';
  });
  canvas.draw(sculpt(120, 118, [{ ramp: ['ink', 'sky0', 'sky1', 'sky2'], balls: [...limb([50, 64, 8, 5], [42, 76, 12, 4.4], [50, 84, 16, 4]), ...limb([70, 64, 8, 5], [78, 76, 12, 4.4], [70, 84, 16, 4])], rough: 0.06 }]), 0, 0);
  canvas.rect(55, 70, 2, 2, 'fire4').rect(55, 78, 2, 2, 'fire4').rect(55, 86, 2, 2, 'fire4').rect(53, 57, 14, 3, 'stone4').outline('ink');
  for (const x of [54, 57, 60, 63, 66]) canvas.set(x, 58, 'ink');
  canvas.paint((x, y, colour) => {
    const far = Math.hypot((x - 59.5) / 9, (y - 46) / 10);
    if (far > 1) return colour;
    return far > 0.84 ? (dither(x, y) > 0.4 ? 'plum1' : 'plum0') : 'ink';
  });
  // It has no face. It is crying all the same.
  canvas.rect(55, 45, 3, 2, 'sky3').rect(62, 45, 3, 2, 'sky3').rect(56, 48, 1, 5, 'sky3').rect(63, 48, 1, 7, 'sky3');
  // All the words that it was never given, round about it
  return canvas.paint((x, y, colour) => {
    if (colour !== null) return colour;
    const far = Math.hypot(x - 60, (y - 66) * 1.05);
    const angle = Math.atan2(y - 66, x - 60);
    return Math.abs(far - 50) < 2 && noise(Math.round(angle * 22), Math.round(far) % 5, 3430) > 0.6 ? 'plum0' : null;
  });
};

/** Whoever lives in the First Forge, and what stands in the cellar of the Spire. */
export function buildForgeEnemies(): Record<string, Canvas> {
  return {
    offcut: offcut(),
    'old-bellows': oldBellows(),
    'practice-piece': practicePiece(),
    una: una(),
    nameless: asSoldier(),
    'nameless-scholar': asScholar(),
    'nameless-feathers': asFeathers(false),
    'nameless-feathers-high': asFeathers(true),
    'nameless-small': asItself(),
    'nameless-yours': asYours(),
  };
}
