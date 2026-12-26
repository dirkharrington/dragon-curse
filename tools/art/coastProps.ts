import { Canvas, dither, noise } from './canvas';
import { house } from './house';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Ball } from './sculpt';

const SLATE_ROOF: Ramp = ['sky0', 'stone0', 'stone1', 'stone2'];
const TAR_ROOF: Ramp = ['ink', 'dusk', 'stone0', 'stone1'];
const BARK: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'bark3'];
const WAX: Ramp = ['bark2', 'bark3', 'bark4', 'stone4'];
const ROCK: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone2'];

/** Long pale grass that holds the sand together. */
const marram = (): Canvas => {
  const canvas = new Canvas(16, 14);
  for (const [x, lean, tall, tone] of [[3, -2, 7, 'leaf2'], [5, -1, 10, 'leaf3'], [7, 0, 11, 'leaf2'], [9, 2, 10, 'leaf3'], [11, 3, 7, 'leaf2'], [6, -3, 6, 'leaf1'], [10, 4, 5, 'leaf1']] as const) {
    canvas.line(x, 13, x + lean, 13 - tall, tone).set(x + lean, 12 - tall, 'leaf4');
  }
  return canvas.rect(3, 13, 9, 1, 'bark3');
};

const shells = (): Canvas =>
  new Canvas(16, 10)
    .rect(3, 4, 3, 2, 'stone4').set(4, 3, 'stone4').set(3, 5, 'plum2').set(5, 5, 'plum2').rect(3, 6, 3, 1, 'bark3')
    .set(11, 2, 'fire2').rect(10, 3, 3, 1, 'fire2').set(11, 4, 'fire2').set(9, 4, 'fire1').set(13, 4, 'fire1').set(11, 3, 'fire3')
    .rect(9, 7, 2, 1, 'stone3').rect(9, 8, 2, 1, 'bark3');

const driftwood = (): Canvas => {
  const canvas = sculpt(34, 16, [{ ramp: ['bark1', 'stone1', 'stone2', 'stone3'], balls: [...limb([4, 11, 0, 2.6], [15, 10, 0, 3.6], [29, 8, 0, 2]), ...limb([18, 9, 1, 2.2], [23, 3, 2, 1.2]), ...limb([10, 10, 1, 1.8], [6, 5, 2, 1])], rough: 0.3 }]);
  return canvas.outline('ink');
};

/** A rowing boat, keel up, waiting for better days. */
const boat = (): Canvas => {
  const canvas = new Canvas(34, 22).paint((x, y) => {
    const across = (x + 0.5 - 17) / 16;
    const top = 5 + across * across * 7;
    const bottom = 19 - Math.abs(across) ** 6 * 6;
    if (Math.abs(across) > 1 || y < top || y > bottom) return null;
    if (y > bottom - 1.4) return 'bark0';
    const strake = Math.floor((y - top) / 3.4);
    if ((y - top) % 3.4 < 0.9) return strake === 0 ? 'stone4' : 'bark0';
    return strake < 2 ? (noise(x >> 1, y, 700) > 0.86 ? 'sky2' : 'sky1') : noise(x >> 1, y, 701) > 0.8 ? 'bark3' : 'bark2';
  });
  return canvas.outline('ink');
};

const nets = (): Canvas => {
  const canvas = new Canvas(34, 30).rect(2, 3, 2, 27, 'bark2').rect(30, 3, 2, 27, 'bark2').rect(1, 4, 32, 2, 'bark3').rect(1, 6, 32, 1, 'bark0');
  canvas.paint((x, y, current) => {
    const sag = 21 + Math.sin((x / 34) * Math.PI) * 5;
    if (current !== null || x < 4 || x > 29 || y < 7 || y > sag) return current;
    return (x + y) % 5 === 0 || (x - y + 60) % 5 === 0 ? 'bark4' : null;
  });
  for (const x of [7, 14, 21, 27]) canvas.rect(x, 22, 3, 3, 'fire2').set(x, 22, 'fire3');
  return canvas.rect(2, 29, 2, 1, 'bark0').rect(30, 29, 2, 1, 'bark0');
};

const lobsterPot = (): Canvas => {
  const canvas = new Canvas(18, 18).paint((x, y) => {
    const dome = Math.hypot((x - 8.5) / 8.4, (y - 15) / 13);
    if (dome > 1 || y > 15) return null;
    return x % 4 === 0 || (y + (x >> 2)) % 4 === 0 ? 'bark3' : 'bark0';
  });
  return canvas.rect(1, 14, 16, 2, 'bark2').ellipse(8, 10, 2.4, 2.4, 'ink').rect(7, 0, 3, 2, 'fire2').outline('ink');
};

const bollard = (): Canvas => sculpt(16, 18, [{ ramp: ROCK, balls: [...limb([8, 14, 0, 4], [8, 8, 0, 3.4]), { x: 8, y: 5, z: 3, r: 4.4 }] }, { ramp: ['bark1', 'bark3', 'bark4'], balls: limb([4, 12, 5, 1.4], [8, 13, 7, 1.4], [12, 12, 5, 1.4]) }]).outline('ink');

