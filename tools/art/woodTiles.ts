import { Canvas, noise } from './canvas';
import { blob, depthInside, eachMask, still, TILE, water, type Drawing } from './tileKit';

/** Soft ground under old trees: moss, and here and there a fallen leaf. */
const moss = (variant: number): Canvas => {
  const canvas = new Canvas(TILE, TILE).paint((x, y) => {
    const patch = Math.sin((x + variant * 5) * 0.7) + Math.cos((y + variant * 3) * 0.9);
    return patch > 1.5 && noise(x, y, 400 + variant) > 0.5 ? 'leaf2' : 'leaf1';
  });
  for (let index = 0; index < 5; index += 1) {
    const [x, y] = [Math.floor(noise(index, variant, 401) * 14) + 1, Math.floor(noise(index, variant, 402) * 13) + 2];
    canvas.set(x, y, 'leaf0').set(x + 1, y - 1, 'leaf2').set(x, y - 1, 'leaf2');
  }
  if (variant === 2) canvas.set(4, 10, 'bark2').set(5, 9, 'bark3').set(5, 10, 'bark1');
  if (variant === 4) canvas.set(11, 5, 'fire1').set(12, 4, 'bark2').set(12, 5, 'bark1');
  return canvas;
};

/** A trail that people have walked for as long as there have been people. */
const trail = blob(
  2.2,
  (x, y) => {
    const grain = noise(x, y, 410);
    const isRoot = Math.abs(((x + Math.sin(y * 0.7) * 2.4) % 13) - 6) < 0.6 && noise(0, y >> 2, 411) > 0.55;
    if (isRoot) return 'bark0';
    return grain > 0.95 ? 'bark3' : grain > 0.84 ? 'bark1' : 'bark2';
  },
  (depth) => (depth < 1 ? 'bark1' : null),
  () => moss(0),
  'leaf0',
);

/** One crown of a tree, seen from above and lit from the top left. */
const crown = (canvas: Canvas, cx: number, cy: number, r: number, seed: number): void => {
  canvas.paint((x, y, current) => {
    const [dx, dy] = [x + 0.5 - cx, (y + 0.5 - cy) * 1.1];
    const lobes = Math.sin(Math.atan2(dy, dx) * 6 + seed) * 0.7;
    const far = Math.hypot(dx, dy);
    if (far > r + lobes) return current;
    if (far > r + lobes - 1.3 && dx * 0.4 + dy > 0) return 'ink';
    if (far > r + lobes - 1) return 'leaf0';
    const leaves = Math.sin(dx * 1.7 + seed) * Math.cos(dy * 1.9 + seed * 2);
    const light = -dx * 0.42 - dy * 0.62 + leaves * 1.7;
    return light > 5.6 ? 'leaf3' : light > 3.4 ? 'leaf2' : light > -1.2 ? 'leaf1' : 'leaf0';
  });
};

/** Trees so close to each other that nobody gets through: the crowns from above. */
const thicketTop = (mask: number): Canvas => {
  const has = (bit: number): boolean => (mask & bit) !== 0;
  const canvas = new Canvas(TILE, TILE).rect(0, 0, TILE, TILE, 'leaf0');
  // Row by row, so that the trees in front cover those behind. The same ones
  // stand on the shared edge of two tiles, and so no seam shows.
  for (const [y, xs] of [[-7, [8]], [1, [0, 16]], [9, [8]], [17, [0, 16]], [25, [8]]] as const) {
    for (const x of xs) crown(canvas, x, y, 8.4, x === 8 ? 2 : 5);
  }
  return canvas.paint((x, y, current) => {
    const depth = depthInside(x, y, mask);
    if (depth < 0.9) return !has(1) && y < 3 ? 'leaf1' : 'ink';
    return depth < 1.9 && !has(1) && y < 4 ? 'leaf2' : current;
  });
};

