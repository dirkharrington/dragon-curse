import { Canvas, noise } from './canvas';
import { house } from './house';
import { RAMPS, type Colour, type Ramp } from './palette';
import { limb, sculpt, type Ball } from './sculpt';

const RED: Ramp = ['fire0', 'fire1', 'fire1', 'fire2'];
const BLUE: Ramp = ['sky0', 'sky1', 'sky1', 'sky2'];
const SLATE: Ramp = ['stone0', 'stone1', 'stone1', 'stone2'];
const GREEN: Ramp = ['leaf0', 'leaf1', 'leaf1', 'leaf2'];
const PLUM: Ramp = ['plum0', 'plum1', 'plum1', 'plum2'];

/** The front of Castle Aldercrest, with its gate in the middle. */
const castle = (): Canvas => {
  const [width, height] = [272, 176] as const;
  const canvas = new Canvas(width, height);
  const stones = (x0: number, y0: number, wide: number, tall: number, seed: number): void => {
    canvas.paint((x, y, current) => {
      if (x < x0 || y < y0 || x >= x0 + wide || y >= y0 + tall) return current;
      const course = (y - y0) >> 2;
      const along = (x - x0 + course * 5) % 10;
      const side = (x - x0) / wide;
      if ((y - y0) % 4 === 3 || along === 9) return side > 0.72 ? 'stone0' : 'stone1';
      const worn = noise((x - x0 + course * 5) / 10 | 0, course, seed) > 0.8;
      if (side < 0.06) return 'stone4';
      return side > 0.72 ? (worn ? 'stone2' : 'stone1') : worn ? 'stone2' : 'stone3';
    });
  };
  const battlements = (x0: number, y: number, wide: number): void => {
    canvas.rect(x0 - 1, y + 5, wide + 2, 2, 'stone4').rect(x0 - 1, y + 7, wide + 2, 1, 'stone0');
    for (let x = x0 - 1; x < x0 + wide; x += 8) canvas.box(x, y, 5, 6, 'stone3', 'stone1').rect(x, y, 5, 1, 'stone4');
  };
  const slit = (x: number, y: number): void => {
    canvas.box(x, y, 6, 14, 'fire4', 'stone0').rect(x + 1, y + 1, 4, 3, 'fire3').rect(x + 2, y + 1, 1, 12, 'stone0');
  };
  const spire = (cx: number, y: number, half: number, tall: number): void => {
    canvas.paint((x, py, current) => {
      if (py < y - tall || py > y) return current;
      const wide = (half * (py - y + tall)) / tall;
      const across = x + 0.5 - cx;
      if (Math.abs(across) > wide) return current;
      if ((y - py) % 6 === 0) return 'sky0';
      return across < -wide * 0.35 ? 'sky2' : across < wide * 0.3 ? 'sky1' : 'sky0';
    });
    canvas.rect(cx - half - 1, y, half * 2 + 2, 2, 'sky0').rect(cx, y - tall - 8, 1, 9, 'stone0');
    canvas.rect(cx + 1, y - tall - 8, 9, 5, 'fire2').rect(cx + 1, y - tall - 8, 9, 1, 'fire3').rect(cx + 7, y - tall - 6, 3, 1, 'fire1');
  };
  const cloth = (x: number, y: number): void => {
    canvas.rect(x, y, 11, 26, 'sky1').rect(x, y, 11, 2, 'fire4').rect(x, y, 1, 26, 'sky2').rect(x + 10, y, 1, 26, 'sky0');
    canvas.polygon([[x, y + 26], [x + 11, y + 26], [x + 5.5, y + 32]], 'sky1');
    // A crown over a hammer, the arms of the house
    canvas.rect(x + 3, y + 7, 5, 2, 'fire4').set(x + 3, y + 6, 'fire4').set(x + 5, y + 5, 'fire4').set(x + 7, y + 6, 'fire4');
    canvas.rect(x + 3, y + 12, 5, 3, 'stone4').rect(x + 5, y + 15, 1, 7, 'bark4');
  };

  // The great hall behind, then its towers, then the wall in front
  stones(84, 58, 104, 80, 191);
  canvas.paint((x, y, current) => {
    const slope = (58 - y) * 0.8;
    if (y < 30 || y > 58 || x < 80 + slope || x > 191 - slope) return current;
    return (y - 30) % 5 === 4 || (x + Math.floor((y - 30) / 5) * 4) % 8 === 0 ? 'sky0' : y < 36 ? 'sky2' : 'sky1';
  });
  canvas.rect(103, 29, 66, 2, 'fire4');
  for (const x of [98, 120, 146, 168]) slit(x, 68);
  stones(56, 44, 34, 96, 192);
  stones(182, 44, 34, 96, 193);
  spire(73, 44, 20, 34);
  spire(199, 44, 20, 34);
  for (const x of [70, 196]) slit(x, 56);
  stones(8, 74, 38, 100, 194);
  stones(226, 74, 38, 100, 195);
  spire(27, 74, 22, 36);
  spire(245, 74, 22, 36);
  for (const x of [24, 242]) slit(x, 88);
  stones(44, 98, 184, 76, 196);
  battlements(46, 92, 182);
  // The gatehouse
  stones(108, 84, 56, 90, 197);
  battlements(110, 78, 54);
  canvas.ellipse(136, 142, 19, 19, 'stone0').rect(117, 142, 39, 32, 'stone0');
  canvas.ellipse(136, 143, 16, 16, 'bark0').rect(120, 143, 33, 31, 'bark0');
  // One wing of the gate stands open.
  canvas.rect(121, 146, 9, 28, 'bark2').rect(143, 146, 9, 28, 'bark2').rect(130, 142, 13, 32, 'ink');
  for (const x of [123, 126, 145, 148]) canvas.rect(x, 146, 1, 28, 'bark1');
  for (const y of [150, 164]) canvas.rect(121, y, 9, 2, 'stone1').rect(143, y, 9, 2, 'stone1');
  canvas.rect(131, 170, 11, 4, 'fire1').rect(131, 170, 11, 1, 'fire4');
  cloth(60, 112);
  cloth(82, 112);
  cloth(180, 112);
  cloth(202, 112);
  canvas.box(130, 98, 13, 14, 'fire4', 'stone0').polygon([[132, 101], [141, 101], [141, 106], [136.5, 110], [132, 106]], 'sky1').rect(136, 102, 1, 7, 'stone4');
  return canvas.outline('ink');
};