const ropeCoil = (): Canvas => {
  const canvas = new Canvas(18, 14);
  for (const [r, tone] of [[8, 'bark1'], [7, 'bark4'], [5, 'bark1'], [4, 'bark3'], [2, 'bark0']] as const) canvas.ellipse(9, 8, r, r * 0.6, tone);
  return canvas.line(15, 9, 17, 13, 'bark3').outline('ink');
};

/** Water that the tide has left behind. One of these steams. */
const tidePool = (isWarm: boolean): Canvas => {
  const canvas = new Canvas(34, 26).paint((x, y) => {
    const far = Math.hypot((x - 16.5) / 16, (y - 17) / 8) + (noise(x >> 2, y >> 2, 702) - 0.5) * 0.16;
    if (far > 1) return null;
    if (far > 0.8) return (x + y) % 7 === 0 ? 'stone2' : y > 17 ? 'stone0' : 'stone1';
    if (far > 0.68) return 'sky3';
    return noise(x >> 2, y, 703) > 0.84 ? 'sky2' : 'sky1';
  });
  canvas.outline('ink');
  if (!isWarm) return canvas.set(10, 18, 'fire2').set(11, 19, 'fire2').set(22, 16, 'leaf2').set(23, 15, 'leaf3');
  canvas.ellipse(18, 18, 3, 2, 'fire2').ellipse(18, 18, 1.6, 1, 'fire4');
  for (const [x, y] of [[9, 7], [10, 5], [9, 3], [17, 6], [16, 4], [17, 2], [25, 8], [24, 6], [25, 4]] as const) canvas.set(x, y, 'stone4').set(x + 1, y + 1, 'stone3');
  return canvas;
};

const bootsInSand = (): Canvas =>
  new Canvas(18, 16).box(2, 2, 6, 10, 'bark1', 'ink').box(1, 9, 8, 5, 'bark1', 'ink').box(10, 3, 6, 10, 'bark1', 'ink').box(9, 10, 8, 5, 'bark1', 'ink').rect(3, 3, 4, 1, 'bark3').rect(11, 4, 4, 1, 'bark3').rect(3, 6, 1, 4, 'bark2').rect(11, 7, 1, 4, 'bark2');

/** An oar, stuck upright into the ground as if it were a gravestone. */
const oar = (): Canvas => new Canvas(12, 36).ellipse(6, 7, 4, 7, 'bark3').rect(4, 2, 1, 10, 'bark4').rect(5, 13, 2, 22, 'bark2').rect(5, 13, 1, 22, 'bark3').rect(4, 5, 4, 1, 'bark0').rect(4, 8, 4, 1, 'bark0').outline('ink');

const bottle = (): Canvas => new Canvas(16, 12).ellipse(6, 7, 5, 3.4, 'leaf2').rect(10, 6, 4, 2, 'leaf2').rect(13, 5, 2, 4, 'bark3').rect(3, 5, 5, 3, 'stone4').rect(4, 6, 3, 1, 'stone1').set(3, 4, 'leaf4').outline('ink');

/** The Admiral. He has outranked every captain on this coast. */
const cat = (): Canvas => {
  const canvas = sculpt(22, 20, [
    { ramp: ['bark1', 'fire2', 'fire3', 'bark4'], balls: [...limb([12, 13, 0, 5], [9, 14, 0, 5]), ...limb([17, 16, 0, 1.8], [20, 11, 0, 1.5], [18, 6, 0, 1.2]), { x: 7, y: 8, z: 6, r: 4.6 }], rough: 0.2 },
  ]);
  canvas.polygon([[3, 6], [3, 1], [7, 4]], 'fire2').polygon([[7, 4], [11, 1], [11, 6]], 'fire2');
  canvas.rect(5, 17, 3, 2, 'stone4').rect(10, 17, 3, 2, 'stone4').rect(5, 10, 4, 2, 'stone4').rect(5, 13, 3, 3, 'stone4').outline('ink');
  return canvas.set(5, 8, 'leaf4').set(9, 8, 'leaf4').set(7, 10, 'plum2').line(11, 9, 14, 11, 'bark1').line(12, 8, 15, 10, 'bark1');
};

