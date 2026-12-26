import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const BONE: Ramp = ['bark1', 'bark3', 'bark4', 'stone4', 'stone4'];
const CAMEL: Ramp = ['bark1', 'bark2', 'bark3', 'bark4', 'skin2'];

/** Striped cloth over two poles, with the flap tied back so that the evening can come in. */
const tent = (stripe: Colour, dark: Colour, width = 66): Canvas => {
  const height = 56;
  const middle = width / 2;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const roof = 22;
    if (y < 5 || y > height - 3) return null;
    const half = y < roof ? ((y - 4) / (roof - 4)) ** 1.35 * (middle - 5) + 2 : middle - 3 + (y - roof) * 0.04;
    const across = x + 0.5 - middle;
    if (Math.abs(across) > half) return null;
    const fold = Math.floor(((across / half) * (middle - 3) + middle) / 6);
    const isStripe = fold % 2 === 0;
    if (y === roof || y === roof + 1) return dark;
    if (y > roof + 1 && y < roof + 5 + (Math.floor(x / 4) % 2) * 2) return isStripe ? 'stone4' : stripe;
    if (across > half - 6) return isStripe ? dark : 'bark3';
    return isStripe ? stripe : y < roof ? 'stone4' : 'bark4';
  });
  // The way in, dark and cool
  canvas.paint((x, y, current) => {
    const inside = 5 + (y - 28) * 0.24;
    const across = Math.abs(x + 0.5 - middle);
    if (y < 28 || y > height - 3 || across > inside + 2) return current;
    return across > inside ? dark : y > height - 8 ? 'bark1' : 'ink';
  });
  canvas.rect(Math.floor(middle), 0, 1, 6, 'bark1').polygon([[middle + 1, 0], [middle + 9, 2], [middle + 1, 5]], 'fire2');
  return canvas.outline('ink');
};

/** A camel, thinking about something that you did in another life. */
const camel = (isLying: boolean): Canvas => {
  const down = isLying ? 9 : 0;
  const legs: Part[] = isLying
    ? [{ ramp: CAMEL, balls: [...limb([18, 36, 2, 3], [34, 37, 4, 2.6]), ...limb([12, 36, 3, 2.6], [20, 38, 5, 2.4])] }]
    : [{ ramp: CAMEL, balls: [13, 18, 31, 36].flatMap((x, index) => limb([x, 25, index % 2 === 0 ? 3 : -4, 2.6], [x + 0.5, 32, index % 2 === 0 ? 3 : -4, 1.7], [x, 38, index % 2 === 0 ? 3 : -4, 1.8])) }];
  const canvas = sculpt(50, 42, [
    ...legs,
    { ramp: CAMEL, balls: [...limb([15, 20 + down, 0, 7], [34, 20 + down, 0, 7]), { x: 25, y: 11 + down, z: 0, r: 5.4 }], rough: 0.14 },
    { ramp: CAMEL, balls: [...limb([12, 20 + down, 1, 4], [7, 17 + down, 2, 3], [6, 8 + down, 3, 2.6]), ...limb([6, 6 + down, 4, 3], [2.6, 8 + down, 5, 2])], rough: 0.14 },
  ]);
  canvas.rect(18, 9 + down, 14, 12, 'fire1').rect(18, 9 + down, 14, 1, 'fire3').rect(18, 19 + down, 14, 2, 'fire4').rect(21, 12 + down, 3, 3, 'sky2').rect(27, 12 + down, 3, 3, 'sky2');
  canvas.outline('ink').set(5, 6 + down, 'ink').set(6, 6 + down, 'ink').line(1, 10 + down, 3, 10 + down, 'bark1').set(8, 2 + down, 'bark2').set(9, 3 + down, 'bark2');
  return canvas.line(42, 18 + down, 44, 26 + down, 'bark1').set(44, 27 + down, 'bark0');
};

