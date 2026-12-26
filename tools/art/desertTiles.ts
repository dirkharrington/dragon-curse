import { Canvas, noise } from './canvas';
import type { Colour } from './palette';
import { blob, eachMask, still, TILE, wallTop, type Drawing } from './tileKit';

/** Yellow earth that a whole city walks on, and has walked hard. */
const dust = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const grain = noise(x, y, 800 + variant);
    if (variant === 3 && Math.hypot(x - 9, (y - 8) * 1.6) < 2.4) return y === 7 ? 'skin2' : 'bark3';
    if (grain > 0.975) return 'bark3';
    return grain < 0.03 ? 'skin2' : 'bark4';
  });

/** Pale slabs, worn round at the corners. */
const paving = blob(
  1.4,
  (x, y) => {
    const row = y >> 2;
    const along = (x + (row % 2) * 4) % 8;
    if (y % 4 === 3 || along === 7) return 'bark4';
    const tone = noise((x + (row % 2) * 4) >> 3, row, 810);
    if (y % 4 === 0 && along < 6) return tone > 0.3 ? 'stone4' : 'skin2';
    return tone > 0.7 ? 'skin2' : tone < 0.2 ? 'bark4' : 'stone4';
  },
  (depth) => (depth < 1 ? 'bark3' : null),
  () => dust(0),
  'bark4',
);

/** Whitewash, with the blue line that every house in Dunmarrow has. */
const clayFace = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    if (y < 1) return 'bark1';
    if (y < 2) return 'bark2';
    if (y > 14) return 'ink';
    if (y === 11) return 'sky2';
    if (y > 11) return 'sky1';
    if (y === 10) return 'stone3';
    return noise(x >> 1, y, 820) > 0.94 ? 'stone3' : 'stone4';
  });

/** Small tiles of baked clay. Every now and then somebody has put in a blue one. */
const mosaic = (variant: number): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const [column, row] = [x >> 3, y >> 3];
    if (x % 8 === 7 || y % 8 === 7) return 'bark2';
    const isBlue = variant === 0 && column === row;
    const [px, py] = [x % 8, y % 8];
    if (isBlue && Math.abs(px - 3) + Math.abs(py - 3) < 3) return px + py < 6 ? 'sky2' : 'sky1';
    if (py === 0 || px === 0) return 'bark4';
    return (column + row) % 2 === 0 ? 'bark3' : noise(x, y, 830 + variant) > 0.96 ? 'bark2' : 'bark3';
  });

/** Ground and walls of the city at the edge of the desert. */
export const DESERT_TILES: Readonly<Record<string, Drawing>> = {
  dust: still([0, 1, 2, 0, 3, 1].map(dust)),
  paving: still(eachMask(paving)),
  'clay-wall': still([clayFace(), ...eachMask(wallTop('bark2' satisfies Colour))]),
  mosaic: still([1, 0, 2, 3, 1, 2].map(mosaic)),
};
