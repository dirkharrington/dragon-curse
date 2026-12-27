import { Canvas, dither, noise } from './canvas';
import { eye } from './creatureKit';
import type { Colour, Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const SNOW: Ramp = ['sky1', 'sky2', 'sky3', 'stone3', 'stone4', 'stone4'];
const ICE: Ramp = ['sky0', 'sky1', 'sky2', 'sky3', 'stone4'];
const HIDE: Ramp = ['bark0', 'bark1', 'bark2', 'skin0', 'bark3'];
const WOLF: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'stone3', 'stone4'];
const TUSK: Ramp = ['bark3', 'bark4', 'stone4', 'stone4'];
const WING: Ramp = ['sky0', 'plum0', 'plum1', 'stone3', 'stone4'];

/** A walrus who has the right of way, and would like to have that in writing. */
const tusker = (): Canvas => {
  const canvas = sculpt(104, 74, [
    { ramp: HIDE, balls: [...limb([90, 58, 0, 7], [66, 48, 0, 17], [42, 38, 4, 21]), ...limb([92, 58, 0, 5], [101, 64, 2, 3])], rough: 0.24 },
    { ramp: HIDE, balls: [{ x: 30, y: 24, z: 14, r: 15 }], rough: 0.24 },
    { ramp: HIDE, balls: [...limb([44, 50, 18, 7], [32, 64, 22, 5], [22, 68, 24, 4]), ...limb([66, 56, 14, 6], [60, 67, 18, 4.4], [50, 70, 20, 3])], rough: 0.24 },
    { ramp: ['bark1', 'bark3', 'bark4', 'skin2'], balls: [{ x: 21, y: 32, z: 26, r: 6.4 }, { x: 33, y: 32, z: 26, r: 6.4 }], rough: 0.16 },
    { ramp: TUSK, balls: [...limb([20, 37, 30, 2.8], [17, 48, 32, 2], [18, 58, 32, 1]), ...limb([33, 37, 30, 2.8], [35, 48, 32, 2], [33, 59, 32, 1])] },
  ]).outline('ink');
  eye(canvas, 18, 17, 'fire4');
  eye(canvas, 33, 17, 'fire4');
  canvas.rect(16, 15, 6, 1, 'ink').rect(32, 15, 6, 1, 'ink').rect(25, 27, 4, 3, 'ink');
  for (const [x, y] of [[17, 31], [20, 34], [15, 34], [32, 31], [36, 33], [31, 35]] as const) canvas.set(x, y, 'bark0').line(x, y + 1, x < 27 ? x - 4 : x + 4, y + 3, 'stone4');
  // Snow that has given up falling off him
  return canvas.rect(48, 19, 11, 2, 'stone4').rect(52, 17, 6, 2, 'stone4').rect(68, 31, 9, 2, 'stone4');
};

/** A wolf with ice in its coat. When it shakes itself, it sounds like a drawer full of spoons. */
const rimeWolf = (): Canvas => {
  const leg = (x: number, z: number, step: number): Part['balls'] => limb([x, 38, z, 5], [x + step, 49, z, 3], [x + step - 2, 59, z + 1, 2.6]);
  const canvas = sculpt(88, 64, [
    { ramp: WOLF, balls: [...leg(38, -4, -3), ...leg(66, -4, 4)], rough: 0.3, glow: -0.16 },
    { ramp: WOLF, balls: [...limb([66, 33, 0, 9], [50, 32, 1, 10], [34, 30, 3, 11.5]), ...limb([70, 30, 0, 5], [79, 22, 0, 5], [84, 13, 0, 2.4])], rough: 0.34 },
    { ramp: WOLF, balls: [...leg(32, 7, 1), ...leg(62, 6, 2)], rough: 0.3 },
    { ramp: WOLF, balls: [...limb([30, 25, 9, 9], [22, 19, 12, 8]), ...limb([19, 21, 15, 5], [8, 25, 17, 3])], rough: 0.3 },
    { ramp: WOLF, balls: [...limb([25, 12, 11, 3], [28, 3, 11, 1]), ...limb([18, 11, 13, 3], [17, 2, 13, 1])], rough: 0.2 },
  ]);
  // Frozen along the back, in spikes
  for (const [x, y, tall] of [[30, 21, 9], [37, 21, 11], [44, 22, 10], [51, 23, 9], [58, 24, 8], [65, 25, 6]] as const) canvas.polygon([[x - 3, y], [x + 4, y - tall], [x + 4, y + 1]], 'sky3').line(x - 2, y, x + 4, y - tall, 'stone4');
  canvas.outline('ink');
  eye(canvas, 16, 15, 'sky3');
  return canvas.line(5, 28, 17, 29, 'ink').set(8, 29, 'stone4').set(11, 30, 'stone4').set(14, 30, 'stone4').rect(4, 22, 3, 2, 'ink');
};

