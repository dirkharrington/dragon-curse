import { Canvas, noise } from './canvas';
import { house } from './house';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt, type Ball, type Part } from './sculpt';

const MOSS_ROOF: Ramp = ['leaf0', 'leaf1', 'leaf1', 'leaf2'];
const BARK: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];
const LEAVES: Ramp = ['ink', 'leaf0', 'leaf1', 'leaf2', 'leaf3'];

/** Clumps of leaves along an arch. */
const canopy = (cx: number, cy: number, rx: number, ry: number, count: number, size: number, seed: number): Ball[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = Math.PI + (index / (count - 1)) * Math.PI;
    const far = 0.5 + noise(index, seed, 470) * 0.5;
    return {
      x: cx + Math.cos(angle) * rx * far,
      y: cy + Math.sin(angle) * ry * far,
      z: 6 + noise(index, seed, 471) * 8,
      r: size * (0.75 + noise(index, seed, 472) * 0.5),
    };
  });

/** The oldest tree of Thornwood. Whole families could stand inside, and once a year they do. */
const greatOak = (): Canvas => {
  const [width, height] = [184, 190] as const;
  const roots: readonly Part[] = ([[20, 186, 60, 160], [46, 188, 72, 160], [138, 188, 112, 160], [164, 186, 124, 160], [6, 180, 52, 156], [178, 180, 132, 156]] as const).map(
    ([x, y, tx, ty], index) => ({ ramp: BARK, balls: limb([x, y, 6 + index, 3], [(x + tx) / 2, (y + ty) / 2 + 3, 6 + index, 6], [tx, ty, 4, 11]), rough: 0.3 }),
  );
  const canvas = sculpt(width, height, [
    { ramp: BARK, balls: limb([92, 176, 0, 36], [92, 140, 0, 32], [92, 100, 0, 30], [92, 74, 0, 24]), rough: 0.26, glow: -0.04 },
    { ramp: BARK, balls: limb([74, 100, 8, 14], [48, 78, 6, 10], [26, 66, 4, 6]), rough: 0.26 },
    { ramp: BARK, balls: limb([110, 100, 8, 14], [136, 76, 6, 10], [160, 68, 4, 6]), rough: 0.26 },
    ...roots,
    { ramp: LEAVES, balls: canopy(92, 82, 88, 74, 34, 17, 1), rough: 0.36, glow: -0.06 },
    { ramp: LEAVES, balls: [...canopy(48, 72, 44, 44, 13, 13, 2), ...canopy(136, 70, 46, 46, 13, 13, 3), ...canopy(92, 52, 50, 40, 13, 14, 4)], rough: 0.36 },
  ]).outline('ink');
  // Ridges in the bark
  canvas.paint((x, y, current) => {
    if (current === null || !current.startsWith('bark') || y < 90) return current;
    return Math.sin(x * 0.75 + Math.sin(y * 0.11) * 2.4) > 0.9 && noise(x >> 1, y >> 3, 473) > 0.3 ? 'bark0' : current;
  });
  // The way in, with names around it that are too worn to read
  canvas.ellipse(92, 158, 15, 21, 'bark0').rect(77, 158, 31, 30, 'bark0').ellipse(92, 160, 11, 17, 'ink').rect(81, 160, 23, 28, 'ink');
  for (const [x, y, long] of [[62, 128, 8], [64, 133, 5], [114, 126, 7], [113, 131, 9], [116, 136, 4], [84, 122, 6], [92, 118, 8]] as const) canvas.rect(x, y, long, 1, 'bark3');
  // Something down there gives off a red light.
  for (let index = 0; index < 26; index += 1) canvas.set(84 + Math.floor(noise(index, 0, 474) * 17), 172 + Math.floor(noise(index, 1, 474) * 15), index % 3 === 0 ? 'fire1' : 'fire0');
  return canvas;
};

const stump = (isWarm: boolean): Canvas => {
  const canvas = sculpt(20, 20, [
    { ramp: BARK, balls: [...limb([10, 14, 0, 6.6], [10, 9, 0, 6]), ...limb([4, 17, 3, 2.4], [8, 13, 3, 3]), ...limb([16, 17, 3, 2.4], [12, 13, 3, 3])], rough: 0.3 },
  ]).outline('ink');
  canvas.ellipse(10, 6, 6, 2.8, 'bark3').ellipse(10, 6, 4, 1.8, 'bark2').ellipse(10, 6, 2.4, 1, 'bark3').set(10, 6, 'bark1');
  if (!isWarm) return canvas;
  for (const [x, y] of [[3, 16], [7, 18], [13, 18], [17, 15]] as const) canvas.rect(x - 1, y - 2, 3, 1, 'fire2').set(x, y - 3, 'fire3').set(x, y - 1, 'stone4').set(x, y, 'stone3');
  return canvas.set(10, 12, 'fire3').set(10, 13, 'fire2').set(9, 13, 'fire1').set(11, 12, 'fire2');
};