/** A light that can be seen for a day in every direction, when there is one. */
const lighthouse = (isLit: boolean): Canvas => {
  const [width, height] = [96, 184] as const;
  const middle = 48;
  const canvas = new Canvas(width, height);
  if (isLit) {
    canvas.paint((x, y) => {
      const beam = Math.abs(y - 28) < 2 + Math.abs(x - middle) * 0.24;
      const far = Math.abs(x - middle) / middle;
      return beam && dither(x, y) > 0.34 + far * 0.62 ? 'fire4' : null;
    });
  }
  // The tower, a little narrower towards the top
  const tower = new Canvas(width, height).paint((x, y) => {
    if (y < 46 || y > 180) return null;
    const half = 15 + ((y - 46) / 134) * 13;
    const across = (x + 0.5 - middle) / half;
    if (Math.abs(across) > 1) return null;
    const band = Math.floor((y - 46) / 27) % 2 === 1;
    const ramp: Ramp = band ? ['fire0', 'fire1', 'fire1', 'fire2'] : ['stone1', 'stone2', 'stone3', 'stone4'];
    const joint = y % 6 === 5 || (x + ((y / 6) | 0) * 5) % 13 === 0;
    const light = 0.78 - across * 0.5 - (joint ? 0.16 : 0) + (noise(x >> 2, y >> 2, 710) - 0.5) * 0.16;
    return ramp[Math.max(0, Math.min(3, Math.floor(light * 3.6 + (dither(x, y) - 0.5) * 0.5)))] as Colour;
  });
  for (const y of [72, 104, 136]) tower.box(middle - 4, y, 8, 11, isLit ? 'fire4' : 'ink', 'stone0').rect(middle - 5, y + 11, 10, 2, 'stone3');
  tower.box(middle - 9, 154, 18, 29, 'bark1', 'bark0').rect(middle - 7, 156, 14, 26, 'bark0').rect(middle - 7, 157, 12, 25, 'bark2').rect(middle - 3, 157, 1, 25, 'bark0').rect(middle + 1, 157, 1, 25, 'bark0').rect(middle + 3, 169, 2, 2, 'fire4');
  // The gallery and the lamp
  tower.rect(middle - 22, 42, 44, 5, 'stone1').rect(middle - 22, 42, 44, 1, 'stone3').rect(middle - 22, 46, 44, 1, 'ink');
  for (let x = middle - 21; x < middle + 22; x += 6) tower.rect(x, 34, 1, 8, 'stone1');
  tower.rect(middle - 21, 34, 43, 1, 'stone2');
  tower.box(middle - 12, 16, 24, 26, isLit ? 'fire4' : 'dusk', 'stone0');
  if (isLit) tower.ellipse(middle, 28, 8, 10, 'stone4').ellipse(middle, 28, 4, 6, 'fire4');
  else for (let y = 18; y < 40; y += 3) tower.rect(middle - 11, y, 22, 1, 'stone0');
  for (const x of [-6, 0, 6]) tower.rect(middle + x, 16, 1, 26, 'stone0');
  tower.polygon([[middle - 15, 16], [middle, 3], [middle + 15, 16]], 'fire1').line(middle - 13, 15, middle, 4, 'fire2').rect(middle - 1, 0, 2, 5, 'stone2');
  return canvas.draw(tower.outline('ink'), 0, 0);
};

/** The two-master at the pier, with a name at the bow or a scraped place where one was. */
const ship = (hasName: boolean): Canvas => {
  const [width, height] = [148, 124] as const;
  const canvas = new Canvas(width, height);
  const deck = (x: number): number => 84 - Math.max(0, (Math.abs(x - 78) - 30) / 44) ** 2 * 14;
  // Masts, yards, and sails that are rolled up or set
  for (const [x, top] of [[52, 8], [98, 14]] as const) {
    canvas.rect(x, top, 3, 80, 'bark2').rect(x + 2, top, 1, 80, 'bark0');
    for (const y of [top + 12, top + 36]) {
      canvas.rect(x - 19, y, 41, 2, 'bark1');
      if (hasName) {
        canvas.paint((px, py, current) => {
          const across = (px - x - 1) / 18;
          const down = py - y - 2;
          const long = 17 + (1 - across * across) * 3;
          if (Math.abs(across) > 1 || down < 0 || down > long) return current;
          return down > long - 1.4 ? 'bark3' : across > 0.7 || (px + 2) % 12 === 0 ? 'stone3' : 'stone4';
        });
      } else {
        canvas.rect(x - 17, y + 2, 37, 4, 'stone3').rect(x - 17, y + 5, 37, 1, 'stone1');
        for (let knot = x - 15; knot < x + 19; knot += 7) canvas.rect(knot, y + 1, 1, 5, 'bark1');
      }
    }
    canvas.line(x + 1, top + 2, x - 25, 82, 'bark1').line(x + 1, top + 2, x + 27, 82, 'bark1');
  }
  if (hasName) canvas.polygon([[53, 8], [53, 2], [66, 5]], 'fire2');
  canvas.line(22, 80, 0, 62, 'bark2').line(22, 81, 0, 63, 'bark0').line(23, 80, 1, 62, 'bark3').line(2, 63, 52, 14, 'bark1');
  const hull = new Canvas(width, height).paint((x, y) => {
    const top = deck(x);
    const keel = 119;
    const half = 66 - Math.max(0, y - 84) ** 1.6 * 0.09;
    if (Math.abs(x + 0.5 - 78) > half || y < top || y > keel) return null;
    if (y < top + 2) return 'bark4';
    if (y < top + 6) return x % 6 === 0 ? 'bark0' : 'bark3';
    const strake = Math.floor((y - top) / 4);
    if (strake === 2) return 'stone4';
    if ((y - top) % 4 < 1) return 'bark0';
    if (y > 112) return noise(x >> 1, y, 720) > 0.5 ? 'leaf1' : 'leaf0';
    return noise(x >> 2, strake, 721) > 0.76 ? 'bark3' : noise(x, y, 722) > 0.9 ? 'bark1' : 'bark2';
  });
  // The name, or what a knife has left of it
  if (hasName) {
    hull.rect(24, 88, 39, 9, 'sky0').letters(
      [
        '#.# ### #...# ### #...# .#. ##. ##.',
        '#.# #.# ##.## #.. #...# #.# #.# #.#',
        '### #.# #.#.# ##. #.#.# ### ##. #.#',
        '#.# #.# #...# #.. ##.## #.# #.# #.#',
        '#.# ### #...# ### #...# #.# #.# ##.',
      ],
      { '#': 'fire4' },
      26,
      90,
    );
  } else {
    for (let index = 0; index < 26; index += 1) {
      const [x, y] = [25 + Math.floor(noise(index, 0, 723) * 34), 87 + Math.floor(noise(index, 1, 723) * 8)];
      hull.line(x, y, x + 3, y + 2, index % 3 === 0 ? 'bark4' : 'bark3');
    }
  }
  for (const x of [78, 96, 114]) hull.ellipse(x, 100, 3, 3, 'bark0').ellipse(x, 100, 1.8, 1.8, hasName ? 'fire4' : 'ink');
  return canvas.draw(hull.outline('ink'), 0, 0).rect(14, 119, 128, 2, 'sky3').rect(20, 121, 116, 1, 'sky2');
};