const fountain = (): Canvas => {
  const canvas = new Canvas(50, 46);
  const basin = (cy: number, rx: number, tall: number): void => {
    canvas.paint((x, y, current) => {
      const across = (x + 0.5 - 25) / rx;
      if (Math.abs(across) >= 1 || y < cy || y > cy + tall + Math.sqrt(1 - across * across) * rx * 0.24) return current;
      return across < -0.5 ? 'stone4' : across < 0.3 ? 'stone3' : across < 0.7 ? 'stone2' : 'stone1';
    });
    canvas.ellipse(25, cy, rx, rx * 0.26, 'stone4').ellipse(25, cy + 0.4, rx - 2, rx * 0.26 - 1.2, 'sky1').ellipse(24, cy, rx - 6, rx * 0.26 - 2.6, 'sky2');
  };
  basin(30, 23, 8);
  canvas.rect(22, 16, 6, 15, 'stone2').rect(22, 16, 2, 15, 'stone4').rect(27, 16, 1, 15, 'stone1');
  basin(15, 11, 2);
  canvas.rect(24, 6, 3, 9, 'stone2').rect(24, 6, 1, 9, 'stone4').ellipse(25, 5, 2.6, 2.6, 'fire4').set(24, 4, 'stone4');
  // Water falls in four thin arcs.
  for (const [x, top, long] of [[15, 16, 13], [18, 18, 13], [32, 18, 13], [35, 16, 13]] as const) {
    canvas.rect(x, top, 1, long, 'sky3').set(x, top + 4, 'stone4').set(x, top + 9, 'stone4').rect(x - 1, top + long, 3, 1, 'stone4');
  }
  return canvas.outline('ink');
};

/** Little flags on a string between two poles, high enough to walk under. */
const bunting = (): Canvas => {
  const canvas = new Canvas(80, 50);
  for (const x of [6, 71]) canvas.rect(x, 4, 3, 45, 'bark2').rect(x, 4, 1, 45, 'bark4').ellipse(x + 1, 3, 2, 2, 'fire4');
  const colours: readonly (readonly [Colour, Colour])[] = [['fire2', 'fire1'], ['fire4', 'fire3'], ['sky2', 'sky1'], ['leaf3', 'leaf2'], ['plum2', 'plum1']];
  for (let x = 9; x < 71; x += 1) {
    const y = 7 + Math.round(Math.sin(((x - 8) / 63) * Math.PI) * 6);
    canvas.set(x, y, 'bark1');
    if ((x - 9) % 7 === 3) {
      const [light, dark] = colours[((x - 9) / 7 | 0) % colours.length] as (typeof colours)[number];
      canvas.polygon([[x - 2, y + 1], [x + 3, y + 1], [x + 0.5, y + 8]], light).line(x + 2, y + 1, x + 1, y + 5, dark);
    }
  }
  return canvas.outline('ink');
};

