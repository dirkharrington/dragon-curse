import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

const { width, height } = VIEW;
const SOOT: Ramp = ['ink', 'dusk', 'stone0', 'stone1', 'bark3'];
const WARM: Ramp = ['ink', 'bark0', 'bark1', 'bark2', 'fire2', 'fire3'];

/** The First Forge, without its fire, and with it. */
const forge = (isLit: boolean): Canvas => {
  const lights = isLit ? ([[192, 62, 190, 0.86]] as const) : ([[70, 40, 90, 0.34], [310, 46, 90, 0.34]] as const);
  const ramp = isLit ? WARM : SOOT;
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = (isLit ? 0.1 : 0.22) + lit(x, y, lights);
    if (y >= FLOOR) {
      const [u, v] = onFloor(x, y);
      const isJoint = Math.abs(v / 3 - Math.round(v / 3)) < 0.05 || Math.abs((u + (Math.round(v / 3) % 2) * 3) / 6 - Math.round((u + (Math.round(v / 3) % 2) * 3) / 6)) < 0.02;
      return shade(ramp, light * 0.86 + (noise(Math.floor(u / 6), Math.floor(v / 3), 3700) - 0.5) * 0.12 - (isJoint ? 0.22 : 0), x, y);
    }
    const row = Math.floor(y / 15);
    const isJoint = y % 15 === 14 || (x + (row % 2) * 17) % 34 === 0;
    const isBand = y > 44 && y < 51;
    if (isBand) return (x + 6) % 17 < 3 && y > 45 && y < 50 ? (light > 0.5 ? 'fire4' : 'bark3') : light > 0.5 ? 'bark3' : 'bark1';
    return shade(ramp, light * 0.8 + (noise(Math.floor((x + (row % 2) * 17) / 34), row, 3701) - 0.5) * 0.14 - (isJoint ? 0.24 : 0) + (smooth(x / 5, y / 4, 3702) - 0.5) * 0.1, x, y);
  });
  // The hood of the great hearth, and its mouth
  canvas.paint((x, y, colour) => {
    const across = Math.abs(x + 0.5 - 192);
    if (y < 40 && across < 44 + y * 0.9) return shade(isLit ? WARM : SOOT, 0.34 + (across > 40 + y * 0.9 ? 0.24 : 0) - y * 0.003, x, y);
    if (y >= 40 && y < FLOOR + 4 && across < 88) {
      if (across < 70 && y > 46 && y < FLOOR) {
        if (!isLit) return noise(x >> 2, y >> 1, 3703) > 0.94 ? 'dusk' : 'ink';
        const flame = FLOOR - (24 + Math.sin(x * 0.16) * 6 + Math.sin(x * 0.07 + 2) * 8 + noise(x >> 1, 1, 3704) * 6) * (1.2 - across / 90);
        if (y < flame) return dither(x, y) > 0.72 ? 'fire1' : 'fire0';
        return y < flame + 5 ? 'fire2' : y < flame + 14 ? 'fire3' : 'fire4';
      }
      return shade(isLit ? WARM : SOOT, 0.46 - (y % 9 === 8 || (x + (Math.floor(y / 9) % 2) * 8) % 16 === 0 ? 0.3 : 0), x, y);
    }
    return colour;
  });
  // Chains, and hammers in a row, too large for anybody else
  for (const [x, long] of [[36, 34], [58, 28], [330, 30], [352, 36]] as const) canvas.rect(x, 0, 2, long, 'ink').rect(x, 0, 1, long, 'stone1').box(x - 8, long, 18, 9, 'stone1', 'ink').rect(x - 7, long + 1, 16, 2, isLit ? 'fire3' : 'stone2');
  return canvas;
};

/** The cellar of the Spire. Coats hang there in rows, as far as anybody can see, and none of them is hanging still. */
const coats = (): Canvas => {
  const canvas = new Canvas(width, height).paint((x, y) => {
    if (y < FLOOR) return y < 3 ? 'dusk' : noise(x >> 2, y >> 2, 3710) > 0.95 ? 'dusk' : 'ink';
    const [u, v] = onFloor(x, y);
    const isJoint = Math.abs(u / 5 - Math.round(u / 5)) < 0.03;
    return shade(['ink', 'ink', 'dusk', 'plum0'], 0.2 + lit(x, y, [[192, 150, 150, 0.6]]) - (isJoint ? 0.24 : 0) + (smooth(u / 2, v / 2, 3711) - 0.5) * 0.12, x, y);
  });
  const cloth = [['dusk', 'plum0'], ['ink', 'sky0'], ['ink', 'fire0'], ['ink', 'leaf0'], ['dusk', 'bark0']] as const;
  for (const [row, { y, wide, gap }] of ([{ y: 16, wide: 9, gap: 13 }, { y: 10, wide: 15, gap: 22 }, { y: 2, wide: 26, gap: 38 }] as const).entries()) {
    canvas.rect(0, y, width, 1 + row, row === 0 ? 'dusk' : 'bark0');
    for (let at = -1; at * gap < width; at += 1) {
      const x = at * gap + (row % 2) * (gap >> 1);
      const [dark, light] = cloth[Math.floor(noise(at, row, 3712) * 5)] as readonly [Colour, Colour];
      const long = wide * 3.2 + noise(at, row, 3713) * wide * 0.6;
      // Those in the middle have drawn aside
      if (row === 2 && Math.abs(x + wide / 2 - width / 2) < 90) continue;
      const lean = (noise(at, row, 3714) - 0.5) * wide * 0.4;
      canvas.polygon([[x + wide * 0.2, y + 2], [x + wide * 0.8, y + 2], [x + wide + lean, y + long], [x + lean, y + long]], dark);
      canvas.polygon([[x + wide * 0.24, y + 3], [x + wide * 0.46, y + 3], [x + wide * 0.4 + lean, y + long - 1], [x + wide * 0.1 + lean, y + long - 1]], light);
      canvas.box(Math.round(x + wide * 0.6), Math.round(y + long * 0.3), 3 + row * 2, 3 + row, 'stone2', 'ink');
    }
  }
  return canvas;
};

/** Where the last two secrets are fought for. */
export function buildForgeBackdrops(): Record<string, Canvas> {
  return { 'cold-forge': forge(false), 'first-forge': forge(true), coats: coats() };
}