const log = (): Canvas => {
  const canvas = sculpt(34, 18, [{ ramp: BARK, balls: limb([7, 11, 0, 5.6], [27, 11, 0, 5.6]), rough: 0.3 }]).outline('ink');
  canvas.ellipse(28, 11, 3.4, 5, 'bark3').ellipse(28, 11, 2, 3, 'bark2').set(28, 11, 'bark0');
  for (const [x, y] of [[8, 5], [9, 5], [10, 6], [14, 5], [15, 5], [16, 5], [20, 6]] as const) canvas.set(x, y, 'leaf2').set(x, y - 1, 'leaf3');
  return canvas;
};

/** Leaves that unroll from the middle. */
const fern = (): Canvas => {
  const canvas = new Canvas(16, 14);
  for (const [tx, ty, tone] of [[1, 8, 'leaf2'], [3, 3, 'leaf3'], [8, 1, 'leaf4'], [13, 3, 'leaf3'], [14, 8, 'leaf2']] as const) {
    canvas.line(8, 13, tx, ty, 'leaf0');
    for (let step = 2; step < 6; step += 1) {
      const [x, y] = [Math.round(8 + ((tx - 8) * step) / 5), Math.round(13 + ((ty - 13) * step) / 5)];
      canvas.set(x, y, tone).set(x - 1, y + 1, tone).set(x + 1, y + 1, tone);
    }
  }
  return canvas;
};

/** Mushrooms that light the way for somebody. Nobody has asked whom. */
const glowcap = (): Canvas => {
  const cap = (x: number, y: number, r: number): Part => ({ ramp: ['sky0', 'sky1', 'sky2', 'sky3', 'stone4'], balls: limb([x - r * 0.5, y, 4, r * 0.7], [x, y - r * 0.4, 5, r], [x + r * 0.5, y, 4, r * 0.7]), glow: 0.14 });
  const stem = (x: number, y: number, tall: number): Part => ({ ramp: ['stone1', 'stone2', 'stone3', 'stone4'], balls: limb([x, y, 0, 1.8], [x, y - tall, 0, 1.4]) });
  return sculpt(20, 26, [stem(9, 23, 14), stem(15, 23, 7), stem(4, 23, 5), cap(9, 8, 5.4), cap(15, 15, 3.4), cap(4, 17, 2.8)]).outline('ink');
};

const wayStone = (hasMoss: boolean): Canvas => {
  const canvas = sculpt(20, 28, [{ ramp: RAMPS.stone, balls: limb([10, 22, 0, 7], [10, 12, 0, 6.2], [10, 8, 0, 5]), rough: 0.14, glow: -0.12 }]).outline('ink');
  if (!hasMoss) return canvas;
  return canvas.paint((x, y, current) => {
    if (current === null || current === 'ink') return current;
    const hang = 9 + Math.sin(x * 1.1) * 3 + noise(x, 0, 475) * 5;
    if (y > hang) return current;
    return y > hang - 1.4 ? 'leaf1' : noise(x, y, 476) > 0.6 ? 'leaf4' : noise(x, y, 477) > 0.3 ? 'leaf3' : 'leaf2';
  });
};

/** Tall flowers that all look the same way. */
const sunflowers = (places: readonly (readonly [number, number, number])[]): Canvas => {
  const canvas = new Canvas(20, 32);
  for (const [x, y, foot] of places) {
    canvas.line(x + 2, y + 2, x + 3, foot, 'leaf1').line(x + 3, y + 2, x + 4, foot, 'leaf2');
    canvas.rect(x + 4, y + 12, 3, 2, 'leaf3').rect(x, y + 10, 3, 2, 'leaf2');
    // Seen from the side: petals around the edge, the dark middle towards the sun
    canvas.ellipse(x, y, 3.4, 5.4, 'fire3').ellipse(x - 0.6, y, 2.6, 4.4, 'fire4').ellipse(x - 1.6, y, 1.6, 2.8, 'bark1').set(x - 2, y - 1, 'bark0').set(x - 2, y + 1, 'bark2');
  }
  return canvas.outline('ink');
};

