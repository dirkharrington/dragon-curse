import { Canvas, noise } from './canvas';
import { blob, eachMask, still, TILE, wallTop, type Drawing } from './tileKit';

/** Trodden rock with a little copper in it, far too little to bend down for. */
const mineFloor = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (variant === 2 && x === 11 && y === 5) return 'fire3';
    if (variant === 2 && ((x === 10 && y === 5) || (x === 11 && y === 6))) return 'fire1';
    const clod = noise(x >> 1, y >> 1, 840 + variant);
    if (clod > 0.93) return 'stone0';
    if (clod < 0.09) return 'dusk';
    return noise(x, y, 850 + variant) > 0.965 ? 'bark1' : 'bark0';
  });

/** Rock between two timbers, with a vein of copper that nobody has followed yet. */
const mineFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 1 || y > 14) return 'ink';
    if (y < 4) return y === 1 ? 'bark3' : y === 2 ? 'bark2' : 'bark0';
    if (x < 3) return x === 0 ? 'bark3' : x === 1 ? 'bark2' : 'bark0';
    const vein = Math.abs(y - 9 - Math.sin(x * 0.7) * 2.4);
    if (vein < 0.6 && noise(x, 0, 860) > 0.3) return noise(x, y, 861) > 0.6 ? 'fire3' : 'fire1';
    const lump = noise(x >> 2, y >> 2, 862) * 0.6 + noise(x, y, 863) * 0.2 + (1 - y / 16) * 0.35;
    if ((x + (y >> 2) * 3) % 7 === 0 && lump < 0.6) return 'ink';
    return lump > 0.78 ? 'stone1' : lump > 0.42 ? 'stone0' : 'dusk';
  });

/** Two rails on sleepers, which bend and fork so that they meet the ones next to them. */
const rails = (mask: number): Canvas => {
  const canvas = mineFloor(0);
  const has = (bit: number): boolean => (mask & bit) !== 0;
  const [north, east, south, west] = [has(1), has(4), has(16), has(64)];
  const middle = TILE / 2;
  /** Draws a piece of track, given how far a pixel is across it and along it. */
  const track = (where: (x: number, y: number) => readonly [across: number, along: number] | null): void => {
    canvas.paint((x, y, under) => {
      const at = where(x + 0.5, y + 0.5);
      if (at === null) return under;
      const [across, along] = [Math.abs(at[0]), ((at[1] % 5) + 5) % 5];
      if (across >= 3 && across < 4) return 'stone3';
      if (across >= 4 && across < 5) return 'stone1';
      if (across < 6.6 && along < 2) return along < 1 ? 'bark2' : 'bark1';
      return under;
    });
  };
  const bends = [
    [north, east, TILE, 0],
    [north, west, 0, 0],
    [south, east, TILE, TILE],
    [south, west, 0, TILE],
  ] as const;
  const isBend = Number(north) + Number(east) + Number(south) + Number(west) === 2 && north !== south;
  for (const [one, other, cx, cy] of bends) {
    if (one && other && (isBend || north !== south || east !== west)) {
      track((x, y) => {
        const far = Math.hypot(x - cx, y - cy);
        return far > middle + 7 ? null : [far - middle, Math.atan2(Math.abs(y - cy), Math.abs(x - cx)) * 8];
      });
    }
  }
  if (!isBend && (north || south)) {
    track((x, y) => ((y < middle && north) || (y >= middle && south) ? [x - middle, y] : null));
  }
  if (!isBend && (east || west || !(north || south))) {
    track((x, y) => ((x >= middle && east) || (x < middle && west) ? [y - middle, x] : null));
  }
  // A track that ends, ends in a beam.
  if (Number(north) + Number(east) + Number(south) + Number(west) === 1) {
    if (north || south) canvas.rect(1, 6, 14, 4, 'bark2').rect(1, 6, 14, 1, 'fire4').rect(1, 9, 14, 1, 'ink');
    else canvas.rect(6, 1, 4, 14, 'bark2').rect(6, 1, 1, 14, 'fire4').rect(9, 1, 1, 14, 'ink');
  }
  return canvas;
};

/** Where the ground has gone. A stone that falls in takes its time. */
const chasm = blob(
  1.2,
  (x, y, _depth, mask) => {
    const isUnderEdge = (mask & 1) === 0 && y < 13;
    if (!isUnderEdge) return noise(x, y, 871) > 0.995 ? 'dusk' : 'ink';
    const layer = y + Math.round(Math.sin(x * 0.8) * 0.8);
    if (layer > 10) return noise(x, y, 872) > 0.6 ? 'dusk' : 'ink';
    if (layer > 7) return noise(x >> 1, y, 873) > 0.5 ? 'bark0' : 'dusk';
    return layer % 3 === 0 ? 'bark0' : noise(x >> 1, layer, 874) > 0.7 ? 'stone0' : 'bark1';
  },
  (depth) => (depth < 0.9 ? 'bark2' : null),
  () => mineFloor(1),
  'dusk',
);

/** Ground and walls of the mines of Dunmarrow. */
export const MINE_TILES: Readonly<Record<string, Drawing>> = {
  'mine-floor': still([0, 1, 0, 2, 1, 3, 0].map(mineFloor)),
  'mine-wall': still([mineFace(), ...eachMask(wallTop('stone0'))]),
  rails: still(eachMask(rails)),
  chasm: still(eachMask(chasm)),
};