/** What is left of a chapel that the sea has asked for again and again. */
const ruinedTower = (): Canvas => {
  const canvas = new Canvas(64, 92).paint((x, y) => {
    const jag = 14 + noise(x >> 3, 0, 730) * 20 + (x > 40 ? 16 : 0);
    if (x < 6 || x > 57 || y < jag || y > 90) return null;
    const arch = Math.hypot((x - 32) / 11, Math.max(0, 66 - y) / 14);
    if (arch < 1 && y > 50) return 'ink';
    if (arch < 1.24 && y > 48) return 'stone3';
    const window = Math.hypot((x - 32) / 6, (y - 38) / 8);
    if (window < 1) return 'sky0';
    if (window < 1.4) return 'stone2';
    const row = y >> 2;
    if (y % 4 === 3 || (x + row * 5) % 11 === 0) return 'stone0';
    const wet = y > 78 && noise(x, y, 731) > 0.4;
    return wet ? 'leaf1' : noise((x + row * 5) / 11, row, 732) > 0.6 ? 'stone2' : 'stone1';
  });
  return canvas.outline('ink');
};

/** A bell as tall as a child, on its side in the sand, with a rim full of letters. */
const fallenBell = (): Canvas => {
  const canvas = sculpt(40, 32, [
    { ramp: ['leaf0', 'leaf1', 'bark2', 'bark3', 'fire4'], balls: [...limb([10, 17, 0, 6], [18, 18, 0, 9], [26, 18, 0, 12]), { x: 5, y: 16, z: 2, r: 3 }], rough: 0.24 },
  ]).outline('ink');
  canvas.ellipse(31, 18, 5, 12, 'ink').ellipse(31.6, 18, 3.6, 10, 'dusk').rect(30, 17, 6, 2, 'bark1').ellipse(35, 18, 2.4, 2.4, 'bark2');
  for (let y = 9; y < 28; y += 3) canvas.set(24, y, 'fire4').set(25, y + 1, 'bark0');
  return canvas;
};

const gullNest = (hasEmber: boolean): Canvas => {
  const canvas = sculpt(26, 16, [{ ramp: ['bark0', 'bark2', 'bark3', 'bark4'], balls: limb([5, 10, 0, 3.6], [9, 13, 2, 3.2], [17, 13, 2, 3.2], [21, 10, 0, 3.6], [17, 7, -2, 3], [9, 7, -2, 3], [5, 10, 0, 3.6]), rough: 0.7 }]).outline('ink');
  canvas.ellipse(13, 9, 5, 2.4, 'bark0').ellipse(10, 9, 2, 2, 'stone4').ellipse(15, 9, 2, 2, 'stone3').set(10, 9, 'stone1');
  return hasEmber ? canvas.ellipse(13, 8, 2.6, 2.4, 'fire2').ellipse(13, 8, 1.4, 1.4, 'fire4').set(12, 3, 'fire3').set(15, 2, 'fire4') : canvas;
};

// Inside the lighthouse ----------------------------------------------------------

