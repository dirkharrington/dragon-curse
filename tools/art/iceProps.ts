import { Canvas, dither, noise } from './canvas';
import { house, type House } from './house';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const SNOW: Ramp = ['sky2', 'sky3', 'stone3', 'stone4', 'stone4'];
const ICE: Ramp = ['sky0', 'sky1', 'sky2', 'sky3', 'stone4'];
const ROCK: Ramp = ['dusk', 'stone0', 'stone1', 'stone2'];
const PINE: Ramp = ['ink', 'leaf0', 'leaf1', 'leaf2'];
const SEAL: Ramp = ['dusk', 'stone0', 'stone1', 'stone2', 'stone3'];
const STRAW: Ramp = ['bark1', 'bark2', 'bark3', 'bark4', 'fire4'];
/** A roof that has not been seen since October. */
const SNOWED_IN: Ramp = ['sky3', 'stone3', 'stone4', 'stone4'];

/** A pine that carries more than it had bargained for. */
const snowPine = (): Canvas => {
  const tier = (y: number, r: number): readonly Part[] => {
    const balls = (lift: number, thick: number): Part['balls'] =>
      Array.from({ length: 9 }, (_, index) => {
        const across = (index / 8) * 2 - 1;
        return { x: 12 + across * r, y: y + Math.abs(across) * 2 - lift, z: 5 - Math.abs(across) * 5 + lift * 0.6, r: thick - Math.abs(across) };
      });
    return [
      { ramp: PINE, balls: balls(0, 3.4), rough: 0.3 },
      { ramp: SNOW, balls: balls(2.2, 2.5), rough: 0.12, glow: 0.1 },
    ];
  };
  return sculpt(24, 40, [
    { ramp: ['bark0', 'bark1', 'bark2'], balls: limb([12, 38, 0, 2.4], [12, 30, 0, 2]) },
    ...tier(31, 9),
    ...tier(24, 7.2),
    ...tier(17, 5.4),
    ...tier(10, 3.2),
  ]).outline('ink');
};

const snowRock = (): Canvas =>
  sculpt(20, 17, [
    { ramp: ROCK, balls: [{ x: 10, y: 11, z: 0, r: 6.4 }, { x: 5, y: 12, z: 1, r: 4 }, { x: 15, y: 12.5, z: 1, r: 3.6 }], rough: 0.3 },
    { ramp: SNOW, balls: limb([5, 8.5, 5, 2.6], [10, 5.6, 5, 3.4], [15, 9, 5, 2.3]), glow: 0.12 },
  ]).outline('ink');

/** Icicles along the edge of a roof, as long as the house has been quiet. */
const withIcicles = (plan: House): Canvas => {
  const canvas = house(plan);
  const edge = plan.height - plan.wall + 3;
  for (let x = 6; x < plan.width - 6; x += 1) {
    const long = Math.floor(noise(x >> 1, plan.width, 1600) * 6) - 1;
    if (x % 2 === 0 && Math.abs(x - plan.door) > 8) canvas.rect(x, edge, 1, long, 'sky3').set(x, edge, 'stone4');
  }
  // Snow on the chimney
  return canvas.rect(plan.chimney - 6, 0, 13, 2, 'stone4').rect(plan.chimney - 3, 2, 7, 1, 'ink');
};

/** The gate of Frostgate. Everybody asks why it is made of ice. */
const iceGate = (isOpen: boolean): Canvas => {
  const [width, height] = [112, 84] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const middle = Math.abs(x + 0.5 - 56);
    const tower = middle > 30;
    const top = tower ? 6 + ((x >> 3) % 2) * 5 : 24;
    if (middle > 54 || y < top) return null;
    // The way through
    const arch = Math.hypot(middle, Math.max(0, 52 - y) * 1.1);
    if (arch < 17 && y > 30) {
      if (arch > 14.6) return 'stone4';
      if (isOpen) return y > 78 ? 'stone3' : arch > 12 ? 'sky0' : 'ink';
      const bar = Math.floor(middle) % 5 === 0 || y % 11 === 0;
      return bar ? 'sky3' : 'sky0';
    }
    const block = (x + ((y >> 3) % 2) * 9 + 200) % 18;
    if (y < top + 2) return 'stone4';
    if (y % 8 === 0 || block === 0) return 'sky1';
    if (block === 1 || y % 8 === 1) return 'stone4';
    const deep = noise((x + ((y >> 3) % 2) * 9) >> 4, y >> 3, 1610);
    const light = 0.72 - (y / height) * 0.3 + (deep - 0.5) * 0.5 + (dither(x, y) - 0.5) * 0.2;
    return ICE[Math.max(1, Math.min(4, Math.round(light * 4)))] as Colour;
  });
  // Two lanterns, so that people find home in the dark
  for (const x of [28, 80]) canvas.box(x, 44, 5, 8, 'fire4', 'bark0').rect(x + 1, 42, 3, 2, 'bark0').rect(x + 1, 46, 2, 3, 'fire2');
  return canvas.outline('sky0');
};

