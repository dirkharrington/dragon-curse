import { Canvas, insidePolygon, noise } from './canvas';
import type { Ramp } from './palette';
import { limb, sculpt, type Part } from './sculpt';

const HIDE: Ramp = ['ink', 'fire0', 'fire1', 'fire2', 'fire3'];
const FAR_HIDE: Ramp = ['ink', 'fire0', 'fire0', 'fire1'];
const BELLY: Ramp = ['bark1', 'bark2', 'bark3', 'bark4', 'fire4'];
const HORN: Ramp = ['bark0', 'bark2', 'bark4', 'stone4'];
const IRON: Ramp = ['ink', 'stone0', 'stone1', 'stone3'];

type Corner = readonly [number, number];

/** A leathery wing: skin stretched between a shoulder and the tips of its fingers. */
const wing = (
  canvas: Canvas,
  shoulder: Corner,
  wrist: Corner,
  tips: readonly Corner[],
  far: boolean,
): void => {
  const sail: Corner[] = [shoulder, wrist];
  tips.forEach((tip, index) => {
    sail.push(tip);
    const next = tips[index + 1] ?? shoulder;
    // The skin hangs in between two fingers.
    const sag = 0.24;
    const middle: Corner = [(tip[0] + next[0]) / 2, (tip[1] + next[1]) / 2];
    sail.push([middle[0] + (wrist[0] - middle[0]) * sag, middle[1] + (wrist[1] - middle[1]) * sag]);
  });
  canvas.paint((x, y, current) => {
    if (!insidePolygon(sail, x + 0.5, y + 0.5)) return current;
    const angle = Math.atan2(y - wrist[1], x - wrist[0]);
    const fold = Math.sin(angle * 13) * 0.5 + 0.5;
    const away = Math.hypot(x - wrist[0], y - wrist[1]) / 60;
    const shade = fold * 0.55 + away * 0.55 + (noise(x, y, 7) - 0.5) * 0.18;
    if (far) return shade > 0.75 ? 'fire0' : 'plum0';
    return shade > 0.86 ? 'fire2' : shade > 0.5 ? 'fire1' : 'fire0';
  });
  const bone = far ? 'fire0' : 'fire2';
  for (const tip of tips) {
    canvas.line(wrist[0], wrist[1], tip[0], tip[1], 'ink').line(wrist[0], wrist[1] - 1, tip[0], tip[1] - 1, bone);
  }
};