const woodLily = (): Canvas => {
  const canvas = new Canvas(16, 18);
  for (const [x, y] of [[4, 7], [11, 5], [8, 10]] as const) {
    canvas.line(x, y + 2, 8, 17, 'leaf2').rect(x - 1, y - 1, 3, 3, 'plum2').set(x - 2, y - 2, 'plum2').set(x + 2, y - 2, 'plum2').set(x, y - 3, 'plum2').set(x, y, 'fire4').set(x - 1, y + 1, 'plum1').set(x + 1, y + 1, 'plum1');
  }
  return canvas.rect(5, 14, 2, 3, 'leaf3').rect(10, 13, 2, 4, 'leaf2');
};

/** One of the lamps that are lit when a child of the village gets its name. */
const nameLamp = (isLit: boolean): Canvas => {
  const canvas = new Canvas(18, 34);
  canvas.draw(sculpt(18, 34, [{ ramp: BARK, balls: limb([9, 32, 0, 3.6], [8, 24, 0, 2.2], [10, 16, 0, 2], [6, 6, 0, 1.6], [11, 3, 0, 1.4]), rough: 0.3 }]).outline('ink'), 0, 0);
  const [glass, glow, core]: readonly [Colour, Colour, Colour] = isLit ? ['fire3', 'fire4', 'stone4'] : ['stone0', 'dusk', 'stone1'];
  canvas.rect(11, 4, 1, 4, 'stone1').box(7, 8, 9, 11, glass, 'ink').rect(8, 9, 7, 9, glow).rect(10, 12, 3, 5, core).rect(6, 7, 11, 1, 'bark3').rect(7, 19, 9, 1, 'bark3');
  if (isLit) canvas.set(11, 11, 'fire2').set(4, 12, 'fire4').set(2, 9, 'fire3').set(17, 5, 'fire4');
  return canvas;
};

/** Thorns as long as fingers, grown into each other. */
const thorns = (): Canvas => {
  const canvas = new Canvas(20, 24);
  const vine = (points: readonly (readonly [number, number])[], ramp: readonly [Colour, Colour]): void => {
    points.slice(1).forEach(([x, y], index) => {
      const [fx, fy] = points[index] as readonly [number, number];
      canvas.line(fx, fy, x, y, ramp[1]).line(fx, fy + 1, x, y + 1, ramp[0]).line(fx + 1, fy, x + 1, y, ramp[1]);
      const [mx, my] = [Math.round((fx + x) / 2), Math.round((fy + y) / 2)];
      canvas.set(mx, my - 1, 'bark4').set(mx + 1, my - 2, 'stone4').set(mx - 1, my + 2, 'bark3');
    });
  };
  vine([[2, 22], [6, 14], [14, 11], [17, 4]], ['ink', 'bark0']);
  vine([[17, 22], [13, 15], [5, 11], [3, 3]], ['ink', 'plum0']);
  vine([[1, 16], [8, 19], [12, 13], [18, 15]], ['bark0', 'bark1']);
  vine([[9, 22], [10, 14], [8, 7], [12, 2]], ['bark0', 'leaf1']);
  vine([[2, 9], [9, 5], [17, 9]], ['bark0', 'leaf0']);
  for (const [x, y] of [[5, 6], [14, 18], [15, 7], [4, 17]] as const) canvas.rect(x, y, 2, 2, 'fire1').set(x, y, 'fire2');
  return canvas.outline('ink');
};

/** The oldest thing in the forest, dreaming badly or, later on, well. */
const brambleAsleep = (isAtPeace: boolean): Canvas => {
  const [width, height] = [92, 70] as const;
  const arms: readonly Part[] = ([[8, 60, 2, 34, 18, 16], [84, 60, 90, 34, 74, 16], [22, 64, 14, 44, 30, 26], [70, 64, 78, 44, 62, 26]] as const).map(
    ([x, y, mx, my, tx, ty]) => ({ ramp: BARK, balls: limb([x, y, 2, 6], [mx, my, 4, 4], [tx, ty, 6, 2]), rough: 0.34 }),
  );
  const canvas = sculpt(width, height, [
    { ramp: BARK, balls: limb([26, 58, 0, 12], [46, 50, 0, 20], [66, 58, 0, 12]), rough: 0.3 },
    ...arms,
    { ramp: ['bark0', 'bark1', 'bark2', 'bark3', 'bark4'], balls: limb([46, 34, 12, 13], [46, 44, 13, 11]), rough: 0.2 },
    { ramp: LEAVES, balls: Array.from({ length: 13 }, (_, i) => ({ x: 28 + i * 3, y: 25 - Math.sin((i / 12) * Math.PI) * 9, z: 18, r: 5 })), rough: 0.5 },
  ]).outline('ink');
  // Closed eyes, a mouth that mumbles, and a letter that burns through the bark
  canvas.line(37, 38, 42, 40, 'ink').line(42, 40, 44, 38, 'ink').line(48, 38, 50, 40, 'ink').line(50, 40, 55, 38, 'ink').line(41, 48, 51, 48, 'ink').line(45, 42, 46, 45, 'bark1');
  if (isAtPeace) canvas.line(43, 49, 49, 49, 'ink').ellipse(46, 60, 4, 5, 'bark3').ellipse(46, 60, 2, 3, 'bark4');
  else canvas.box(41, 54, 11, 12, 'fire2', 'fire1').rect(44, 56, 2, 8, 'fire4').rect(49, 56, 2, 7, 'fire4').rect(46, 62, 3, 2, 'stone4');
  for (const [x, y] of [[30, 20], [40, 15], [52, 15], [62, 20]] as const) canvas.rect(x, y, 3, 3, 'stone4').set(x + 1, y + 1, 'fire4');
  return canvas;
};

