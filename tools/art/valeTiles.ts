import type { Canvas} from './canvas';
import { noise } from './canvas';
import type { Colour } from './palette';
import { depthInside, eachMask, grass, still, type Drawing } from './tileKit';

/** Whether a neighbour belongs to the same ground, by its bit. */
const N = 1;
const E = 4;
const S = 16;
const W = 64;

/** One tree seen from far away, lit from the top left. */
const treetop = (canvas: Canvas, cx: number, cy: number, seed: number): void => {
  canvas.paint((x, y, current) => {
    const dx = x + 0.5 - cx;
    const dy = (y + 0.5 - cy) * 1.05;
    const far = Math.hypot(dx, dy);
    const ragged = 4.5 + (noise(Math.round(Math.atan2(dy, dx) * 2), seed, 120) - 0.5) * 0.8;
    if (far > ragged) return current;
    if (far > ragged - 1.1 && dx + dy > -1) return 'leaf0';
    const light = -dx * 0.5 - dy * 0.7 + (noise(x, y, 121 + seed) - 0.5) * 2.2;
    return light > 2 ? 'leaf3' : light > -0.4 ? 'leaf2' : 'leaf1';
  });
};

/** Woods: rows of treetops that thin out towards the edge. */
const forest = (mask: number): Canvas => {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  const canvas = grass(4).paint((x, y, under) => {
    const depth = depthInside(x, y, mask);
    return depth > 3 ? 'leaf0' : depth > 1.6 && y > 8 ? 'leaf1' : under;
  });
  if (has(N) && has(W)) treetop(canvas, 0, -4, 4);
  treetop(canvas, 4, 4.5, 1);
  treetop(canvas, 12, 4.2, 2);
  if (has(W)) treetop(canvas, 0, 11.4, 4);
  if (has(E)) treetop(canvas, 16, 11.4, 4);
  treetop(canvas, 8, 11.6, 3);
  if (!has(S)) {
    // The feet of the last row of trees
    canvas.rect(7, 15, 2, 1, 'bark0');
  }
  return canvas;
};

/** One peak: a bright side, a dark side and snow on top. */
const peak = (canvas: Canvas, cx: number, top: number, foot: number, half: number, seed: number): void => {
  canvas.paint((x, y, current) => {
    if (y < top || y > foot) return current;
    const down = (y - top) / (foot - top);
    const across = x + 0.5 - cx;
    const wide = half * down + 0.7 + (noise(0, y, seed) - 0.5) * 1.2;
    if (Math.abs(across) > wide) return current;
    if (Math.abs(across) > wide - 0.9) return across < 0 ? 'stone0' : 'ink';
    // The ridge runs down in a crooked line.
    const ridge = Math.sin(y * 0.9 + seed) * 1.3 + down * 1.6;
    const snow = down < 0.34 + (noise(x, 0, seed + 1) - 0.5) * 0.22;
    if (across < ridge) return snow ? 'stone4' : noise(x >> 1, y, seed + 2) > 0.7 ? 'stone1' : 'stone2';
    return snow ? 'stone3' : noise(x >> 1, y, seed + 3) > 0.72 ? 'stone1' : 'stone0';
  });
};

/** Mountains that nobody walks over. */
const mountains = (mask: number): Canvas => {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  const canvas = grass(4).paint((x, y, under) => {
    const depth = depthInside(x, y, mask);
    if (has(N) && depth > 1.5) return noise(x >> 1, y, 130) > 0.6 ? 'stone0' : 'dusk';
    return depth > 2 && y > 9 ? 'leaf1' : under;
  });
  if (has(W)) peak(canvas, -0.5, 5, 15, 7, 131);
  if (has(E)) peak(canvas, 15.5, 5, 15, 7, 131);
  peak(canvas, 7.6, 0, 15, 8, 134);
  return canvas;
};

const MOUNDS: readonly (readonly (readonly [x: number, y: number, r: number])[])[] = [
  [[5, 9, 5.4], [11, 14, 5]],
  [[11, 8, 5.4], [5, 14, 5]],
  [[8, 12, 8]],
];

/** Low hills, which are slow going but no obstacle. */
const hills = (variant: number): Canvas => {
  const canvas = grass(4);
  for (const [cx, foot, r] of MOUNDS[variant] as (typeof MOUNDS)[number]) {
    canvas.paint((x, y, current) => {
      const [dx, dy] = [x + 0.5 - cx, (y + 0.5 - foot) * 1.15];
      const far = Math.hypot(dx, dy);
      if (y > foot || far > r) return current;
      if (y === foot) return 'leaf1';
      if (far > r - 1) return dx < 0 ? 'leaf1' : 'leaf0';
      const light = -dx * 0.5 - dy * 0.5 + (noise(x, y, 140 + variant) - 0.5) * 1.6;
      const colour: Colour = light > r * 0.55 ? 'leaf4' : light > -r * 0.05 ? 'leaf3' : light > -r * 0.4 ? 'leaf2' : 'leaf1';
      return colour;
    });
  }
  return canvas;
};

/** Ground of the world map, seen from further away than a town. */
export const VALE_TILES: Readonly<Record<string, Drawing>> = {
  forest: still(eachMask(forest)),
  mountains: still(eachMask(mountains)),
  hills: still(MOUNDS.map((_, index) => hills(index))),
};