/** The chain that works the shutters of the lamp, on every floor. */
const chain = (isOpen: boolean): Canvas => {
  const canvas = new Canvas(16, 26);
  const long = isOpen ? 22 : 15;
  for (let y = 0; y < long; y += 1) canvas.rect(y % 4 < 2 ? 7 : 8, y, y % 4 < 2 ? 2 : 1, 1, y % 4 === 3 ? 'stone0' : 'stone3');
  return canvas.ellipse(8, long + 1, 3.4, 2.6, 'bark3').ellipse(8, long + 1, 1.6, 1, 'ink').outline('ink');
};

/** Old wax that has run together over the way, as hard as horn. */
const waxWall = (): Canvas => {
  const balls: Ball[] = [];
  for (const [x, top, r] of [[3, 12, 4], [8, 6, 4.4], [13, 9, 4.2], [18, 13, 3.6]] as const) balls.push(...limb([x, 29, 0, r], [x, top, 0, r * 0.8]));
  for (const [x, y] of [[5, 20], [11, 16], [16, 22]] as const) balls.push(...limb([x, y, 5, 2], [x, y + 8, 5, 1.6]));
  const canvas = sculpt(22, 32, [{ ramp: WAX, balls, rough: 0.12, glow: -0.04 }]).outline('ink');
  // Wicks that nobody has lit
  for (const [x, y] of [[8, 1], [13, 4], [3, 7]] as const) canvas.rect(x, y, 1, 3, 'ink');
  return canvas;
};

const waxPool = (): Canvas =>
  new Canvas(18, 14).paint((x, y) => {
    const far = Math.hypot((x - 8.5) / 8, (y - 7) / 5.4) + (noise(x >> 1, y >> 1, 740) - 0.5) * 0.3;
    if (far > 1) return null;
    return far > 0.84 ? 'bark3' : (x + y * 2) % 9 === 0 ? 'stone4' : 'bark4';
  });

/** A sea rose. It climbed up here from the rocks, and it opens for the light. */
const seaRose = (isOpen: boolean): Canvas => {
  if (!isOpen) {
    return sculpt(16, 12, [{ ramp: ['fire0', 'plum0', 'plum1', 'plum2'], balls: [{ x: 8, y: 8, z: 0, r: 4.4 }, { x: 8, y: 6, z: 2, r: 3 }], rough: 0.16 }]).set(8, 3, 'plum2').set(7, 4, 'ink').set(9, 4, 'ink');
  }
  const canvas = new Canvas(24, 28);
  for (let arm = 0; arm < 13; arm += 1) {
    const angle = Math.PI + (arm / 12) * Math.PI;
    const [x, y] = [12 + Math.cos(angle) * 10.4, 13 + Math.sin(angle) * 11 + Math.sin(arm * 2.1) * 1.4];
    canvas.line(12, 15, Math.round(x), Math.round(y), arm % 2 === 0 ? 'plum2' : 'fire2').rect(Math.round(x) - 1, Math.round(y) - 1, 2, 2, 'stone4');
  }
  canvas.draw(sculpt(24, 28, [{ ramp: ['fire0', 'fire1', 'fire2', 'plum2'], balls: [...limb([12, 24, 0, 6], [12, 17, 0, 5.4]), { x: 12, y: 15, z: 3, r: 5.4 }] }]), 0, 0);
  return canvas.ellipse(12, 14, 3.4, 2, 'fire0').outline('ink');
};

/** What falls down through the stairwell while the shutters are open. */
const lampPatch = (): Canvas =>
  new Canvas(48, 48).paint((x, y) => {
    const far = Math.hypot(x - 23.5, (y - 23.5) * 1.2) / 24;
    return dither(x, y) > 0.5 + far * 0.62 ? 'fire4' : null;
  });

/** The lamp itself: glass as tall as a man, and something in it that should not be there. */
const greatLamp = (state: 'shut' | 'false' | 'true'): Canvas => {
  const [width, height] = [54, 70] as const;
  const canvas = new Canvas(width, height);
  if (state !== 'shut') canvas.paint((x, y) => (dither(x, y) > 0.3 + Math.hypot(x - 27, y - 30) / 44 ? (state === 'true' ? 'fire4' : 'fire2') : null));
  const lamp = new Canvas(width, height).rect(15, 56, 24, 12, 'bark2').rect(15, 56, 24, 2, 'bark4').rect(18, 50, 18, 6, 'bark1').rect(11, 66, 32, 3, 'bark1');
  const [glass, light, core]: readonly [Colour, Colour, Colour] = state === 'shut' ? ['stone0', 'stone1', 'fire1'] : state === 'true' ? ['fire3', 'fire4', 'stone4'] : ['fire1', 'fire2', 'fire4'];
  lamp.ellipse(27, 31, 15, 20, glass).ellipse(27, 31, 10, 15, light).ellipse(27, 31, 5, 8, core);
  for (const dx of [-15, -9, 9, 15]) lamp.paint((x, y, current) => (current !== null && Math.abs(x - 27 - dx * Math.cos((y - 31) / 21)) < 0.6 && y > 11 && y < 51 ? 'stone2' : current));
  for (const y of [18, 31, 44]) lamp.paint((_x, py, current) => (py === y && current !== null ? 'stone2' : current));
  lamp.rect(18, 8, 18, 4, 'bark3').rect(23, 4, 8, 4, 'bark2').rect(26, 0, 2, 4, 'stone2');
  // The letter in the flame
  if (state !== 'true') lamp.rect(25, 26, 1, 10, 'stone4').rect(26, 26, 3, 1, 'stone4').rect(29, 27, 1, 3, 'stone4').rect(26, 30, 3, 1, 'stone4').line(27, 31, 29, 35, 'stone4');
  return canvas.draw(lamp.outline('ink'), 0, 0);
};