/** Three stones, some sticks, and a pot that has been black for longer than anybody has cooked in it. */
const campfire = (): Canvas => {
  const canvas = new Canvas(20, 22).rect(3, 17, 14, 2, 'bark1').line(4, 19, 16, 15, 'bark2').line(4, 15, 16, 19, 'bark2');
  canvas.ellipse(10, 13, 5, 6, 'fire2').ellipse(10, 14, 3.6, 5, 'fire3').ellipse(10, 15, 2, 3.4, 'fire4').set(8, 5, 'fire3').set(12, 3, 'fire2');
  for (const x of [1, 15]) canvas.rect(x, 17, 4, 3, 'stone1').rect(x, 17, 3, 1, 'stone2');
  return canvas.outline('ink');
};

/** Bales, sacks and a chest, tied up so that they can be on their way in five minutes. */
const bales = (): Canvas => {
  const canvas = new Canvas(34, 30);
  canvas.box(2, 14, 15, 14, 'plum1', 'plum0').rect(3, 15, 13, 2, 'plum2').rect(8, 14, 2, 14, 'bark3').rect(2, 20, 15, 2, 'bark3');
  canvas.box(17, 12, 15, 16, 'leaf2', 'leaf0').rect(18, 13, 13, 2, 'leaf3').rect(23, 12, 2, 16, 'bark4').rect(17, 19, 15, 2, 'bark4');
  canvas.ellipse(16, 9, 9, 6, 'bark3').ellipse(14, 7, 6, 3.4, 'bark4').rect(14, 1, 4, 4, 'bark2').rect(13, 4, 6, 1, 'fire2');
  return canvas.outline('ink');
};

/** A carpet with tea on it. Business is done here, and then talked about for longer than it took. */
const carpet = (): Canvas => {
  const canvas = new Canvas(48, 32).box(1, 1, 46, 30, 'fire1', 'fire0').box(4, 4, 40, 24, 'sky1', 'fire4').box(7, 7, 34, 18, 'fire1', 'bark4');
  for (const x of [14, 24, 34]) canvas.polygon([[x, 10], [x + 6, 16], [x, 22], [x - 6, 16]], 'fire3').polygon([[x, 13], [x + 3, 16], [x, 19], [x - 3, 16]], 'sky0');
  for (let y = 2; y < 30; y += 2) canvas.set(0, y, 'stone4').set(47, y, 'stone4');
  return canvas;
};

/** One stone, taller than a man, with a word on it that is only a third of a word. */
const waystone = (sign: readonly string[]): Canvas => {
  const canvas = new Canvas(22, 40).paint((x, y) => {
    const half = 6 + y * 0.09 + Math.sin(y * 0.5) * 0.6;
    if (y < 3 || y > 37 || Math.abs(x - 10.5) > half - (y < 6 ? (6 - y) * 1.6 : 0)) return null;
    if (x > 14) return 'bark1';
    return noise(x >> 1, y >> 1, 1100) > 0.88 ? 'bark2' : x < 7 ? 'bark4' : 'bark3';
  });
  canvas.letters(sign, { '#': 'fire1', o: 'fire3' }, 6, 10).rect(5, 24, 11, 1, 'bark1').line(6, 28, 8, 26, 'fire1').line(8, 26, 10, 28, 'fire1').line(10, 28, 12, 26, 'fire1').line(12, 26, 14, 28, 'fire1');
  return canvas.outline('ink');
};

/** Sand in the air, from the ground up to where one stops looking. It goes round, and it has a temper. */
const stormWall = (seed: number): Canvas =>
  new Canvas(24, 64).paint((x, y) => {
    const swirl = Math.sin(y * 0.24 + x * 0.3 + seed) + Math.sin(y * 0.11 - x * 0.2 + seed * 2.1) * 0.8 + (noise(x >> 1, y >> 1, 1110 + seed) - 0.5) * 0.8;
    const edge = Math.min(1, y / 14, (x + 3) / 5, (27 - x) / 5);
    if (dither(x, y) > edge) return null;
    if (swirl > 1.1) return 'skin2';
    if (swirl > 0.3) return 'bark4';
    return swirl > -0.7 ? 'bark3' : 'bark2';
  });

