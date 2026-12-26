import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';
import { smaller } from './creatureKit';
import { limb, sculpt } from './sculpt';
import { sphinx } from './templeEnemies';

const PALE: Ramp = ['bark0', 'bark1', 'bark2', 'bark3', 'bark4', 'stone4'];
const GOLD: Ramp = ['bark0', 'bark1', 'bark2', 'fire3', 'fire4', 'stone4'];

/** Whether a grain of light hangs in the air there, given how far it is from the middle of the beam. */
const isLit = (across: number, half: number, x: number, y: number): boolean => across < half * 0.45 || dither(x, y) > across / half;

/** A piece of a beam of light, as wide as a hand, and quite straight. */
const beam = (isAcross: boolean): Canvas =>
  new Canvas(16, 16).paint((x, y) => {
    const across = Math.abs((isAcross ? y : x) - 7.5);
    if (across > 5 || !isLit(across, 5, x, y)) return null;
    return across < 1.6 ? 'stone4' : 'fire4';
  });

/** Where the light comes down through the roof, and nobody has mended it for two thousand years. Luckily. */
const sunShaft = (): Canvas =>
  new Canvas(40, 74).paint((x, y) => {
    const spot = Math.hypot((x - 19.5) / 19, (y - 62) / 10);
    if (spot < 1) return spot < 0.55 ? 'stone4' : dither(x, y) > (spot - 0.55) * 1.7 ? 'fire4' : null;
    const half = 7 + y * 0.18;
    const across = Math.abs(x - 19.5);
    if (y > 62 || across > half || (x + y * 3) % 3 !== 0) return null;
    return isLit(across, half, x, y) ? 'fire4' : null;
  });

/** A disc of gold in a frame, on a pin. It turns if one leans on it, and squeaks as if it had been waiting. */
const mirror = (isTurned: boolean, isLitUp: boolean): Canvas => {
  const canvas = new Canvas(22, 34).rect(9, 22, 4, 8, 'bark2').rect(9, 22, 1, 8, 'bark4').rect(4, 30, 14, 3, 'bark2').rect(4, 30, 14, 1, 'bark4');
  canvas.paint((x, y, current) => {
    const [across, up] = [x - 10.5, y - 12];
    const lean = isTurned ? across - up * 0.18 : across + up * 0.18;
    const far = Math.hypot(lean / 0.72, up);
    if (far > 11.5) return current;
    if (far > 9.4) return up < 0 ? 'fire3' : 'bark2';
    const glint = isTurned ? across + up : across - up;
    if (Math.abs(glint) < 1.6) return 'stone4';
    if (isLitUp) return Math.abs(glint) < 6 ? 'fire4' : 'fire3';
    return Math.abs(glint) < 4 ? 'stone3' : 'stone2';
  });
  return canvas.outline('ink');
};

/** A hole with a golden rim. It goes down, and that is all that anybody has ever found out about it. */
const lightWell = (): Canvas => new Canvas(16, 16).ellipse(7.5, 8, 7.4, 6.4, 'bark1').ellipse(7.5, 8, 6.6, 5.6, 'fire3').ellipse(7.5, 7.6, 6.4, 5.2, 'fire4').ellipse(7.5, 8, 5, 4, 'ink').rect(5, 10, 5, 1, 'bark0');

/** A door with a sun on it. Dark, it is only a wall with ideas. */
const sunDoor = (): Canvas => {
  const canvas = new Canvas(16, 32).rect(0, 0, 16, 32, 'bark2').rect(0, 0, 16, 1, 'ink').rect(0, 1, 2, 30, 'bark4').rect(14, 1, 2, 30, 'bark1').rect(0, 30, 16, 2, 'ink').rect(7, 2, 1, 28, 'bark0');
  canvas.ellipse(7.5, 13, 5, 5, 'bark1').ellipse(7.5, 13, 3.4, 3.4, 'fire1');
  for (let ray = 0; ray < 8; ray += 1) canvas.line(Math.round(7.5 + Math.cos(ray * 0.785) * 5), Math.round(13 + Math.sin(ray * 0.785) * 5), Math.round(7.5 + Math.cos(ray * 0.785) * 7), Math.round(13 + Math.sin(ray * 0.785) * 7), 'bark1');
  return canvas;
};

