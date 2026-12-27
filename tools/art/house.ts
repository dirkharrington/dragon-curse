import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

/** What a house looks like. */
export interface House {
  readonly width: number;
  /** Height of the part that stands on solid squares, and of everything. */
  readonly height: number;
  readonly wall: number;
  readonly walls: 'plaster' | 'stone' | 'logs';
  readonly roof: Ramp;
  readonly door: number;
  readonly windows: readonly number[];
  readonly chimney: number;
  readonly sign?: Sign;
  /** Rows of windows above the door. */
  readonly floors?: number;
}

type Sign = 'anvil' | 'kettle' | 'shield' | 'flask' | 'lion' | 'flame' | 'bed' | 'blank' | 'fish' | 'anchor' | 'lantern';

/** The picture on the board next to a door. */
const signOf = (canvas: Canvas, sign: Sign, x: number, y: number): void => {
  switch (sign) {
    case 'blank':
      // Whatever was painted here has run off the wood.
      canvas.rect(x - 4, y + 5, 3, 1, 'bark2').rect(x + 1, y + 8, 4, 1, 'bark2').set(x + 3, y + 11, 'bark2');
      break;
    case 'bed':
      canvas.rect(x - 5, y + 3, 1, 8, 'bark0').rect(x + 4, y + 6, 1, 5, 'bark0').rect(x - 5, y + 7, 10, 2, 'sky1');
      canvas.rect(x - 4, y + 5, 3, 2, 'stone4').rect(x - 1, y + 6, 5, 1, 'sky2');
      break;
    case 'fish':
      canvas.ellipse(x - 1, y + 7, 4, 2.4, 'sky2').polygon([[x + 2, y + 7], [x + 5, y + 4], [x + 5, y + 10]], 'sky2').rect(x - 4, y + 6, 3, 1, 'sky3').set(x - 3, y + 7, 'ink');
      break;
    case 'anchor':
      canvas.rect(x - 1, y + 3, 2, 8, 'stone0').rect(x - 3, y + 5, 6, 1, 'stone0').line(x - 4, y + 8, x - 1, y + 11, 'stone0').line(x + 4, y + 8, x + 1, y + 11, 'stone0').set(x - 1, y + 2, 'stone0').set(x, y + 2, 'stone0');
      break;
    case 'lantern':
      canvas.rect(x - 1, y + 2, 2, 2, 'bark0').box(x - 3, y + 4, 6, 7, 'fire4', 'bark0').rect(x - 1, y + 6, 2, 3, 'fire2');
      break;
    case 'anvil':
      canvas.rect(x - 5, y + 4, 10, 2, 'stone0').rect(x - 2, y + 6, 4, 3, 'stone0').rect(x - 4, y + 9, 8, 2, 'stone0');
      break;
    case 'kettle':
      canvas.ellipse(x, y + 7, 4, 3.4, 'fire1').rect(x - 1, y + 2, 2, 2, 'fire1').line(x + 3, y + 6, x + 6, y + 4, 'fire1');
      canvas.set(x - 2, y + 5, 'fire3').set(x - 2, y + 6, 'fire3');
      break;
    case 'shield':
      canvas.polygon([[x - 4, y + 3], [x + 4, y + 3], [x + 4, y + 7], [x, y + 12], [x - 4, y + 7]], 'sky1');
      canvas.rect(x - 1, y + 3, 2, 7, 'stone4').rect(x - 4, y + 5, 8, 1, 'stone4');
      break;
    case 'flask':
      canvas.rect(x - 1, y + 2, 2, 4, 'stone2').ellipse(x, y + 8, 3.6, 3, 'leaf1').rect(x - 2, y + 7, 2, 2, 'leaf4');
      break;
    case 'lion':
      canvas.ellipse(x, y + 7, 4.4, 4, 'fire1').ellipse(x, y + 7, 2.6, 2.6, 'fire4').set(x - 1, y + 6, 'ink').set(x + 1, y + 6, 'ink');
      break;
    case 'flame':
      canvas.ellipse(x, y + 8, 3, 3, 'fire2').polygon([[x - 2, y + 8], [x + 1, y + 1], [x + 3, y + 8]], 'fire2').rect(x - 1, y + 7, 2, 3, 'fire4');
      break;
  }
};