/** Cindermaw, the dragon. The iron collar holds the wizard's spell. */
export function cindermaw(): Canvas {
  const canvas = new Canvas(132, 112);
  const back = new Canvas(132, 112);
  wing(back, [68, 52], [50, 8], [[22, 14], [16, 34], [30, 50]], true);

  const claws = (x: number, y: number): Part => ({
    ramp: HORN,
    balls: [-5, -1, 3].flatMap((dx) => limb([x + dx, y, 24, 1.8], [x + dx - 2, y + 3, 26, 0.8])),
  });

  const body = sculpt(132, 112, [
    // Tail
    { ramp: HIDE, balls: limb([92, 82, -6, 13], [112, 92, -8, 9], [124, 84, -8, 6], [126, 68, -8, 4], [120, 58, -8, 2]), rough: 0.09 },
    { ramp: HORN, balls: [...limb([120, 58, -7, 2.6], [114, 50, -7, 0.8]), ...limb([121, 58, -7, 2.4], [125, 49, -7, 0.8])] },
    // Far legs
    { ramp: FAR_HIDE, balls: limb([62, 80, -14, 8], [54, 92, -14, 6], [56, 102, -12, 5], [50, 105, -10, 4]) },
    // Body
    { ramp: HIDE, balls: limb([58, 66, 0, 17], [72, 72, 0, 21], [92, 78, -2, 17]), rough: 0.09 },
    { ramp: BELLY, balls: limb([45, 58, 9, 9], [51, 72, 11, 11], [62, 84, 10, 11], [76, 90, 6, 9]), rough: 0.1 },
    // Neck and head
    { ramp: HIDE, balls: limb([58, 58, 4, 14], [48, 44, 6, 10.5], [44, 32, 8, 8.5], [40, 24, 12, 8]), rough: 0.09 },
    { ramp: BELLY, balls: limb([45, 54, 13, 7], [39, 42, 13, 5.4], [37, 34, 14, 4]), rough: 0.08 },
    { ramp: HIDE, balls: [...limb([40, 22, 14, 9], [30, 24, 18, 7], [18, 27, 18, 5], [13, 27, 18, 4]), ...limb([34, 17, 20, 4], [27, 19, 22, 3])], rough: 0.08, glow: 0.06 },
    { ramp: HIDE, balls: limb([36, 33, 12, 5], [26, 37, 12, 3.6], [17, 38, 12, 2.6]), rough: 0.12 },
    // Horns
    { ramp: HORN, balls: limb([43, 15, 17, 3.6], [54, 8, 15, 2.8], [66, 8, 13, 1]) },
    { ramp: HORN, balls: limb([38, 14, 8, 3], [46, 4, 6, 2], [55, 1, 4, 0.8]), glow: -0.2 },
    { ramp: HORN, balls: limb([46, 26, 18, 2.6], [54, 26, 18, 0.9]) },
    // Near legs
    { ramp: HIDE, balls: limb([92, 82, 12, 14], [98, 94, 14, 8], [92, 103, 16, 6], [84, 106, 18, 5]), rough: 0.08, glow: 0.04 },
    { ramp: HIDE, balls: limb([64, 72, 18, 9], [60, 86, 20, 7], [66, 97, 20, 5.6], [58, 105, 22, 5]), rough: 0.08, glow: 0.06 },
    claws(83, 106),
    claws(57, 105),
    // The collar
    { ramp: IRON, balls: Array.from({ length: 15 }, (_, index) => {
        const t = index / 14;
        return { x: 36 + t * 24, y: 47 + Math.sin(t * Math.PI) * 5 - t * 6, z: 22 + Math.sin(t * Math.PI) * 4, r: 2.9 };
      }) },
  ]);

  // Spines along the back
  const spine: readonly Corner[] = [[51, 27], [57, 38], [64, 47], [74, 53], [86, 58], [98, 64], [107, 74], [115, 80]];
  const spines = new Canvas(132, 112);
  spine.forEach(([x, y], index) => {
    const size = 7 - index * 0.45;
    spines.polygon([[x - 4, y + 5], [x + 5, y - size], [x + 5, y + 5]], 'bark3').line(x - 3, y + 3, x + 5, y - Math.round(size), 'bark4');
  });

  canvas.draw(back.outline('ink'), 0, 0).draw(spines.outline('ink'), 0, 0).draw(body.outline('ink'), 0, 0);

  // Belly plates
  canvas.paint((x, y, current) =>
    (current === 'bark3' || current === 'bark4' || current === 'fire4') &&
    x < 84 && y > 36 && !(y < 56 && x > 58) && (y * 2 - x + 200) % 9 === 0
      ? 'bark2'
      : current,
  );

  // Mouth, teeth, eye and nostril
  canvas.polygon([[14, 32], [33, 30], [34, 34], [18, 37]], 'fire0').line(20, 34, 32, 32, 'fire3').line(22, 35, 31, 33, 'fire4');
  for (const x of [14, 18, 22, 26, 30]) canvas.rect(x, 31, 2, 2, 'stone4').set(x, 33, 'stone4');
  for (const x of [19, 23, 27]) canvas.rect(x, 35, 1, 2, 'stone4');
  canvas.rect(28, 20, 5, 3, 'ink').rect(29, 20, 3, 2, 'fire4').set(30, 21, 'ink').line(26, 18, 34, 19, 'ink');
  canvas.rect(13, 25, 2, 1, 'ink').set(15, 24, 'ink');
  // The rune on the collar
  canvas.box(43, 47, 8, 8, 'plum1', 'ink').rect(45, 49, 4, 4, 'plum2').set(46, 50, 'stone4').set(47, 51, 'stone4');

  const front = new Canvas(132, 112);
  wing(front, [70, 64], [90, 14], [[126, 6], [130, 28], [124, 46], [104, 58]], false);
  const arm = sculpt(132, 112, [
    { ramp: HIDE, balls: limb([70, 64, 0, 5], [80, 44, 2, 3.6], [90, 14, 2, 2.4]), rough: 0.05, glow: 0 },
    { ramp: HORN, balls: limb([90, 14, 3, 2.4], [86, 5, 3, 0.8]) },
  ]);
  return canvas.draw(front.outline('ink'), 0, 0).draw(arm.outline('ink'), 0, 0);
}

/** Every boss, by name. */
export function buildBosses(): Record<string, Canvas> {
  return { cindermaw: cindermaw() };
}