/** What is left of the door once the sun has asked nicely. */
const openDoor = (glow: Colour): Canvas => new Canvas(16, 32).rect(0, 0, 2, 32, 'bark4').rect(14, 0, 2, 32, 'bark1').rect(0, 0, 16, 2, 'bark2').rect(7, 0, 2, 1, glow).rect(2, 0, 1, 32, 'ink').rect(13, 0, 1, 32, 'ink').rect(3, 2, 10, 1, 'ink');

/** A stone eye in the wall that waits for the light. */
const sunStone = (isOpen: boolean): Canvas => {
  const canvas = new Canvas(16, 16).ellipse(7.5, 8, 7, 6, 'ink').ellipse(7.5, 8, 6, 5, isOpen ? 'fire3' : 'bark2').ellipse(7.5, 8, 3.6, 3.6, isOpen ? 'fire4' : 'bark0');
  return isOpen ? canvas.ellipse(7.5, 8, 1.8, 1.8, 'stone4').set(1, 1, 'fire4').set(14, 1, 'fire4').set(1, 14, 'fire4').set(14, 14, 'fire4') : canvas.set(6, 7, 'stone1');
};

/** The door that nobody has written about. There is a moon on it, and it does not care for light at all. */
const moonDoor = (isOpen: boolean): Canvas => {
  if (isOpen) return openDoor('sky3');
  const canvas = new Canvas(16, 32).rect(0, 0, 16, 32, 'bark3').rect(0, 0, 16, 1, 'ink').rect(0, 30, 16, 2, 'ink').rect(0, 15, 16, 1, 'bark1');
  return canvas.ellipse(7.5, 9, 4, 4, 'sky1').ellipse(9.5, 8, 3.4, 3.4, 'bark3').set(4, 20, 'sky1').set(11, 22, 'sky1').set(7, 25, 'sky1');
};

const pillar = (isBroken: boolean): Canvas => {
  const height = isBroken ? 30 : 52;
  const canvas = new Canvas(20, height).paint((x, y) => {
    const across = Math.abs(x - 9.5);
    if (y > height - 6) return across < 9 ? (y === height - 5 ? 'bark4' : 'bark2') : null;
    if (isBroken && y < 6 + Math.round(noise(x >> 1, 0, 1120) * 6)) return null;
    if (!isBroken && y < 8) return across < 9 ? (y < 2 ? 'fire4' : y < 5 ? ((x >> 1) % 2 === 0 ? 'sky1' : 'sky2') : 'bark4') : null;
    if (across > 6.5) return null;
    if ((y + 4) % 14 === 0) return 'bark1';
    return x < 6 ? 'bark4' : x > 13 ? 'bark1' : x % 3 === 0 ? 'bark2' : 'bark3';
  });
  return canvas.outline('ink');
};

/** A jackal with its paws together. It has been about to stand up since before there were kings. */
const jackal = (): Canvas => {
  const canvas = sculpt(24, 38, [
    { ramp: PALE, balls: [...limb([12, 27, 0, 7], [11, 17, 2, 5]), ...limb([8, 22, 5, 2], [7, 33, 6, 1.9]), ...limb([15, 22, 5, 2], [15, 33, 6, 1.9]), { x: 10.5, y: 10, z: 6, r: 4.4 }, ...limb([10, 12, 9, 2.6], [8.5, 15, 11, 1.6])] },
    { ramp: PALE, balls: [...limb([7, 7, 6, 1.6], [5, 1.6, 6, 0.8]), ...limb([14, 7, 6, 1.6], [16, 1.6, 6, 0.8])] },
  ]);
  canvas.rect(3, 34, 18, 4, 'bark2').rect(3, 34, 18, 1, 'bark4').rect(6, 17, 10, 2, 'sky1').rect(6, 19, 10, 1, 'fire4').outline('ink');
  return canvas.rect(7, 9, 2, 1, 'fire4').rect(12, 9, 2, 1, 'fire4');
};