const sled = (): Canvas => {
  const canvas = new Canvas(34, 18).rect(4, 6, 25, 3, 'bark3').rect(4, 6, 25, 1, 'bark4').rect(4, 9, 25, 1, 'bark1');
  for (const x of [7, 16, 25]) canvas.rect(x, 9, 2, 5, 'bark1');
  canvas.rect(2, 14, 28, 2, 'bark2').line(2, 14, 0, 10, 'bark2').line(30, 15, 33, 10, 'bark2');
  return canvas.rect(8, 2, 12, 4, 'fire1').rect(8, 2, 12, 1, 'fire2').rect(13, 2, 2, 4, 'bark4').outline('ink');
};

/** Fish, hung up to dry, and as stiff as boards. They have all been given the same look. */
const fishRack = (): Canvas => {
  const canvas = new Canvas(34, 30).rect(3, 4, 2, 24, 'bark1').rect(29, 4, 2, 24, 'bark1').rect(1, 4, 32, 2, 'bark3').rect(1, 13, 32, 2, 'bark2');
  for (const [index, x] of [7, 12, 17, 22, 26].entries()) {
    for (const y of [6, 15]) canvas.ellipse(x, y + 4, 1.8, 3.6, (index + y) % 2 === 0 ? 'stone2' : 'sky2').rect(x - 1, y, 2, 1, 'stone3').set(x - 1, y + 6, 'ink');
  }
  return canvas.rect(1, 3, 32, 1, 'stone4').outline('ink');
};

/** Somebody has given him a hat, and somebody else has given him an opinion. */
const snowman = (): Canvas =>
  sculpt(20, 28, [
    { ramp: SNOW, balls: [{ x: 10, y: 20, z: 0, r: 7 }, { x: 10, y: 11, z: 2, r: 4.8 }], glow: 0.12 },
  ])
    .outline('stone1')
    .rect(6, 2, 8, 5, 'ink')
    .rect(4, 6, 12, 2, 'ink')
    .rect(6, 5, 8, 1, 'fire1')
    .set(8, 10, 'ink')
    .set(12, 10, 'ink')
    .rect(10, 12, 4, 1, 'fire3')
    .set(10, 18, 'ink')
    .set(10, 21, 'ink')
    .line(1, 14, 4, 17, 'bark1')
    .line(16, 17, 19, 13, 'bark1');

/** A light with ice for glass. The flame does not seem to mind, and neither does the ice. */
const iceLantern = (): Canvas =>
  new Canvas(12, 26)
    .rect(5, 13, 2, 12, 'bark1')
    .rect(3, 24, 6, 2, 'stone4')
    .box(2, 3, 8, 10, 'sky3', 'sky2')
    .rect(4, 6, 4, 6, 'fire3')
    .rect(5, 5, 2, 6, 'fire4')
    .rect(3, 4, 1, 4, 'stone4')
    .rect(1, 2, 10, 2, 'stone4')
    .outline('sky0');

/** A piece of the ice that has set out on its own. */
const floe = (seed: number): Canvas =>
  new Canvas(18, 14)
    .paint((x, y) => {
      const edge = 1 + Math.sin(Math.atan2(y - 7, x - 9) * (3 + seed) + seed) * 0.16;
      const far = Math.hypot((x - 8.5) / 8, (y - 6) / 5) / edge;
      if (far < 0.95) return noise(x >> 1, y, 1620 + seed) > 0.86 ? 'sky3' : 'stone4';
      const below = Math.hypot((x - 8.5) / 8, (y - 8.4) / 5) / edge;
      return below < 1 ? 'sky2' : null;
    })
    .outline('sky1');