/** The front row of the thicket: trunks, and the dark in between. */
const thicketFace = (): Canvas => {
  const canvas = new Canvas(TILE, TILE).paint((x, y) => (noise(x, y >> 1, 430) > 0.93 ? 'dusk' : 'ink'));
  for (const [cx, wide, tone] of [[3, 2.4, 0], [11, 3, 1], [7.4, 1.2, 2]] as const) {
    canvas.paint((x, y, current) => {
      const flare = y > 11 ? (y - 11) * 0.4 : 0;
      const across = (x + 0.5 - cx) / (wide + flare);
      if (Math.abs(across) > 1) return current;
      if (tone === 2) return 'bark0';
      if (across > 0.55) return 'bark0';
      return noise(x, y >> 1, 431 + tone) > 0.7 ? 'bark0' : across < -0.35 ? 'bark2' : 'bark1';
    });
  }
  // Leaves hang into the picture from above, and moss lies at the feet.
  return canvas.paint((x, y, current) => {
    const fringe = 3.4 + Math.sin((x / TILE) * Math.PI * 4) * 1.3 + (noise(x, 0, 432) - 0.5) * 2;
    if (y < fringe - 1) return noise(x, y, 433) > 0.6 ? 'leaf1' : 'leaf0';
    if (y < fringe) return 'leaf0';
    return y > 14 || (y === 14 && noise(x, 1, 434) > 0.5) ? 'leaf0' : current;
  });
};

/** The floor inside the great oak: rings upon rings of old wood. */
const heartwoodFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const ring = Math.sin(y * 1.35 + Math.sin((x / TILE) * Math.PI * 2 + variant) * 0.9);
    const knot = variant === 2 ? Math.hypot(x - 9, (y - 7) * 1.4) : 99;
    if (knot < 4) return Math.floor(knot) % 2 === 0 ? 'bark0' : 'bark1';
    if (ring > 0.86) return 'bark0';
    return noise(x >> 1, y, 440 + variant) > 0.9 ? 'bark2' : 'bark1';
  });

const heartwoodFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 1 || y > 14) return 'ink';
    const strand = Math.sin(((x + 0.5) / TILE) * Math.PI * 6 + Math.sin((y / TILE) * Math.PI * 1.5) * 1.4);
    if (strand > 0.75) return 'bark3';
    if (strand < -0.72) return 'ink';
    return strand > 0.1 ? 'bark2' : strand > -0.4 ? 'bark1' : 'bark0';
  });

/** The dark of solid wood, with a pale rim where it has been hollowed out. */
const heartwoodTop = (mask: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const depth = depthInside(x, y, mask);
    if (depth < 1) return 'bark3';
    if (depth < 2.2) return 'bark2';
    return depth < 3.4 ? 'bark0' : 'ink';
  });

/** Pools of old sap, half way to amber. */
const sap = blob(
  1.6,
  (x, y, depth) => {
    if (depth < 2.2) return 'fire2';
    const streak = Math.sin((x / TILE) * Math.PI * 2 + Math.sin((y / TILE) * Math.PI * 2) * 1.6);
    if (streak > 0.9) return 'fire4';
    return streak > -0.1 ? 'fire3' : 'bark3';
  },
  (depth) => (depth < 1 ? 'bark0' : depth < 1.7 ? 'bark2' : null),
  () => heartwoodFloor(0),
  'bark0',
);

/** Ground and walls of Thornwood and of the oldest tree in it. */
export const WOOD_TILES: Readonly<Record<string, Drawing>> = {
  moss: still([0, 1, 2, 3, 4, 0].map(moss)),
  trail: still(eachMask(trail)),
  brook: water(() => moss(0), 'leaf0'),
  thicket: still([thicketFace(), ...eachMask(thicketTop)]),
  'heartwood-floor': still([0, 1, 0, 2, 1].map(heartwoodFloor)),
  'heartwood-wall': still([heartwoodFace(), ...eachMask(heartwoodTop)]),
  sap: still(eachMask(sap)),
};