/** Everything that Thornwood has lost in a hundred years, on one heap. */
const lostHeap = (): Canvas => {
  const canvas = new Canvas(54, 50);
  canvas.draw(
    sculpt(54, 50, [
      { ramp: ['bark0', 'plum0', 'plum1', 'plum2'], balls: limb([12, 42, 0, 8], [27, 38, 0, 12], [42, 42, 0, 8]), rough: 0.6 },
      { ramp: ['sky0', 'sky1', 'sky2'], balls: limb([20, 34, 8, 6], [30, 28, 8, 7]), rough: 0.5 },
      { ramp: ['fire0', 'fire1', 'fire2'], balls: limb([34, 38, 10, 5], [44, 36, 9, 4]), rough: 0.5 },
      { ramp: RAMPS.straw, balls: limb([10, 38, 9, 4], [18, 41, 10, 5]), rough: 0.5 },
    ]).outline('ink'),
    0,
    0,
  );
  // An umbrella, a boot, a clock, a birdcage and a spoon
  canvas.line(33, 26, 44, 6, 'bark1').line(34, 26, 45, 6, 'bark3').polygon([[36, 10], [46, 1], [52, 15], [45, 12]], 'leaf2').line(46, 1, 52, 15, 'leaf0');
  canvas.box(5, 26, 6, 11, 'bark2', 'ink').box(5, 34, 10, 5, 'bark2', 'ink').rect(6, 27, 4, 1, 'bark4');
  canvas.ellipse(23, 21, 6, 6, 'ink').ellipse(23, 21, 4.6, 4.6, 'stone4').line(23, 21, 23, 18, 'ink').line(23, 21, 25, 22, 'ink');
  canvas.box(38, 26, 10, 11, 'dusk', 'fire4').rect(41, 26, 1, 11, 'fire4').rect(45, 26, 1, 11, 'fire4').rect(41, 24, 4, 2, 'fire3');
  return canvas.line(14, 45, 24, 44, 'stone3').ellipse(12, 45, 2.4, 1.8, 'stone4');
};

/** The board of an inn, with a bed on it and a word above the bed. */
const innBoard = (): Canvas => {
  const canvas = new Canvas(20, 20).box(1, 2, 18, 15, 'bark3', 'ink').rect(2, 3, 16, 1, 'bark4');
  canvas.rect(5, 5, 1, 4, 'bark0').rect(4, 5, 3, 1, 'bark0').rect(4, 8, 3, 1, 'bark0');
  canvas.rect(8, 5, 1, 4, 'bark0').set(9, 6, 'bark0').set(10, 7, 'bark0').rect(11, 5, 1, 4, 'bark0').rect(13, 5, 1, 4, 'bark0').set(14, 6, 'bark0').set(15, 7, 'bark0').rect(16, 5, 1, 4, 'bark0');
  return canvas.rect(4, 11, 1, 4, 'bark0').rect(15, 12, 1, 3, 'bark0').rect(4, 13, 12, 1, 'sky1').rect(5, 11, 4, 2, 'stone4');
};