/** What one can see of it. The rest is below, and has not decided yet. */
const berg = (): Canvas => {
  const canvas = new Canvas(38, 44);
  canvas.polygon([[3, 38], [9, 17], [15, 21], [21, 3], [28, 14], [31, 26], [36, 38], [28, 42], [10, 42]], 'sky3');
  canvas.polygon([[3, 38], [9, 17], [13, 26], [11, 41]], 'stone4').polygon([[15, 21], [21, 3], [22, 20], [17, 40], [13, 40]], 'stone4');
  canvas.polygon([[28, 14], [31, 26], [36, 38], [28, 42], [26, 28]], 'sky2').line(21, 3, 24, 22, 'sky2').line(24, 22, 20, 40, 'sky2');
  return canvas.rect(3, 39, 33, 2, 'sky2').outline('sky1');
};

/** A seal on a floe. It has been looking at you for longer than you have been looking at it. */
const seal = (): Canvas => {
  const canvas = new Canvas(30, 24).draw(floe(1).cut(0, 0, 18, 14), 0, 9).draw(floe(2).cut(0, 0, 18, 14), 11, 9);
  const body = sculpt(30, 20, [
    { ramp: SEAL, balls: limb([23, 14, 0, 2.2], [17, 12.5, 2, 4.4], [10, 9.6, 4, 4]), rough: 0.1 },
    { ramp: SEAL, balls: [{ x: 7.6, y: 6, z: 7, r: 3.8 }], rough: 0.1 },
    { ramp: SEAL, balls: limb([24, 14, 0, 1.6], [28, 11, 0, 1.4]) },
  ]).outline('ink');
  return canvas.draw(body, 0, 0).set(5, 5, 'ink').set(8, 5, 'ink').set(6, 7, 'ink').line(2, 8, 4, 8, 'stone4').line(9, 8, 11, 8, 'stone4');
};

type Sleeper = { readonly hair: Colour; readonly clothes: readonly [Colour, Colour]; readonly isSmall?: true };

/** Somebody in the ice, upright, with the hands folded. They look as if they were listening. */
const sleeper = ({ hair, clothes, isSmall }: Sleeper): Canvas => {
  const canvas = new Canvas(16, 26).paint((x, y) => {
    const middle = Math.abs(x - 7.5);
    if (middle > 7 || (y < 3 && middle > 5)) return null;
    if (middle > 6 || y < 1) return 'stone4';
    if (middle > 5 || y > 24) return 'sky3';
    return noise(x >> 1, y >> 2, 1630) > 0.7 ? 'sky2' : 'sky1';
  });
  const top = isSmall === true ? 9 : 4;
  const [dark, light] = clothes;
  canvas.rect(5, top, 6, 6, hair).rect(6, top + 2, 4, 4, 'stone3').rect(6, top + 4, 1, 1, 'sky0').rect(9, top + 4, 1, 1, 'sky0');
  canvas.rect(5, top + 6, 6, 23 - top - 6, dark).rect(6, top + 6, 3, 23 - top - 6, light).rect(6, top + 9, 4, 2, 'stone3');
  // The ice in front of it all, with the light on it
  canvas.line(3, 16, 11, 2, 'sky3').line(4, 16, 12, 2, 'sky3').line(9, 23, 12, 17, 'sky3');
  return canvas.outline('sky0');
};

/** A block of ice that came down and stayed. Nobody slides past it. */
const iceRock = (): Canvas => {
  const canvas = new Canvas(18, 21).polygon([[2, 18], [3, 8], [9, 2], [15, 7], [16, 18], [9, 20]], 'sky2');
  canvas.polygon([[3, 8], [9, 2], [10, 9], [8, 19], [2, 18]], 'sky3').polygon([[9, 2], [15, 7], [10, 9]], 'stone4');
  return canvas.line(5, 9, 5, 15, 'stone4').line(13, 10, 13, 16, 'sky1').outline('sky0');
};

/** The same height, but it has grown here, one drop after the other, and it is thinner in the middle. */
const icePillar = (): Canvas => {
  const canvas = new Canvas(16, 34).paint((x, y) => {
    const half = 3.2 + ((y - 16) / 16) ** 2 * 3.6;
    const across = (x + 0.5 - 8) / half;
    if (Math.abs(across) > 1) return null;
    const light = 0.6 - across * 0.36 + (noise(x, y >> 2, 1640) - 0.5) * 0.4;
    return ICE[Math.max(1, Math.min(4, Math.round(light * 4)))] as Colour;
  });
  return canvas.outline('sky0');
};