/** Draws a house from the front, with a sloping roof seen from above. */
export const house = (plan: House): Canvas => {
  const { width, height, wall } = plan;
  const canvas = new Canvas(width, height);
  const wallTop = height - wall;

  // Walls
  canvas.paint((x, y, current) => {
    if (y < wallTop || x < 3 || x > width - 4) return current;
    const row = y - wallTop;
    if (row < 4) return row < 2 ? 'bark0' : plan.walls === 'stone' ? 'stone0' : 'bark2';
    const foot = height - 1 - y;
    if (plan.walls === 'logs' && foot >= 4) {
      // Round trunks, one on top of the other, with moss in between
      const log = foot % 6;
      const isEnd = x < 7 || x > width - 8;
      if (log === 0) return 'bark0';
      if (isEnd) return log === 3 ? 'bark4' : 'bark3';
      return log === 5 ? 'bark3' : log === 1 ? 'bark1' : noise(x >> 3, foot, 93) > 0.72 ? 'bark1' : 'bark2';
    }
    if (plan.walls !== 'plaster' || foot < 6) {
      const course = y >> 2;
      const joint = y % 4 === 3 || (x + course * 5) % 9 === 0;
      const grain = noise(x >> 2, course, 90);
      return joint ? 'stone0' : grain > 0.72 ? 'stone2' : y % 4 === 0 ? 'stone2' : 'stone1';
    }
    const beam = x < 6 || x > width - 7 || Math.abs(x - width / 2) < 1.5 || foot < 8;
    if (beam) return foot === 7 || x === 3 || x === width - 7 ? 'bark2' : 'bark1';
    return dither(x, y) > 0.86 && noise(x >> 1, y >> 1, 91) > 0.45 ? 'bark3' : 'bark4';
  });

  // Windows
  const floors = plan.floors ?? 1;
  const panes = Array.from({ length: floors }, (_, floor) => wallTop + 9 + floor * 26).flatMap((y, floor) =>
    // Upper floors have a window above the door as well.
    [...plan.windows, ...(floor < floors - 1 ? [plan.door] : [])].map((x) => [x, y] as const),
  );
  for (const [x, y] of panes) {
    canvas.box(x - 6, y, 12, 13, 'bark1', 'bark0').box(x - 5, y + 1, 10, 11, 'fire4', 'bark2');
    canvas.rect(x - 4, y + 2, 8, 3, 'fire3').rect(x, y + 2, 1, 9, 'bark1').rect(x - 4, y + 6, 8, 1, 'bark1');
    canvas.rect(x - 6, y + 13, 12, 2, 'bark3').rect(x - 6, y + 15, 12, 1, 'bark0');
  }

  // Door, with the shadow of its frame
  const doorTop = height - 23;
  canvas.rect(plan.door - 8, doorTop - 2, 16, 25, 'bark0').rect(plan.door - 7, doorTop - 1, 14, 24, 'bark2');
  canvas.rect(plan.door - 5, doorTop + 1, 10, 22, 'bark0').rect(plan.door - 5, doorTop + 2, 9, 21, 'bark1');
  for (const x of [-3, 0, 3]) canvas.rect(plan.door + x, doorTop + 2, 1, 21, 'bark0');
  canvas.rect(plan.door + 2, doorTop + 12, 2, 2, 'fire4');

  // Roof: rows of shingles, lighter towards the ridge
  const roofBottom = wallTop + 3;
  canvas.paint((x, y, current) => {
    if (y < 8 || y > roofBottom) return current;
    const slope = Math.max(0, 5 - (y - 8) * 0.35);
    if (x < slope || x > width - 1 - slope) return current;
    const row = Math.floor((y - 8) / 5);
    const inRow = (y - 8) % 5;
    const shingle = (x + (row % 2) * 4) % 8;
    const level = 1 - (y - 8) / (roofBottom - 8);
    if (y > roofBottom - 2) return plan.roof[0];
    if (inRow === 4 || (shingle === 0 && inRow > 0)) return plan.roof[0];
    const bright = inRow === 0 ? 1 : 0;
    const step = 1 + bright + (level > 0.72 ? 1 : 0) + (noise(Math.floor((x + (row % 2) * 4) / 8), row, 92) > 0.8 ? 1 : 0);
    return plan.roof[Math.min(plan.roof.length - 1, step)] as Colour;
  });
  canvas.rect(5, 6, width - 10, 3, plan.roof[plan.roof.length - 1] as Colour).rect(5, 8, width - 10, 1, plan.roof[0]);

  const { chimney } = plan;
  canvas.box(chimney - 6, 1, 13, 17, 'stone1', 'stone0').rect(chimney - 5, 2, 11, 2, 'stone3').rect(chimney - 3, 2, 7, 2, 'ink');
  for (const [dx, dy] of [[-4, 7], [1, 10], [-3, 13], [3, 6]] as const) canvas.rect(chimney + dx, dy, 3, 1, 'stone2');
  if (plan.sign !== undefined) {
    const x = plan.door + 19;
    const y = height - 32;
    canvas.box(x - 8, y, 16, 14, 'bark3', 'bark0').rect(x - 7, y + 1, 14, 1, 'bark4');
    signOf(canvas, plan.sign, x, y);
  }
  return canvas.outline('ink');
};