/** The ribs of something that was as long as a street. Sand has made itself at home between them. */
const dragonRibs = (isWarm: boolean): Canvas => {
  const canvas = new Canvas(98, 66);
  if (isWarm) canvas.paint((x, y) => (Math.hypot((x - 49) / 1.6, y - 54) < 16 && dither(x, y) > 0.35 + Math.hypot((x - 49) / 1.6, y - 54) / 20 ? 'fire3' : null));
  const spine: Part = { ramp: BONE, balls: limb([4, 14, 0, 3], [26, 7, 0, 4], [52, 5, 0, 4.4], [78, 9, 0, 3.6], [95, 18, 0, 2.2]) };
  const far = [14, 32, 50, 68, 84].map((x, index): Part => ({ ramp: ['bark0', 'bark1', 'bark2', 'bark3'], balls: limb([x + 4, 9 + Math.abs(2 - index) * 1.6, -8, 2], [x + 12, 28, -8, 1.8], [x + 7, 46, -8, 1.4]) }));
  const near = [10, 28, 46, 64, 81].map((x, index): Part => ({ ramp: BONE, balls: limb([x, 9 + Math.abs(2 - index) * 1.8, 6, 2.6], [x - 6, 30, 8, 2.8], [x - 3, 50, 9, 2.4], [x + 2, 61, 9, 1.4]) }));
  canvas.draw(sculpt(98, 66, [...far, spine, ...near]).outline('ink'), 0, 0);
  if (isWarm) canvas.ellipse(49, 58, 4, 3.4, 'fire2').ellipse(48.5, 57.5, 2.6, 2.2, 'fire3').set(48, 57, 'fire4').set(47, 56, 'stone4');
  return canvas;
};

const dragonSkull = (): Canvas => {
  const canvas = sculpt(52, 34, [
    { ramp: BONE, balls: [...limb([34, 14, 0, 10], [22, 17, 2, 8], [9, 21, 3, 5.4])] },
    { ramp: BONE, balls: [...limb([36, 8, 1, 3.4], [49, 2, -1, 1.4]), ...limb([40, 14, 1, 3], [50, 12, 0, 1.2])] },
    { ramp: BONE, balls: limb([32, 26, 1, 3], [12, 29, 3, 2.2]) },
  ]).outline('ink');
  canvas.ellipse(29, 13, 4.4, 3.6, 'ink').ellipse(6, 19, 1.6, 1.2, 'ink');
  for (let x = 8; x < 28; x += 4) canvas.polygon([[x, 25], [x + 3, 25], [x + 1.5, 29]], 'stone4');
  return canvas;
};

/** A splash of sand, caught in the moment, and the moment is two hundred years ago. */
const glassSpike = (tall: number): Canvas => {
  const canvas = new Canvas(22, 40);
  for (const [x, top, half] of [[6, 40 - tall * 0.6, 4], [16, 40 - tall * 0.5, 4], [11, 40 - tall, 5]] as const) {
    canvas.polygon([[x, top], [x + half, 34], [x + half - 1, 38], [x - half + 1, 38], [x - half, 34]], 'sky1').polygon([[x, top], [x - half, 34], [x - half + 1, 38], [x - 1, 38]], 'sky2').line(x, Math.round(top) + 2, x - half + 2, 34, 'stone4').line(x + 1, Math.round(top) + 4, x + half - 1, 34, 'sky0');
  }
  return canvas.outline('ink');
};

const bones = (): Canvas =>
  sculpt(20, 14, [{ ramp: BONE, balls: [...limb([4, 9, 0, 1.4], [15, 6, 0, 1.4]), { x: 3, y: 8, z: 1, r: 2 }, { x: 3, y: 11, z: 1, r: 1.8 }, { x: 16, y: 5, z: 1, r: 2 }, { x: 17, y: 8, z: 1, r: 1.8 }] }]).outline('ink');

const duneGrass = (): Canvas => {
  const canvas = new Canvas(16, 14);
  for (const [x, lean, tall] of [[3, -2, 7], [5, 0, 10], [8, 2, 8], [10, 1, 11], [12, 3, 7]] as const) canvas.line(x, 13, x + lean, 13 - tall, 'leaf1').line(x + 1, 13, x + lean + 1, 14 - tall, 'leaf3');
  return canvas;
};