/** Lines of small pictures. Somebody cut them so deep that they would still be there for you. */
const inscription = (seed: number): Canvas => {
  const canvas = new Canvas(16, 26).rect(0, 2, 16, 22, 'bark4').rect(0, 2, 16, 1, 'stone4').rect(0, 23, 16, 1, 'bark1');
  const signs = [['#.#', '.#.', '.#.'], ['###', '#.#', '..#'], ['.#.', '#.#', '.#.'], ['#..', '##.', '###'], ['.##', '#..', '.##'], ['###', '...', '###']];
  for (let row = 0; row < 4; row += 1) for (let column = 0; column < 3; column += 1) canvas.letters(signs[Math.floor(noise(column, row, 1130 + seed) * 6)] as string[], { '#': (row + column + seed) % 4 === 0 ? 'fire1' : 'sky0' }, 2 + column * 5, 5 + row * 4 + (row >> 1));
  return canvas;
};

/** A sundial. The shadow on it says ten past four, and there is no sun. */
const sundial = (isWarm: boolean): Canvas => {
  const canvas = new Canvas(32, 28).rect(12, 16, 8, 9, 'bark2').rect(12, 16, 2, 9, 'bark4').rect(8, 25, 16, 3, 'bark2').rect(8, 25, 16, 1, 'bark4').ellipse(16, 12, 14, 7, 'bark1').ellipse(16, 11, 14, 7, 'bark4').ellipse(16, 11, 11.4, 5, 'stone4');
  for (let hour = 0; hour < 12; hour += 1) canvas.set(Math.round(16 + Math.cos(hour * 0.524) * 12.4), Math.round(11 + Math.sin(hour * 0.524) * 5.8), 'bark0');
  canvas.polygon([[15, 11], [17, 11], [16, 2]], 'fire3').line(16, 2, 16, 10, 'fire4');
  if (isWarm) canvas.line(17, 11, 25, 13, 'bark1').line(17, 12, 25, 14, 'bark1').rect(15, 20, 3, 2, 'fire3');
  return canvas.outline('ink');
};

/** A box as long as a person. The lid is painted with whoever is inside, on a good day. */
const coffin = (): Canvas => {
  const canvas = new Canvas(20, 40).box(1, 2, 18, 36, 'fire3', 'bark1').rect(2, 3, 16, 1, 'fire4').ellipse(9.5, 10, 6, 6, 'sky1').ellipse(9.5, 10, 4, 5, 'skin1').rect(7, 9, 2, 1, 'ink').rect(11, 9, 2, 1, 'ink').rect(8, 12, 4, 1, 'fire1');
  for (let y = 18; y < 36; y += 4) canvas.rect(3, y, 14, 2, y % 8 === 2 ? 'sky1' : 'fire1').rect(8, y - 1, 4, 3, 'fire4');
  return canvas.outline('ink');
};

/** An anvil cut from one block, on a step. Round it the floor is black, and on it there is not one mark. */
const noonAnvil = (isShining: boolean): Canvas => {
  const canvas = new Canvas(46, 38);
  if (isShining) canvas.paint((x, y) => (Math.hypot((x - 22.5) / 1.4, y - 16) < 16 && dither(x, y) > 0.2 + Math.hypot((x - 22.5) / 1.4, y - 16) / 20 ? 'fire4' : null));
  const ramp: Ramp = isShining ? GOLD : PALE;
  canvas.draw(
    sculpt(46, 38, [{ ramp, balls: [...limb([12, 13, 0, 4], [34, 13, 0, 5]), ...limb([12, 13, 0, 3.6], [3, 11, 0, 1.4]), ...limb([23, 16, 0, 5], [23, 26, 0, 5.4])] }]).outline('ink'), 0, 0,
  );
  canvas.box(8, 28, 30, 8, 'bark3', 'ink').rect(9, 29, 28, 1, 'bark4');
  return isShining ? canvas.rect(13, 8, 22, 2, 'stone4') : canvas;
};

