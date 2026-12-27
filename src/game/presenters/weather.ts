import type { Point } from '../../core/world/direction';
import { VIEW } from './view';

/** How many flakes are in the air at once. */
const FLAKES = 70;
/** Every flake falls at a speed of its own, up to this much faster than the slowest. */
const SPREAD = 0.8;
/** Numbers that never repeat a pattern the eye could find: parts of the golden ratio. */
const [ACROSS, DOWN] = [0.618034, 0.754878];

/** One flake as it should be drawn, on the screen. */
export interface Flake extends Point {
  /** Its width and height in pixels. */
  readonly size: 1 | 2;
  /** Which of the colours it has, from 0 to 1. */
  readonly shade: number;
}

const wrap = (value: number, length: number): number => ((value % length) + length) % length;

/**
 * Where everything that falls from the sky is at a moment. It hangs in the air above the
 * map, and not in front of the camera, so whoever walks leaves it behind.
 *
 * @param seconds The time, which stands still for players who want less movement.
 * @param speed How far something falls and drifts in a second, in pixels.
 */
export function flakesAt(
  seconds: number,
  speed: { readonly fall: number; readonly drift: number },
  scroll: Point,
): readonly Flake[] {
  return Array.from({ length: FLAKES }, (_none, index): Flake => {
    const [across, down] = [wrap(index * ACROSS, 1), wrap(index * DOWN, 1)];
    const haste = 1 + across * SPREAD;
    return {
      x: Math.floor(wrap(across * VIEW.width + seconds * speed.drift * haste - scroll.x, VIEW.width)),
      y: Math.floor(wrap(down * VIEW.height + seconds * speed.fall * haste - scroll.y, VIEW.height)),
      size: index % 3 === 0 ? 2 : 1,
      shade: down,
    };
  });
}