/** A door that nobody has to lock. */
const iceDoor = (): Canvas => {
  const canvas = new Canvas(16, 28).paint((x, y) => {
    const crack = (x * 2 + y) % 19 === 0 || (x * 3 - y + 60) % 31 === 0;
    if (crack) return 'stone4';
    return y < 2 ? 'stone4' : ICE[Math.round(1.4 + noise(x >> 1, y >> 2, 1650) * 1.8)] as Colour;
  });
  return canvas.box(5, 11, 6, 7, 'sky0', 'sky3').rect(7, 13, 2, 3, 'ink');
};

const meltWater = (): Canvas =>
  new Canvas(16, 16).ellipse(8, 9, 6.6, 4.4, 'sky2').ellipse(8, 9, 5.4, 3.4, 'sky1').rect(5, 7, 4, 1, 'sky3').rect(9, 11, 2, 1, 'sky3');

/** A bowl of iron on three legs, as high as a hand can reach with a lamp in it. */
const brazier = (isLit: boolean): Canvas => {
  const canvas = new Canvas(18, 30);
  canvas.line(5, 20, 3, 28, 'stone0').line(12, 20, 14, 28, 'stone0').rect(8, 20, 2, 8, 'stone0');
  canvas.polygon([[2, 14], [16, 14], [13, 21], [5, 21]], 'stone0').rect(2, 13, 14, 2, 'stone1').rect(3, 13, 12, 1, 'stone2');
  if (isLit) {
    canvas.ellipse(9, 9, 5, 5.4, 'fire2').ellipse(9, 10, 3.8, 4.4, 'fire3').ellipse(9, 11, 2.2, 3, 'fire4').set(7, 2, 'fire3').set(11, 1, 'fire2').rect(4, 13, 10, 1, 'fire3');
  } else {
    canvas.rect(4, 12, 10, 1, 'stone4').rect(6, 11, 6, 1, 'sky3');
  }
  return canvas.outline('ink');
};

/** Three baskets under a roof of straw. They hum, if one is polite and keeps still. */
const skeps = (): Canvas => {
  const basket = (x: number): Part => ({ ramp: STRAW, balls: [0, 1, 2, 3].map((row) => ({ x, y: 21 - row * 3, z: row * 0.4, r: 4.6 - row * 0.7 })), rough: 0.25 });
  const canvas = new Canvas(36, 30).draw(sculpt(36, 30, [basket(8), basket(18), basket(28)]).outline('ink'), 0, 0);
  for (const x of [8, 18, 28]) canvas.rect(x - 1, 21, 3, 2, 'ink');
  canvas.rect(1, 25, 34, 2, 'bark2').rect(3, 27, 2, 3, 'bark1').rect(31, 27, 2, 3, 'bark1');
  canvas.polygon([[0, 9], [6, 3], [30, 3], [36, 9]], 'stone4').rect(0, 9, 36, 1, 'sky3').rect(1, 10, 1, 15, 'bark1').rect(34, 10, 1, 15, 'bark1');
  return canvas.set(14, 13, 'fire4').set(15, 13, 'ink').set(23, 17, 'fire4').set(24, 17, 'ink');
};

/** Stones, one on top of the other. Whoever goes past puts one on, so that the next one finds the way. */
const cairn = (): Canvas =>
  sculpt(18, 26, [
    { ramp: ROCK, balls: limb([5, 21, 0, 4], [13, 21, 0, 4]), rough: 0.3 },
    { ramp: ROCK, balls: limb([6, 15, 1, 3.2], [12, 15, 1, 3.2]), rough: 0.3 },
    { ramp: ROCK, balls: limb([7, 10, 2, 2.6], [10, 10, 2, 2.6]), rough: 0.3 },
    { ramp: SNOW, balls: [{ x: 8.6, y: 6.4, z: 3, r: 2.8 }], glow: 0.1 },
  ]).outline('ink');

/** Wiped, but not very well. */
const blackboard = (): Canvas => {
  const canvas = new Canvas(30, 18).box(0, 0, 30, 17, 'leaf0', 'bark2').rect(0, 16, 30, 2, 'bark3');
  canvas.line(4, 5, 12, 5, 'stone2').line(4, 8, 9, 8, 'leaf1').line(4, 11, 14, 11, 'leaf1');
  // Seven strokes, and nothing next to them any more
  for (let at = 0; at < 7; at += 1) canvas.rect(17 + (at % 4) * 3, at < 4 ? 4 : 9, 1, 3, 'stone3');
  return canvas.rect(3, 15, 4, 1, 'stone4');
};