const oilCask = (): Canvas => {
  const canvas = sculpt(18, 22, [{ ramp: BARK, balls: limb([9, 16, 0, 5.4], [9, 11, 0, 6.6], [9, 6, 0, 5.4]) }]).outline('ink');
  return canvas.rect(3, 6, 12, 2, 'stone1').rect(3, 15, 12, 2, 'stone1').ellipse(9, 11, 2, 2.4, 'fire3').set(9, 10, 'fire4');
};

const candleShelf = (): Canvas => {
  const canvas = new Canvas(32, 32).box(0, 4, 32, 28, 'bark1', 'ink').rect(1, 5, 30, 1, 'bark3');
  for (const [row, y] of [8, 17, 26].entries()) {
    canvas.rect(2, y - 2, 28, 7, 'bark0').rect(1, y + 5, 30, 2, 'bark2');
    for (let x = 3; x < 29; x += 4) {
      const tall = 2 + Math.floor(noise(x, row, 750) * 5);
      canvas.rect(x, y + 5 - tall, 2, tall, 'bark4').rect(x, y + 5 - tall, 1, tall, 'stone4');
    }
  }
  return canvas;
};

/** A round window with brass around it. */
const porthole = (isLit: boolean): Canvas => {
  const canvas = new Canvas(16, 16).ellipse(8, 8, 6.4, 6.4, 'ink').ellipse(8, 8, 5.6, 5.6, 'bark3').ellipse(8, 8, 4, 4, isLit ? 'sky2' : 'sky0');
  return isLit ? canvas.rect(5, 9, 6, 2, 'sky1').set(7, 6, 'stone4').set(8, 6, 'stone4') : canvas.set(6, 6, 'stone2').rect(5, 9, 6, 1, 'dusk');
};

const stove = (isWarm: boolean): Canvas => {
  const canvas = new Canvas(20, 36).rect(9, 0, 4, 16, 'stone0').rect(9, 0, 1, 16, 'stone1').box(2, 14, 17, 18, 'stone0', 'ink').rect(3, 15, 15, 2, 'stone1').rect(4, 32, 3, 3, 'ink').rect(14, 32, 3, 3, 'ink');
  canvas.box(6, 20, 9, 8, isWarm ? 'fire2' : 'ink', 'stone1');
  if (isWarm) canvas.rect(8, 23, 5, 4, 'fire3').rect(9, 24, 3, 2, 'fire4').set(5, 12, 'fire3').set(16, 10, 'fire4');
  return canvas;
};

/** Boards that do not fit. When it is dark, light comes through between them. */
const looseBoards = (isDark: boolean): Canvas => {
  const canvas = new Canvas(16, 16).rect(0, 0, 16, 16, 'bark1');
  for (const x of [0, 5, 10, 15]) canvas.rect(x, 0, 1, 16, isDark ? 'fire3' : 'ink');
  for (const [x, y] of [[2, 2], [7, 3], [12, 2], [2, 13], [7, 12], [12, 13]] as const) canvas.set(x, y, 'stone2');
  return canvas.rect(1, 0, 14, 1, 'bark0').rect(1, 6, 4, 1, 'bark2').rect(6, 9, 4, 1, 'bark2').rect(11, 5, 4, 1, 'bark2').rect(0, 15, 16, 1, 'ink');
};

/** A hundred years of candle ends, run together into something that looks back. */
const tallowHeap = (isAwake: boolean): Canvas => {
  const [width, height] = [58, 46] as const;
  const canvas = new Canvas(width, height);
  const candles = [[5, 26, 4], [12, 14, 5], [19, 20, 4], [25, 6, 6], [33, 12, 5], [40, 4, 5], [47, 17, 5], [53, 27, 3]] as const;
  // The tall ones at the back, then the wax that joins them
  for (const [index, [x, top, wide]] of candles.entries()) {
    canvas.box(x - 1, top, wide + 1, 44 - top, 'bark4', 'ink').rect(x, top + 1, 2, 42 - top, 'stone4').rect(x + wide - 2, top + 3, 1, 40 - top, 'bark3');
    canvas.rect(x + 1, top - 3, 1, 3, 'ink');
    if (isAwake && index % 2 === 1) canvas.rect(x, top - 5, 3, 3, 'sky2').set(x + 1, top - 6, 'sky3').set(x + 1, top - 4, 'stone4');
  }
  const wax = [...limb([6, 41, 0, 5], [20, 38, 2, 7], [38, 38, 2, 7], [52, 41, 0, 5]), ...limb([24, 34, 6, 6], [36, 34, 6, 6])];
  canvas.draw(sculpt(width, height, [{ ramp: WAX, balls: wax, rough: 0.12, glow: -0.1 }]).outline('ink'), 0, 0);
  const lid = isAwake ? 4 : 1;
  canvas.rect(22, 32, 5, lid, 'ink').rect(34, 32, 5, lid, 'ink').line(26, 41, 35, 41, 'ink');
  return isAwake ? canvas.rect(24, 33, 2, 2, 'sky3').rect(35, 33, 2, 2, 'sky3') : canvas;
};