/** A heap of snow that has been waiting for you since Tuesday. */
const snowdrift = (): Canvas => {
  const canvas = sculpt(86, 62, [
    { ramp: SNOW, balls: [...limb([12, 50, 0, 10], [30, 42, 4, 17], [48, 36, 6, 21], [66, 46, 2, 14], [76, 52, 0, 8])], rough: 0.12 },
    { ramp: SNOW, balls: limb([22, 42, 20, 6], [10, 34, 24, 5], [5, 25, 26, 4]), rough: 0.12 },
    { ramp: SNOW, balls: limb([68, 40, 18, 6], [79, 33, 22, 5], [82, 23, 24, 4]), rough: 0.12 },
  ]).outline('sky0');
  // Two holes, a mouth, and what it has picked up on the way
  canvas.ellipse(38, 31, 4, 5, 'sky0').ellipse(56, 31, 4, 5, 'sky0').rect(38, 30, 2, 3, 'fire4').rect(56, 30, 2, 3, 'fire4');
  canvas.paint((x, y, colour) => {
    const mouth = Math.hypot((x - 47) / 14, (y - 45) / (6 + Math.sin(x * 1.3) * 1.6));
    return mouth < 1 ? (mouth > 0.86 ? 'sky1' : 'ink') : colour;
  });
  canvas.line(52, 19, 60, 4, 'bark1').line(57, 11, 64, 9, 'bark1').rect(24, 21, 9, 3, 'fire1').rect(26, 17, 6, 4, 'fire1').rect(24, 24, 11, 1, 'stone4');
  for (const [x, y] of [[4, 21], [8, 20], [80, 18], [84, 19]] as const) canvas.line(x, y, x + (x < 40 ? -2 : 2), y - 6, 'bark1');
  return canvas;
};

/** It has lived in the ice for so long that the light goes straight through it. */
const paleMoth = (): Canvas => {
  const [width, height] = [86, 62] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const side = Math.abs(x + 0.5 - 43);
    const upper = Math.hypot((side - 21) / 20, (y - 20 + side * 0.2) / 15);
    const lower = Math.hypot((side - 14) / 13, (y - 42) / 14);
    const far = Math.min(upper, lower);
    if (far > 1) return null;
    const ring = Math.hypot(side - 24, (y - 17) * 1.1);
    if (ring < 3) return 'ink';
    if (ring < 5) return 'sky3';
    if (ring < 6.4) return 'plum0';
    if (far > 0.9) return 'stone4';
    if (Math.abs(Math.sin(Math.atan2(y - 28, side) * 9)) < 0.12) return 'plum1';
    return WING[Math.max(1, Math.min(4, Math.round(4.6 - far * 2.4 + (dither(x, y) - 0.5) * 1.1)))] as Colour;
  });
  const body = sculpt(width, height, [
    { ramp: SNOW, balls: limb([43, 20, 8, 6], [43, 32, 6, 5], [43, 48, 4, 3]), rough: 0.3 },
    { ramp: SNOW, balls: [{ x: 43, y: 14, z: 10, r: 6 }], rough: 0.3 },
  ]).outline('sky0');
  canvas.outline('sky0').draw(body, 0, 0);
  canvas.line(40, 9, 33, 1, 'sky0').line(46, 9, 53, 1, 'sky0').rect(31, 0, 3, 2, 'stone4').rect(52, 0, 3, 2, 'stone4');
  return canvas.rect(38, 12, 4, 4, 'ink').rect(45, 12, 4, 4, 'ink').set(39, 13, 'fire4').set(46, 13, 'fire4');
};