/** A post with notes on it. The largest one says what it is. */
const notePost = (): Canvas =>
  new Canvas(20, 26)
    .box(8, 10, 4, 16, 'bark2', 'ink')
    .box(1, 1, 18, 15, 'bark2', 'ink')
    .rect(3, 3, 7, 6, 'stone4')
    .rect(4, 5, 5, 1, 'stone1')
    .rect(4, 7, 3, 1, 'stone1')
    .rect(11, 4, 6, 7, 'stone3')
    .rect(12, 6, 4, 1, 'stone0')
    .rect(12, 8, 3, 1, 'stone0')
    .rect(4, 10, 6, 4, 'bark4')
    .rect(5, 12, 4, 1, 'bark1')
    .set(6, 3, 'fire2')
    .set(14, 4, 'sky2')
    .set(7, 10, 'fire2');

const blankSign = (): Canvas =>
  new Canvas(16, 20)
    .box(6, 9, 4, 11, 'bark2', 'ink')
    .box(0, 1, 16, 10, 'bark3', 'ink')
    .rect(1, 2, 14, 1, 'bark4')
    .rect(1, 9, 14, 1, 'bark2');

/** A piece of wall that sounds different when somebody knocks on it. */
const hollowBark = (): Canvas =>
  new Canvas(16, 16).paint((x, y) => {
    if (y < 1 || y > 14) return 'ink';
    const plate = Math.hypot((x - 7.5) * 1.1, (y - 7.5) * 0.9);
    if (plate > 7 && plate < 8) return 'ink';
    const strand = Math.sin(((x + 0.5) / 16) * Math.PI * 6 + Math.sin((y / 16) * Math.PI * 1.5) * 1.4);
    if (plate < 7) return Math.floor(plate) % 3 === 0 ? 'bark1' : strand > 0.4 ? 'bark3' : 'bark2';
    return strand > 0.1 ? 'bark2' : 'bark1';
  });

/** Names in the wood, one below the other. */
const carvedNames = (isReadable: boolean): Canvas => {
  const canvas = new Canvas(16, 16);
  for (let row = 0; row < 4; row += 1) {
    const from = 2 + Math.floor(noise(row, 0, 480) * 3);
    for (let x = from; x < 13; x += 1) {
      if (noise(x, row, 481) > (isReadable ? 0.25 : 0.72)) canvas.set(x, 3 + row * 3, isReadable ? 'fire4' : 'ink');
    }
  }
  return canvas;
};

const herbs = (): Canvas => {
  const canvas = new Canvas(16, 16).rect(1, 2, 14, 1, 'bark2');
  for (const [x, tone] of [[3, 'leaf2'], [7, 'plum1'], [12, 'leaf3']] as const) {
    canvas.rect(x, 3, 1, 3, 'bark4').ellipse(x, 8.5, 2, 3.4, tone).set(x - 1, 7, 'leaf4').set(x, 11, tone);
  }
  return canvas;
};

/** Everything that stands in Thornwood, by the name of its prop. */
export function buildWoodProps(): Record<string, Canvas> {
  const inn = { width: 112, height: 96, wall: 38, walls: 'plaster', roof: MOSS_ROOF, door: 56, windows: [16, 34, 96], chimney: 22 } as const;
  const smithy = { width: 112, height: 92, wall: 36, walls: 'stone', roof: MOSS_ROOF, door: 40, windows: [16, 82, 100], chimney: 84 } as const;
  return {
    'wood-inn': house({ ...inn, sign: 'blank' }),
    'wood-inn-named': house({ ...inn, sign: 'bed' }),
    'wood-smithy': house({ ...smithy, sign: 'blank' }),
    'wood-smithy-named': house({ ...smithy, sign: 'anvil' }),
    'wood-hut': house({ width: 80, height: 74, wall: 34, walls: 'plaster', roof: MOSS_ROOF, door: 40, windows: [16, 64], chimney: 62 }),
    'great-oak': greatOak(),
    stump: stump(false),
    'stump-warm': stump(true),
    log: log(),
    fern: fern(),
    glowcap: glowcap(),
    'mossy-stone': wayStone(true),
    'bare-stone': wayStone(false),
    sunflowers: sunflowers([[13, 9, 30], [6, 6, 31], [9, 15, 31]]),
    'sunflower-odd': sunflowers([[8, 7, 31]]).mirrored(),
    'wood-lily': woodLily(),
    'name-lamp': nameLamp(false),
    'name-lamp-lit': nameLamp(true),
    thorns: thorns(),
    'bramble-asleep': brambleAsleep(false),
    'bramble-at-rest': brambleAsleep(true),
    'lost-heap': lostHeap(),
    'inn-board': innBoard(),
    'note-post': notePost(),
    'signpost-blank': blankSign(),
    'hollow-bark': hollowBark(),
    'names-worn': carvedNames(false),
    'names-bright': carvedNames(true),
    herbs: herbs(),
  };
}