/** A desk with a lamp of its own, and a chair pushed in properly. */
const schoolDesk = (isHers: boolean): Canvas => {
  const canvas = new Canvas(18, 20).box(1, 7, 16, 6, 'bark3', 'bark1').rect(2, 7, 14, 1, 'bark4').rect(2, 13, 2, 6, 'bark1').rect(14, 13, 2, 6, 'bark1');
  canvas.rect(6, 14, 6, 4, 'bark2').rect(4, 8, 5, 3, 'stone4').rect(5, 9, 3, 1, 'stone1');
  if (isHers) canvas.rect(12, 3, 3, 4, 'fire4').rect(13, 2, 1, 1, 'fire2').rect(11, 7, 5, 1, 'bark0');
  return canvas.outline('ink');
};

/** A bed, made of ice and of everything else that there was, with a quilt on it that somebody has sewn. */
const coldBed = (isTaken: boolean): Canvas => {
  const canvas = new Canvas(36, 28).paint((x, y) => {
    if (x < 1 || x > 34 || y < 8 || y > 26) return null;
    if (y < 10 || x < 3 || x > 32) return 'stone4';
    return y > 21 ? ((x + y) % 7 === 0 ? 'sky3' : 'sky1') : 'stone4';
  });
  canvas.rect(4, 11, 9, 8, 'stone3');
  if (isTaken) canvas.ellipse(9, 14, 3.4, 3.2, 'bark2').ellipse(10, 15, 2.4, 2.4, 'stone3').set(9, 15, 'sky0').set(11, 15, 'sky0');
  // Squares of everything she could spare
  const patches: readonly Colour[] = ['plum1', 'fire1', 'leaf2', 'sky1', 'fire3', 'plum2'];
  for (let column = 0; column < 5; column += 1) {
    for (let row = 0; row < 3; row += 1) canvas.rect(13 + column * 4, 11 + row * 3, 4, 3, patches[(column * 2 + row * 3) % 6] as Colour).set(13 + column * 4, 11 + row * 3, 'stone4');
  }
  return canvas.outline('sky0');
};

/** Ice that has not melted for as long as anybody can remember, and does not look as if it meant to. */
const everIce = (): Canvas => {
  const spike = (x: number, y: number, tall: number, lean: number): readonly (readonly [number, number])[] => [[x - 3, y], [x + lean, y - tall], [x + 3, y]];
  const canvas = new Canvas(26, 30);
  for (const [x, y, tall, lean, colour] of [[7, 26, 14, -3, 'sky2'], [19, 26, 15, 3, 'sky2'], [13, 28, 25, 0, 'sky3'], [10, 28, 10, -1, 'stone4'], [17, 28, 11, 2, 'sky3']] as const) canvas.polygon(spike(x, y, tall, lean), colour);
  return canvas.line(13, 5, 12, 26, 'stone4').outline('sky1');
};

/** The same ice around the feet of a king. It has climbed as far as his knees, and stopped. */
const kingsIce = (): Canvas =>
  new Canvas(48, 32).paint((x, y) => {
    const angle = Math.atan2(y - 17, x - 24);
    const far = Math.hypot((x - 24) / 23, (y - 17) / 14) / (0.86 + Math.sin(angle * 9) * 0.14);
    if (far > 1) return null;
    if (far > 0.9) return 'stone4';
    return Math.abs(Math.sin(angle * 9)) < 0.16 ? 'stone4' : far > 0.6 ? 'sky3' : 'sky2';
  });

/** Frostgate from far away: smoke, and light, and a wall that shines. */
const frostgateFar = (): Canvas => {
  const canvas = new Canvas(50, 36).rect(2, 20, 46, 12, 'sky3').rect(2, 20, 46, 2, 'stone4').rect(2, 30, 46, 2, 'sky1');
  for (let x = 6; x < 48; x += 6) canvas.rect(x, 22, 1, 8, 'sky2');
  canvas.box(19, 12, 12, 20, 'sky2', 'sky1').rect(19, 10, 3, 3, 'stone4').rect(24, 10, 3, 3, 'stone4').rect(28, 10, 3, 3, 'stone4').rect(22, 22, 6, 10, 'ink').rect(24, 25, 2, 7, 'fire3');
  for (const [x, y] of [[5, 13], [12, 11], [33, 12], [40, 14]] as const) canvas.polygon([[x - 1, y + 5], [x + 3, y], [x + 7, y + 5]], 'stone4').rect(x, y + 5, 7, 3, 'bark1').rect(x + 2, y + 6, 2, 2, 'fire4');
  return canvas.outline('sky0').line(15, 9, 17, 4, 'stone2').line(17, 4, 15, 0, 'stone3');
};

