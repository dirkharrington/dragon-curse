import type { Point } from '../../core/world/direction';

/** The size of the game's own screen in pixels, before it is enlarged. */
export const VIEW = { width: 384, height: 216 } as const;

/** The width and height of one square of a map in pixels. */
export const TILE_SIZE = 16;

/** A width and a height. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

const DENSE = 2;
/** How much of the possible size a picture must reach to keep its even pixels. */
const ENOUGH = { dense: 0.9, normal: 0.7 } as const;

/**
 * How much to enlarge the screen, in page units. Every game pixel covers a
 * whole number of screen pixels, so that all of them look equally large. When
 * that would leave too much of the space empty, the picture fills it instead.
 * On dense screens, such as phones, this happens sooner, because uneven pixels
 * cannot be seen there.
 */
export function fitZoom(space: Size, pixelRatio: number): number {
  const exact = Math.min(
    (space.width * pixelRatio) / VIEW.width,
    (space.height * pixelRatio) / VIEW.height,
  );
  const whole = Math.max(1, Math.floor(exact));
  const enough = pixelRatio >= DENSE ? ENOUGH.dense : ENOUGH.normal;
  return (whole < exact * enough ? exact : whole) / pixelRatio;
}

/** Whether the dialogue box goes to the top, because people stand where it usually is. */
export function isBoxOnTop(heroScreenY: number): boolean {
  // The hero, whoever stands below, and the name tag all have to fit above the box.
  return heroScreenY > VIEW.height / 2;
}

/** Whether a sign goes to the bottom, because the hero stands where it usually is. */
export function isSignBelow(heroScreenY: number): boolean {
  return heroScreenY < VIEW.height / 3;
}

const scrollAxis = (centre: number, map: number, view: number): number =>
  map <= view
    ? Math.round((map - view) / 2)
    : Math.round(Math.max(0, Math.min(map - view, centre - view / 2)));

/** Where the camera looks: at the hero, but never past the edge of a large map. */
export function cameraScroll(
  hero: { readonly x: number; readonly y: number },
  map: Size,
): { readonly x: number; readonly y: number } {
  return {
    x: scrollAxis(hero.x, map.width, VIEW.width),
    y: scrollAxis(hero.y, map.height, VIEW.height),
  };
}

/**
 * Where the middles of several pictures go when they stand next to each other.
 * They move closer together, and overlap if they must, to fit into the room.
 */
export function spreadOut(widths: readonly number[], room: number, gap: number): readonly number[] {
  const total = widths.reduce((sum, width) => sum + width, 0);
  const gaps = widths.length - 1;
  const between = gaps === 0 ? 0 : Math.min(gap, (room - total) / gaps);
  let left = (VIEW.width - total - between * gaps) / 2;
  return widths.map((width) => {
    const middle = left + width / 2;
    left += width + between;
    return Math.round(middle);
  });
}

/** How pictures of the same size stand next to and below each other. */
interface Rows {
  /** The middle of all of them. */
  readonly y: number;
  readonly gap: number;
  /** How many there are in a row, and how many rows. */
  readonly perRow: number;
  readonly rows: number;
}

/**
 * Where the middles of several pictures of the same size go, row by row from the lowest one
 * up, so that whatever falls into its place never passes one that is there. The rows are as
 * equally long as they can be, and stand in the middle.
 *
 * @returns No more places than there is room for.
 */
export function inRows(count: number, side: number, { y, gap, perRow, rows: most }: Rows): readonly Point[] {
  const all = Math.min(count, perRow * most);
  const rows = Math.ceil(all / perRow);
  const inRow = Math.ceil(all / rows);
  return Array.from({ length: rows }, (_none, row) => {
    const here = Array.from({ length: Math.min(inRow, all - row * inRow) }, () => side);
    const middle = y - (row - (rows - 1) / 2) * (side + gap);
    return spreadOut(here, VIEW.width, gap).map((x) => ({ x, y: middle }));
  }).flat();
}

/**
 * Which of several tabs next to each other are in sight when there is no room for all of them:
 * from `first` up to, but not including, `end`. The chosen one always is, and the first ones are
 * for as long as they can be. `arrow` is what it takes to show at one end that there are more.
 */
export function tabsInSight(
  widths: readonly number[],
  chosen: number,
  { room, gap, arrow }: { readonly room: number; readonly gap: number; readonly arrow: number },
): { readonly first: number; readonly end: number } {
  const fits = (first: number, end: number): boolean => {
    const arrows = (first > 0 ? arrow : 0) + (end < widths.length ? arrow : 0);
    const tabs = widths.slice(first, end).reduce((sum, width) => sum + width, 0);
    return tabs + gap * (end - first - 1) + arrows <= room;
  };
  let [first, end] = [0, chosen + 1];
  while (first < chosen && !fits(first, end)) {
    first += 1;
  }
  while (end < widths.length && fits(first, end + 1)) {
    end += 1;
  }
  return { first, end };
}