/** A hole. Forty years of it, straight down, with a ladder, and beside it everything that used to be in it. */
const dryWell = (): Canvas => {
  const canvas = new Canvas(50, 36).ellipse(33, 16, 15, 12, 'bark2').ellipse(32, 14, 13, 10, 'bark3').ellipse(30, 11, 8, 6, 'bark4');
  canvas.ellipse(15, 24, 14, 10, 'bark2').ellipse(15, 25, 12, 8, 'ink').ellipse(15, 22, 11, 4, 'bark0').rect(9, 8, 2, 22, 'bark3').rect(18, 8, 2, 22, 'bark3');
  for (const y of [11, 16, 21, 26]) canvas.rect(9, y, 11, 1, 'bark4');
  return canvas.line(40, 4, 34, 18, 'bark1').rect(32, 17, 5, 5, 'stone2').outline('ink');
};

/** The same hole, with a wall round it, and what he was looking for in it. */
const goodWell = (): Canvas => {
  const canvas = new Canvas(50, 36).ellipse(24, 22, 19, 12, 'stone1').ellipse(24, 20, 19, 12, 'stone3').ellipse(24, 20, 15, 9, 'bark1').ellipse(24, 21, 14, 8, 'sky1').ellipse(22, 20, 9, 4, 'sky2');
  for (let at = 0; at < 12; at += 1) canvas.line(Math.round(24 + Math.cos(at * 0.524) * 15), Math.round(20 + Math.sin(at * 0.524) * 9), Math.round(24 + Math.cos(at * 0.524) * 19), Math.round(20 + Math.sin(at * 0.524) * 12), 'stone1');
  return canvas.set(17, 19, 'stone4').set(18, 19, 'stone4').set(29, 23, 'sky3').set(30, 23, 'sky3').rect(40, 26, 6, 7, 'bark2').rect(40, 26, 6, 1, 'bark4').line(40, 25, 43, 21, 'bark3').line(45, 25, 43, 21, 'bark3').outline('ink');
};

/** Palms that are not there. You can see the dune behind them, if you know that you should. */
const mirage = (palm: Canvas): Canvas => palm.copy().paint((x, y, colour) => (colour === null || (x + y) % 2 === 0 || y % 9 === 0 ? null : colour === 'ink' ? 'sky1' : y > palm.height - 8 ? 'sky3' : colour));

/** Skins of water on a pole. In the desert this is what a bank looks like. */
const waterSkins = (): Canvas => {
  const canvas = new Canvas(34, 30).rect(3, 4, 2, 25, 'bark2').rect(29, 4, 2, 25, 'bark2').rect(1, 4, 32, 2, 'bark3');
  for (const [x, tone] of [[10, 'bark2'], [18, 'bark1'], [25, 'bark2']] as const) canvas.rect(x, 6, 1, 4, 'stone3').ellipse(x, 15, 3.6, 6, tone).ellipse(x - 1, 14, 1.6, 3.4, 'bark3');
  return canvas.outline('ink');
};

/** Everything that stands in the desert, and in the camp of the caravan. */
export function buildCaravanProps(palm: Canvas): Record<string, Canvas> {
  return {
    'tent-red': tent('fire2', 'fire1'),
    'tent-blue': tent('sky2', 'sky1'),
    'tent-green': tent('leaf3', 'leaf1'),
    camel: camel(false),
    'camel-lying': camel(true),
    campfire: campfire(),
    bales: bales(),
    'tea-carpet': carpet(),
    'water-skins': waterSkins(),
    'waystone-one': waystone(['..#####..', '.#.....#.', '#..o......', '#.........', '.######..', '.......#.', '.......#.', '#.....#..', '.#####...']),
    'waystone-two': waystone(['....#....', '....#.o..', '....#....', '....#....', '....#....', '....##...', '.....##..', '......##.', '..#####..']),
    'waystone-three': waystone(['#.......#', '##.....##', '#.#...#.#', '#..#.#..#', '#...#...#', '#.......#', '#...o...#', '#.......#', '.#.....#.']),
    'storm-wall': stormWall(0),
    'storm-wall-two': stormWall(3),
    'dragon-ribs': dragonRibs(false),
    'dragon-ribs-warm': dragonRibs(true),
    'dragon-skull': dragonSkull(),
    'glass-spike': glassSpike(34),
    'glass-spike-small': glassSpike(22),
    'old-bones': bones(),
    'dune-grass': duneGrass(),
    'dry-well': dryWell(),
    'good-well': goodWell(),
    'mirage-palm': mirage(palm),
  };
}
