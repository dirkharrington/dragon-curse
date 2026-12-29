import type { Point } from '../../core/world/direction';
import { VIEW } from './view';

/** How many flakes are in the air at once. */
const FLAKES = 70;
/** Every flake falls at a speed of its own, up to this much faster than the slowest. */
const SPREAD = 0.8;
/** Numbers that never repeat a pattern the eye could find: parts of the golden ratio. */
const [ACROSS, DOWN] = [0.618034, 0.754878];

/** One flake as it should be drawn, on the screen. */
export interface Flake {
  /** Where it is now. */
  x: number;
  y: number;
  /** Its width and height in pixels. */
  readonly size: 1 | 2;
  /** Which of the colours it has, from 0 to 1. */
  readonly shade: number;
  /** Where it begins from left to right, from 0 to 1. The further right, the faster it is. */
  readonly across: number;
}

const wrap = (value: number, length: number): number => ((value % length) + length) % length;

/** Everything that falls from the sky, before it has been told where to be. */
export function newFlakes(): readonly Flake[] {
  return Array.from({ length: FLAKES }, (_none, index): Flake => {
    const [across, down] = [wrap(index * ACROSS, 1), wrap(index * DOWN, 1)];
    return { x: 0, y: 0, size: index % 3 === 0 ? 2 : 1, shade: down, across };
  });
}

/**
 * Moves everything that falls from the sky to where it is at a moment. It hangs in the air
 * above the map, and not in front of the camera, so whoever walks leaves it behind. This
 * happens in every frame, so the flakes stay the same ones.
 *
 * @param seconds The time, which stands still for players who want less movement.
 * @param speed How far something falls and drifts in a second, in pixels.
 */
export function moveFlakes(
  flakes: readonly Flake[],
  seconds: number,
  speed: { readonly fall: number; readonly drift: number },
  scroll: Point,
): void {
  for (const flake of flakes) {
    const { across, shade: down } = flake;
    const haste = 1 + across * SPREAD;
    flake.x = Math.floor(wrap(across * VIEW.width + seconds * speed.drift * haste - scroll.x, VIEW.width));
    flake.y = Math.floor(wrap(down * VIEW.height + seconds * speed.fall * haste - scroll.y, VIEW.height));
  }
}