/** People hung it up for somebody who went in. It has gone in after them. */
const frostLantern = (): Canvas => {
  const [width, height] = [58, 82] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    // The cold that it gives off
    const far = Math.hypot((x - 29) / 28, (y - 46) / 34) + (noise(x >> 2, y >> 2, 1700) - 0.5) * 0.24;
    if (far > 1) return null;
    return dither(x, y) > far * 0.9 + 0.12 ? 'sky2' : null;
  });
  const lantern = new Canvas(width, height).box(17, 28, 25, 34, 'sky1', 'dusk').rect(14, 24, 31, 5, 'stone0').rect(14, 24, 31, 1, 'stone2').rect(14, 61, 31, 5, 'stone0').rect(14, 61, 31, 1, 'stone2').polygon([[19, 24], [29, 14], [40, 24]], 'stone1');
  lantern.ellipse(29, 48, 9, 12, 'sky2').ellipse(29, 50, 6.4, 9, 'sky3').ellipse(29, 53, 3.6, 5.4, 'stone4').rect(29, 28, 1, 33, 'stone0');
  lantern.rect(23, 42, 4, 5, 'ink').rect(33, 42, 4, 5, 'ink').line(24, 55, 29, 57, 'ink').line(29, 57, 35, 55, 'ink');
  lantern.line(29, 14, 29, 6, 'stone1').line(26, 4, 32, 4, 'stone1').line(25, 5, 25, 9, 'stone1').line(33, 5, 33, 9, 'stone1');
  // Icicles for feet
  for (const [x, long] of [[17, 9], [22, 13], [28, 15], [34, 12], [40, 8]] as const) lantern.polygon([[x - 2, 66], [x + 3, 66], [x, 66 + long]], 'sky3').line(x - 1, 66, x, 66 + long, 'stone4');
  return canvas.draw(lantern.outline('ink'), 0, 0);
};

/** It has carried hundreds of people up, very carefully. It has never carried anybody down. */
const bearer = (): Canvas => {
  const [width, height] = [96, 100] as const;
  const canvas = sculpt(width, height, [
    { ramp: ICE, balls: [...limb([38, 62, 0, 10], [32, 78, 2, 8], [30, 92, 3, 8]), ...limb([58, 62, 0, 10], [64, 78, 2, 8], [66, 92, 3, 8])], rough: 0.36 },
    { ramp: ICE, balls: [...limb([32, 38, 0, 15], [48, 36, 2, 17], [64, 38, 0, 15]), ...limb([44, 56, 1, 14], [54, 56, 1, 14])], rough: 0.36 },
    { ramp: ICE, balls: [{ x: 48, y: 16, z: 8, r: 9 }], rough: 0.3 },
    { ramp: ICE, balls: [...limb([20, 38, 6, 9], [13, 54, 14, 7], [24, 65, 20, 6.4], [36, 66, 23, 5]), ...limb([76, 38, 6, 9], [83, 54, 14, 7], [72, 65, 20, 6.4], [60, 66, 23, 5])], rough: 0.36 },
  ]);
  // Every block of it has edges
  canvas.paint((x, y, colour) => (colour === null ? null : (x * 2 + y * 3) % 29 === 0 ? 'stone4' : (x - y + 200) % 23 === 0 ? 'sky1' : colour)).outline('sky0');
  canvas.rect(42, 13, 4, 5, 'sky0').rect(51, 13, 4, 5, 'sky0').rect(43, 14, 2, 2, 'stone4').rect(52, 14, 2, 2, 'stone4').line(45, 22, 52, 22, 'sky0');
  // A blanket over its arms, folded once. It is always ready.
  canvas.rect(28, 58, 40, 12, 'fire1').rect(28, 58, 40, 2, 'fire3').rect(28, 68, 40, 2, 'fire0');
  for (let x = 30; x < 66; x += 6) canvas.rect(x, 61, 3, 5, 'fire2').set(x + 1, 63, 'fire4');
  return canvas.rect(28, 58, 1, 12, 'ink').rect(67, 58, 1, 12, 'ink').rect(28, 57, 40, 1, 'ink').rect(28, 70, 40, 1, 'ink');
};