/** Soot, in a ring. Whatever breathed here breathed all the way round, and stopped at the same line. */
const soot = (): Canvas =>
  new Canvas(96, 72).paint((x, y) => {
    const far = Math.hypot((x - 47.5) / 48, (y - 35.5) / 36) + (noise(x >> 2, y >> 2, 1140) - 0.5) * 0.16;
    const near = Math.hypot((x - 47.5) / 48, (y - 35.5) / 36);
    if (near < 0.52 || far > 1) return null;
    return dither(x, y) > (far - 0.6) * 2 ? 'bark0' : dither(x, y) > (far - 0.75) * 3.4 ? 'bark1' : null;
  });

/** The gate of Qasr: two walls that lean on each other, and a door that goes down and not in. */
const qasrGate = (): Canvas => {
  const [width, height] = [112, 88] as const;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const middle = Math.abs(x + 0.5 - width / 2);
    const isTower = middle > 16 && middle < 54 - (height - y) * 0.1 && y > 6;
    const isLintel = middle <= 16 && y > 28 && y < 46;
    if (!isTower && !isLintel) return null;
    if (y > 72 + noise(x >> 3, 0, 1150) * 10) return dither(x, y) > 0.5 ? 'bark4' : 'skin2';
    const joint = y % 11 === 10 || (x + Math.floor(y / 11) * 7) % 16 === 0;
    if (y < 12 && isTower) return y === 7 ? 'fire4' : (x >> 2) % 2 === 0 ? 'sky1' : 'sky2';
    if (joint) return 'bark1';
    if (x > width / 2 ? middle > 40 : middle < 22) return 'bark2';
    return noise(x >> 2, y >> 2, 1151) > 0.86 ? 'bark2' : middle > 44 ? 'bark4' : 'bark3';
  });
  // The sun over the door, and the people who came to see it
  canvas.ellipse(56, 37, 7, 7, 'fire1').ellipse(56, 37, 5, 5, 'fire4').rect(41, 36, 7, 2, 'sky2').rect(64, 36, 7, 2, 'sky2');
  for (const side of [22, 80]) for (let row = 0; row < 2; row += 1) canvas.ellipse(side + 5, 24 + row * 22, 3, 3, 'fire1').rect(side + 2, 27 + row * 22, 7, 11, 'fire1').rect(side + 9, 28 + row * 22, 6, 2, 'fire1').rect(side + 3, 30 + row * 22, 5, 2, 'fire4');
  canvas.rect(40, 46, 32, 42, 'ink');
  for (let step = 0; step < 5; step += 1) canvas.rect(42 + step, 84 - step * 6, 28 - step * 2, 3, (['bark3', 'bark2', 'bark1', 'bark0', 'dusk'] as const)[step] as Colour);
  return canvas.outline('ink');
};

/** Everything that stands in the Sunken Temple of Qasr. */
export function buildTempleProps(): Record<string, Canvas> {
  return {
    'beam-across': beam(true),
    'beam-down': beam(false),
    'sun-shaft': sunShaft(),
    mirror: mirror(false, false),
    'mirror-turned': mirror(true, false),
    'mirror-lit': mirror(false, true),
    'mirror-turned-lit': mirror(true, true),
    'light-well': lightWell(),
    'sun-door': sunDoor(),
    'sun-door-open': openDoor('fire4'),
    'sun-stone': sunStone(false),
    'sun-stone-lit': sunStone(true),
    'moon-door': moonDoor(false),
    'moon-door-open': moonDoor(true),
    'temple-pillar': pillar(false),
    'temple-pillar-broken': pillar(true),
    jackal: jackal(),
    ...Object.fromEntries([0, 1, 2, 3].map((seed) => [`inscription-${seed}`, inscription(seed)])),
    sundial: sundial(false),
    'sundial-shadow': sundial(true),
    'painted-coffin': coffin(),
    'noon-anvil': noonAnvil(false),
    'noon-anvil-bright': noonAnvil(true),
    soot: soot(),
    'qasr-gate': qasrGate(),
    'sphinx-awake': smaller(sphinx(true), 0.62),
    'sphinx-asleep': smaller(sphinx(false), 0.62),
  };
}
