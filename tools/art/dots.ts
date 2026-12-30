import type { Dot, DotSheet } from '../../src/game/presenters/chart';
import type { TileSheet } from '../../src/game/presenters/tiles';
import { blobIndex } from '../../src/core/world/autotile';
import { PROPS } from '../../src/content/props';
import type { Canvas } from './canvas';
import { PALETTE } from './palette';
import { TILE, tilePlace } from './tiles';

/** The least that a picture has to cover of a square to be seen from far away. */
const ENOUGH = 0.4;
/** The neighbours of a square that has the same terrain all around. */
const ALL_AROUND = 255;

/** The colour of a square of a picture from far away, or null if there is hardly anything in it. */
const dotAt = (canvas: Canvas, left: number, top: number): Dot => {
  const sum = [0, 0, 0];
  let count = 0;
  for (let y = top; y < top + TILE; y += 1) {
    for (let x = left; x < left + TILE; x += 1) {
      const colour = canvas.get(x, y);
      if (colour !== null) {
        const value = Number.parseInt(PALETTE[colour].slice(1), 16);
        [16, 8, 0].forEach((shift, part) => {
          (sum[part] as number) += (value >> shift) & 0xff;
        });
        count += 1;
      }
    }
  }
  return count < TILE * TILE * ENOUGH
    ? null
    : sum.reduce((dot, part) => dot * 0x100 + Math.round(part / count), 0);
};

/** A picture with one dot for each square. It stands in the middle of its base, and on the lower edge. */
export function dotsOf(canvas: Canvas, base: number): readonly (readonly Dot[])[] {
  const beside = Math.max(0, Math.ceil((canvas.width / TILE - base) / 2));
  const left = (canvas.width - (base + beside * 2) * TILE) / 2;
  const height = Math.ceil(canvas.height / TILE);
  return Array.from({ length: height }, (_row, y) =>
    Array.from({ length: base + beside * 2 }, (_column, x) =>
      dotAt(canvas, Math.floor(left) + x * TILE, canvas.height - (height - y) * TILE),
    ),
  );
}

/** What every terrain and every prop looks like from far away. */
export function buildDots(
  tiles: Canvas,
  sheet: TileSheet,
  pictures: Readonly<Record<string, Canvas>>,
): DotSheet {
  const dotOf = (tile: number): Dot => {
    const { x, y } = tilePlace(tile);
    return dotAt(tiles, x, y);
  };
  const ground = Object.entries(sheet).map(([id, { kind, first }]): [string, [Dot, Dot?]] => {
    const inside = blobIndex(ALL_AROUND);
    const dots: Record<typeof kind, [Dot, Dot?]> = {
      plain: [dotOf(first)],
      blob: [dotOf(first + inside)],
      wall: [dotOf(first), dotOf(first + 1 + inside)],
    };
    return [id, dots[kind]];
  });
  const props = PROPS.map(({ id, width }): [string, ReturnType<typeof dotsOf>] => [
    id,
    dotsOf(pictures[`prop/${id}`] as Canvas, width),
  ]);
  return { ground: Object.fromEntries(ground), props: Object.fromEntries(props) };
}