/** The names of the drowned, one brass plate for each. */
const namePlates = (): Canvas => {
  const canvas = new Canvas(16, 16);
  for (const [x, y] of [[1, 2], [9, 2], [1, 7], [9, 7], [1, 12]] as const) canvas.rect(x, y, 6, 3, 'bark3').rect(x, y, 6, 1, 'fire4').rect(x + 1, y + 1, 4, 1, 'bark0');
  return canvas;
};

const seaChart = (): Canvas =>
  new Canvas(16, 16).box(0, 1, 16, 13, 'bark4', 'bark1').rect(2, 3, 6, 4, 'leaf2').rect(9, 9, 5, 3, 'leaf2').rect(4, 9, 3, 2, 'leaf2').line(8, 4, 12, 7, 'fire1').set(13, 4, 'fire1').set(12, 3, 'fire1').set(12, 5, 'fire1').set(11, 4, 'fire1');

// At sea ----------------------------------------------------------------------------

const reef = (): Canvas => {
  const canvas = sculpt(20, 20, [{ ramp: ROCK, balls: [...limb([5, 14, 0, 4.4], [9, 9, 0, 4.6]), ...limb([14, 14, 1, 4.4], [13, 11, 1, 3])], rough: 0.36 }]).outline('ink');
  return canvas.rect(1, 17, 18, 1, 'stone4').rect(3, 18, 14, 1, 'sky3').set(4, 6, 'stone4').set(8, 4, 'stone4');
};

const buoy = (): Canvas => new Canvas(16, 24).rect(7, 1, 2, 7, 'bark1').box(4, 6, 8, 5, 'fire2', 'ink').box(3, 10, 10, 9, 'fire2', 'ink').rect(4, 13, 8, 3, 'stone4').rect(5, 11, 1, 7, 'fire3').ellipse(8, 2, 2, 2, 'fire4').rect(1, 19, 14, 1, 'sky3').rect(3, 20, 10, 1, 'sky2');

/** A small landing stage, seen from far above. */
const landing = (): Canvas => new Canvas(16, 16).box(3, 0, 10, 14, 'bark2', 'bark0').rect(4, 3, 8, 1, 'bark0').rect(4, 7, 8, 1, 'bark0').rect(4, 11, 8, 1, 'bark0').rect(4, 1, 8, 1, 'bark3').rect(2, 14, 2, 2, 'bark0').rect(12, 14, 2, 2, 'bark0');

const farLighthouse = (): Canvas => {
  const canvas = new Canvas(34, 44);
  canvas.paint((x, y) => (Math.abs(y - 9) < 1 + Math.abs(x - 16) * 0.3 && dither(x, y) > 0.36 + Math.abs(x - 16) / 40 ? 'fire4' : null));
  const tower = new Canvas(34, 44).polygon([[12, 14], [21, 14], [24, 42], [9, 42]], 'stone3').rect(10, 20, 13, 5, 'fire1').rect(9, 31, 15, 5, 'fire1').rect(19, 15, 2, 27, 'stone1').rect(10, 12, 13, 2, 'stone1').rect(13, 6, 7, 6, 'fire4').polygon([[12, 6], [16, 1], [21, 6]], 'fire1').rect(15, 37, 3, 6, 'bark0');
  return canvas.draw(tower.outline('ink'), 0, 0);
};

