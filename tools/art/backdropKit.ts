import { VIEW } from '../../src/game/presenters/view';
import { dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

/** Where the wall of a backdrop meets the floor. */
export const FLOOR = 88;

/** Picks a colour by brightness, with a little dithering between two steps. */
export const shade = (ramp: Ramp, value: number, x: number, y: number): Colour => {
  const step = value * ramp.length - 0.5 + (dither(x, y) - 0.5) * 0.9;
  return ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(step)))] as Colour;
};

/** How bright a pixel is, given lights as [x, y, reach, strength]. */
export const lit = (x: number, y: number, lights: readonly (readonly [number, number, number, number])[]): number =>
  lights.reduce(
    (sum, [lx, ly, reach, strength]) => sum + strength * Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * 1.25) / reach),
    0,
  );

/** The point of the floor that a pixel shows, so that its pattern runs into the distance. */
export const onFloor = (x: number, y: number): readonly [number, number] => {
  const depth = 900 / (y - FLOOR + 9);
  return [((x - VIEW.width / 2) * depth) / 42 + 400, depth * 2.4];
};

/** Noise without edges, for ground that has no pattern. */
export const smooth = (x: number, y: number, seed: number): number => {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - left, y - top].map((part) => part * part * (3 - 2 * part)) as [number, number];
  const row = (at: number): number => noise(left, at, seed) * (1 - a) + noise(left + 1, at, seed) * a;
  return row(top) * (1 - b) + row(top + 1) * b;
};