/** The mouth of the glacier. People have hung lanterns in it, one for everybody who went in. */
const glacierMouth = (): Canvas => {
  const [width, height] = [82, 62] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const top = 6 + Math.abs(Math.sin(x / 9)) * 9 + Math.abs(x - 41) * 0.16;
    if (y < top || x < 1 || x > 80) return null;
    const inside = Math.hypot((x - 41) * 1.05, Math.max(0, 48 - y));
    if (inside < 14 && y > 32) return inside > 12 ? 'stone4' : inside > 10 ? 'sky1' : 'ink';
    if (y < top + 3) return 'stone4';
    const fold = Math.sin(x / 3.1 + Math.sin(y / 7) * 1.4);
    const light = 0.62 + fold * 0.26 - (y / height) * 0.34 + (dither(x, y) - 0.5) * 0.24;
    return ICE[Math.max(0, Math.min(4, Math.round(light * 4)))] as Colour;
  });
  for (const [x, y] of [[20, 40], [26, 34], [56, 34], [62, 40], [14, 47], [68, 47]] as const) canvas.box(x, y, 4, 5, 'fire4', 'bark0').set(x + 1, y + 2, 'fire2');
  return canvas.outline('sky0');
};

const LOGS = { walls: 'logs', roof: SNOWED_IN } as const;

/** Everything that stands in the north, up to the end of the glacier. */
export function buildIceProps(): Record<string, Canvas> {
  return {
    'snow-pine': snowPine(),
    'snow-rock': snowRock(),
    'seal-inn': withIcicles({ ...LOGS, width: 112, height: 96, wall: 38, door: 56, windows: [16, 34, 96], chimney: 22, sign: 'bed' }),
    'frost-smithy': withIcicles({ ...LOGS, width: 112, height: 92, wall: 36, door: 40, windows: [16, 82, 100], chimney: 84, sign: 'anvil' }),
    'log-house': withIcicles({ ...LOGS, width: 80, height: 74, wall: 34, door: 40, windows: [16, 64], chimney: 62 }),
    'waiting-house': withIcicles({ ...LOGS, width: 80, height: 78, wall: 38, door: 24, windows: [58], chimney: 60, sign: 'lantern' }),
    'old-school': withIcicles({ width: 112, height: 116, wall: 62, floors: 2, walls: 'stone', roof: SNOWED_IN, door: 56, windows: [16, 34, 96], chimney: 84, sign: 'blank' }),
    'ice-gate': iceGate(false),
    'ice-gate-open': iceGate(true),
    sled: sled(),
    'fish-rack': fishRack(),
    snowman: snowman(),
    'ice-lantern': iceLantern(),
    floe: floe(1),
    'floe-small': floe(2),
    berg: berg(),
    seal: seal(),
    'sleeper-one': sleeper({ hair: 'bark1', clothes: ['bark0', 'bark1'] }),
    'sleeper-two': sleeper({ hair: 'stone2', clothes: ['plum0', 'plum1'] }),
    'sleeper-three': sleeper({ hair: 'bark3', clothes: ['leaf0', 'leaf1'] }),
    'sleeper-small': sleeper({ hair: 'fire2', clothes: ['fire0', 'fire1'], isSmall: true }),
    'ice-rock': iceRock(),
    'ice-pillar': icePillar(),
    'ice-door': iceDoor(),
    'melt-water': meltWater(),
    brazier: brazier(false),
    'brazier-lit': brazier(true),
    skeps: skeps(),
    cairn: cairn(),
    blackboard: blackboard(),
    'school-desk': schoolDesk(false),
    'school-desk-hers': schoolDesk(true),
    'cold-bed': coldBed(false),
    'cold-bed-taken': coldBed(true),
    'ever-ice': everIce(),
    'kings-ice': kingsIce(),
    'frostgate-far': frostgateFar(),
    'glacier-mouth': glacierMouth(),
  };
}