/** Dunmarrow, seen from the sea: flat roofs, white domes, and one tree that has seen it all. */
const portFar = (): Canvas => {
  const canvas = new Canvas(80, 52);
  const block = (x: number, y: number, wide: number, tall: number): void => {
    canvas.rect(x, y, wide, tall, 'bark4').rect(x, y, wide, 1, 'stone4').rect(x + wide - 3, y + 1, 3, tall - 1, 'bark3');
    for (let px = x + 2; px < x + wide - 4; px += 5) canvas.rect(px, y + 4, 2, 3, 'bark1');
  };
  const dome = (x: number, y: number, r: number): void =>
    void canvas.paint((px, py, current) => (py <= y && Math.hypot(px + 0.5 - x, (py - y) * 1.1) < r ? (px > x + r * 0.3 ? 'sky2' : 'sky3') : current)).rect(x, y - r - 2, 1, 3, 'fire4');
  dome(40, 18, 11);
  block(27, 18, 26, 22);
  block(6, 26, 16, 14);
  block(58, 25, 17, 15);
  dome(66, 25, 6);
  dome(14, 26, 5);
  block(17, 31, 13, 10);
  block(50, 32, 12, 9);
  // A wall towards the sea, with a gate in it
  canvas.rect(1, 39, 78, 11, 'bark3').rect(1, 39, 78, 1, 'bark4').rect(1, 49, 78, 1, 'bark1');
  for (let x = 2; x < 78; x += 6) canvas.rect(x, 36, 3, 3, 'bark3').rect(x, 36, 3, 1, 'bark4');
  canvas.rect(36, 41, 8, 9, 'bark0').rect(37, 40, 6, 1, 'bark0');
  // The tree
  canvas.line(72, 24, 74, 10, 'bark2');
  for (const [dx, dy] of [[-7, 1], [-5, -3], [0, -4], [4, -3], [5, 1]] as const) canvas.line(74, 9, 74 + dx, 9 + dy, 'leaf2').line(74, 10, 74 + dx, 10 + dy, 'leaf1');
  return canvas.outline('ink');
};

const chapelFar = (): Canvas => {
  const canvas = new Canvas(30, 34).rect(4, 8, 14, 24, 'stone1').rect(4, 8, 2, 24, 'stone2').rect(18, 18, 8, 14, 'stone1').rect(16, 6, 2, 4, 'stone1').rect(4, 5, 3, 4, 'stone2').rect(24, 15, 2, 4, 'stone1');
  for (let y = 11; y < 32; y += 4) canvas.rect(5 + (y % 3), y, 5, 1, 'stone0').rect(15, y + 2, 8, 1, 'stone0');
  return canvas.rect(8, 21, 7, 11, 'ink').rect(9, 20, 5, 1, 'ink').rect(9, 11, 4, 5, 'sky0').outline('ink');
};

/** Everything that stands on the coast, by the name of its prop. */
export function buildCoastProps(): Record<string, Canvas> {
  const tavern = { width: 112, height: 96, wall: 38, walls: 'plaster', roof: SLATE_ROOF, door: 56, windows: [16, 34, 96], chimney: 22, sign: 'fish' } as const;
  const works = { width: 112, height: 92, wall: 36, walls: 'stone', roof: TAR_ROOF, door: 40, windows: [16, 82, 100], chimney: 84, sign: 'anvil' } as const;
  return {
    marram: marram(),
    shells: shells(),
    driftwood: driftwood(),
    boat: boat(),
    nets: nets(),
    'lobster-pot': lobsterPot(),
    bollard: bollard(),
    'rope-coil': ropeCoil(),
    'tide-pool': tidePool(false),
    'tide-pool-warm': tidePool(true),
    'boots-in-sand': bootsInSand(),
    oar: oar(),
    bottle: bottle(),
    cat: cat(),
    lighthouse: lighthouse(false),
    'lighthouse-lit': lighthouse(true),
    'ship-nameless': ship(false),
    'ship-homeward': ship(true),
    'harbour-inn': house(tavern),
    infirmary: house({ width: 112, height: 100, wall: 42, walls: 'stone', roof: SLATE_ROOF, door: 56, windows: [16, 34, 78, 96], chimney: 92, sign: 'lantern' }),
    chandlery: house(works),
    'harbour-office': house({ width: 80, height: 92, wall: 44, walls: 'plaster', roof: TAR_ROOF, door: 24, windows: [66], chimney: 62, sign: 'anchor' }),
    'harbour-house': house({ width: 80, height: 74, wall: 34, walls: 'plaster', roof: SLATE_ROOF, door: 40, windows: [16, 64], chimney: 62 }),
    'ruined-tower': ruinedTower(),
    'fallen-bell': fallenBell(),
    'gull-nest': gullNest(false),
    'gull-nest-ember': gullNest(true),
    'lamp-chain': chain(false),
    'lamp-chain-down': chain(true),
    'wax-wall': waxWall(),
    'wax-pool': waxPool(),
    'sea-rose': seaRose(true),
    'sea-rose-shut': seaRose(false),
    lamplight: lampPatch(),
    'great-lamp-shut': greatLamp('shut'),
    'great-lamp-false': greatLamp('false'),
    'great-lamp': greatLamp('true'),
    'oil-cask': oilCask(),
    'candle-shelf': candleShelf(),
    porthole: porthole(false),
    'porthole-day': porthole(true),
    stove: stove(true),
    'stove-cold': stove(false),
    'loose-boards': looseBoards(false),
    'loose-boards-glow': looseBoards(true),
    'tallow-heap': tallowHeap(false),
    'tallow-heap-awake': tallowHeap(true),
    'name-plates': namePlates(),
    'sea-chart': seaChart(),
    reef: reef(),
    buoy: buoy(),
    landing: landing(),
    'port-far': portFar(),
    'chapel-far': chapelFar(),
    'far-lighthouse': farLighthouse(),
  };
}