/** Somebody on a pedestal who has been looking at the sea for a long time. */
const statue = (): Canvas => {
  const rock: Ramp = ['stone0', 'stone1', 'stone2', 'stone3', 'stone4'];
  return sculpt(28, 52, [
    { ramp: rock, balls: limb([14, 34, 0, 6.4], [14, 24, 0, 5.6], [14, 18, 0, 4]), rough: 0.1 },
    { ramp: rock, balls: [{ x: 14, y: 11, z: 3, r: 4.4 }], rough: 0.08 },
    { ramp: rock, balls: limb([10, 20, 4, 2.4], [9, 27, 6, 2.2], [14, 30, 7, 2]), rough: 0.08 },
    { ramp: rock, balls: limb([18, 20, 4, 2.4], [20, 27, 6, 2.2], [15, 30, 7, 2]), rough: 0.08 },
    { ramp: ['stone1', 'stone3', 'stone4'], balls: limb([14, 28, 10, 1.4], [14, 40, 10, 1]) },
    { ramp: rock, balls: limb([11, 29, 9, 1], [18, 29, 9, 1]) },
  ])
    .box(5, 40, 18, 11, 'stone2', 'stone0')
    .rect(5, 40, 18, 2, 'stone4')
    .rect(8, 45, 12, 1, 'stone1')
    .rect(9, 47, 10, 1, 'stone1')
    .outline('ink');
};

const hedge = (): Canvas => {
  const balls: Ball[] = Array.from({ length: 14 }, (_, index) => ({
    x: 2 + (index % 5) * 3,
    y: 5 + Math.floor(index / 5) * 4,
    z: 3 + noise(index, 0, 200) * 3 - Math.floor(index / 5),
    r: 3.6,
  }));
  return sculpt(16, 20, [{ ramp: ['leaf0', 'leaf1', 'leaf2', 'leaf2', 'leaf3'], balls, rough: 0.4 }]).rect(0, 17, 16, 2, 'leaf0');
};

const flowerTub = (): Canvas => {
  const canvas = new Canvas(16, 22).box(1, 11, 14, 10, 'bark2', 'bark0').rect(2, 12, 12, 1, 'bark4').rect(5, 12, 1, 8, 'bark1').rect(10, 12, 1, 8, 'bark1');
  canvas.draw(sculpt(16, 14, [{ ramp: RAMPS.leaf, balls: [{ x: 4, y: 9, z: 0, r: 3.4 }, { x: 8, y: 7, z: 1, r: 4 }, { x: 12, y: 9, z: 0, r: 3.4 }], rough: 0.4 }]), 0, 0);
  for (const [x, y, petal] of [[4, 6, 'fire2'], [8, 3, 'fire4'], [12, 6, 'plum2'], [6, 9, 'plum2'], [10, 9, 'fire2']] as const) {
    canvas.set(x - 1, y, petal).set(x + 1, y, petal).set(x, y - 1, petal).set(x, y + 1, petal).set(x, y, 'stone4');
  }
  return canvas.outline('ink');
};

const bench = (): Canvas =>
  new Canvas(34, 18)
    .rect(4, 10, 3, 7, 'stone1')
    .rect(27, 10, 3, 7, 'stone1')
    .box(1, 2, 32, 4, 'bark3', 'bark1')
    .rect(2, 2, 30, 1, 'bark4')
    .box(1, 7, 32, 5, 'bark3', 'bark1')
    .rect(2, 7, 30, 1, 'bark4')
    .outline('ink');

/** Things that stand in the streets of the capital, by the name of their prop. */
export function buildTownProps(): Record<string, Canvas> {
  return {
    castle: castle(),
    armoury: house({ width: 112, height: 116, wall: 62, floors: 2, walls: 'stone', roof: SLATE, door: 56, windows: [16, 34, 96], chimney: 84, sign: 'shield' }),
    apothecary: house({ width: 80, height: 110, wall: 60, floors: 2, walls: 'plaster', roof: GREEN, door: 24, windows: [58], chimney: 60, sign: 'flask' }),
    'lion-inn': house({ width: 112, height: 118, wall: 62, floors: 2, walls: 'plaster', roof: RED, door: 40, windows: [16, 82, 100], chimney: 18, sign: 'lion' }),
    'ember-house': house({ width: 80, height: 86, wall: 38, walls: 'stone', roof: PLUM, door: 40, windows: [16], chimney: 18, sign: 'flame' }),
    'town-house': house({ width: 80, height: 108, wall: 60, floors: 2, walls: 'plaster', roof: BLUE, door: 40, windows: [16, 64], chimney: 62 }),
    'town-house-red': house({ width: 80, height: 108, wall: 60, floors: 2, walls: 'plaster', roof: RED, door: 40, windows: [16, 64], chimney: 18 }),
    fountain: fountain(),
    bunting: bunting(),
    statue: statue(),
    hedge: hedge(),
    'flower-tub': flowerTub(),
    bench: bench(),
  };
}