/** She was the healer of Frostgate. One can still see it in the way she holds her hands. */
const isvarra = (): Canvas => {
  const [width, height] = [104, 118] as const;
  // Hair as white as breath, that moves although there is no wind
  const hair = new Canvas(width, height).paint((x, y) => {
    const down = (y - 8) / 74;
    if (down < 0 || down > 1) return null;
    const half = 11 + Math.sin(down * 2.7) * 19 + Math.sin(down * 9 + 1) * 2.4;
    const across = (x + 0.5 - 52 - Math.sin(down * 5) * 3) / half;
    if (Math.abs(across) > 1) return null;
    const strand = Math.sin(across * 15 + down * 7);
    if (strand > 0.86) return 'sky2';
    return strand < -0.5 ? 'stone3' : Math.abs(across) > 0.86 ? 'sky3' : 'stone4';
  });
  const robe = new Canvas(width, height).paint((x, y) => {
    const down = (y - 40) / 76;
    if (down < 0 || down > 1) return null;
    const half = 9.6 + down * 9 + down ** 3.2 * 28;
    const across = (x + 0.5 - 52) / half;
    if (Math.abs(across) > 1) return null;
    const fold = Math.sin(across * 11 + down * 2);
    const light = 0.66 - across * 0.3 + fold * 0.16 - down * 0.12 + (dither(x, y) - 0.5) * 0.16;
    // Towards the floor it is not cloth any more.
    if (down > 0.82) return (x * 3 + y * 2) % 13 === 0 ? 'stone4' : (['sky1', 'sky2', 'sky3', 'stone4'] as const)[Math.max(0, Math.min(3, Math.round(light * 3.4)))] as Colour;
    return (['dusk', 'sky0', 'sky1', 'sky2', 'sky3'] as const)[Math.max(0, Math.min(4, Math.round(light * 4)))] as Colour;
  });
  const PALE: Ramp = ['stone1', 'stone2', 'sky3', 'stone4', 'stone4'];
  const SLEEVE: Ramp = ['sky0', 'sky1', 'sky2', 'sky3', 'stone4'];
  const figure = sculpt(width, height, [
    { ramp: PALE, balls: limb([52, 34, 6, 3.6], [52, 42, 6, 3.6]) },
    { ramp: SLEEVE, balls: [...limb([42, 44, 8, 6.6], [31, 54, 12, 6], [20, 58, 16, 7.6]), ...limb([62, 44, 8, 6.6], [73, 54, 12, 6], [84, 58, 16, 7.6])], rough: 0.1 },
    { ramp: PALE, balls: [...limb([17, 57, 22, 3], [9, 53, 24, 2.6], [4, 48, 25, 1.4]), ...limb([9, 53, 24, 1.8], [3, 53, 25, 1.1]), ...limb([87, 57, 22, 3], [95, 53, 24, 2.6], [100, 48, 25, 1.4]), ...limb([95, 53, 24, 1.8], [101, 53, 25, 1.1])] },
  ]);
  const canvas = new Canvas(width, height).draw(hair, 0, 0).draw(robe, 0, 0).draw(figure, 0, 0);
  // A narrow face, evenly lit, as if there were no lamp anywhere that could throw a shadow
  canvas.paint((x, y, colour) => {
    const across = Math.abs(x + 0.5 - 52.5);
    const half = y < 27 ? 9 : 9 - (y - 27) * 0.72;
    if (y < 14 || y > 36 || across > half) return colour;
    if (across > half - 1.2) return 'stone2';
    return x > 57 || y > 33 ? 'stone3' : 'stone4';
  });
  // Hair over the forehead, and a crown that nobody put there
  canvas.paint((x, y, colour) => (Math.hypot((x - 52) / 10.4, (y - 21) / 9.4) < 1 && y < 20 - Math.abs(x - 52) * 0.1 + (Math.abs(x - 52) > 7 ? 9 : 0) ? ((x * 2 + y) % 9 === 0 ? 'stone3' : 'stone4') : colour));
  for (const [x, tall] of [[41, 7], [46, 11], [52, 15], [58, 11], [63, 7]] as const) canvas.polygon([[x - 2, 16], [x, 16 - tall], [x + 3, 16]], 'sky3').line(x, 16 - tall, x - 1, 15, 'stone4');
  canvas.outline('sky0');
  canvas.rect(46, 24, 4, 3, 'sky3').rect(55, 24, 4, 3, 'sky3').rect(47, 24, 2, 3, 'sky0').rect(56, 24, 2, 3, 'sky0').rect(46, 23, 4, 1, 'stone0').rect(55, 23, 4, 1, 'stone0');
  // Brows that go up in the middle. She is not angry. That is the worst of it.
  canvas.line(45, 21, 49, 19, 'stone1').line(56, 19, 60, 21, 'stone1').line(52, 26, 52, 29, 'stone2').rect(51, 32, 3, 1, 'plum1');
  // The apron of a healer, with a pocket for everything
  canvas.paint((x, y, colour) => {
    const half = 6 + (y - 50) * 0.17;
    if (y < 50 || y > 92 || Math.abs(x - 52) > half) return colour;
    if (y < 52 || Math.abs(x - 52) > half - 1) return 'stone2';
    return (y === 66 || y === 74) && Math.abs(x - 52) < 5 ? 'stone2' : noise(x >> 1, y >> 2, 1710) > 0.8 ? 'sky3' : 'stone4';
  });
  // The letter, over her heart, where it cannot fall off
  return canvas.rect(51, 53, 3, 9, 'fire2').rect(49, 53, 7, 2, 'fire3').rect(49, 60, 7, 2, 'fire3').rect(52, 55, 1, 5, 'fire4');
};

/** Whatever lives in the north, or was sent out by somebody who does. */
export function buildIceEnemies(): Record<string, Canvas> {
  return {
    tusker: tusker(),
    'rime-wolf': rimeWolf(),
    snowdrift: snowdrift(),
    'pale-moth': paleMoth(),
    'frost-lantern': frostLantern(),
    bearer: bearer(),
    isvarra: isvarra(),
  };
}
