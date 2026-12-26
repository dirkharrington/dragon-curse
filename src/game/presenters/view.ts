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
const WASTE = 0.9;

/**
 * How much to enlarge the screen, in page units. Every game pixel covers a
 * whole number of screen pixels, so that all of them look equally large. Only
 * on dense screens, such as phones, may the picture fill the space instead: the
 * difference cannot be seen there, but a much smaller picture can.
 */
export function fitZoom(space: Size, pixelRatio: number): number {
  const exact = Math.min(
    (space.width * pixelRatio) / VIEW.width,
    (space.height * pixelRatio) / VIEW.height,
  );
  const whole = Math.max(1, Math.floor(exact));
  return (pixelRatio >= DENSE && whole < exact * WASTE ? exact : whole) / pixelRatio;
}

/** Whether the dialogue box goes to the top, because people stand where it usually is. */
export function isBoxOnTop(heroScreenY: number): boolean {
  // The hero, whoever stands below, and the name tag all have to fit above the box.
  return heroScreenY > VIEW.height / 2;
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
