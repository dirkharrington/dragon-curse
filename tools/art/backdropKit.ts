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
export const lit = (x: number, y: number, lights: readonly (readonly [number, number, number, number])[]): number => {
  let sum = 0;
  for (const [lx, ly, reach, strength] of lights) {
    sum += strength * Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * 1.25) / reach);
  }
  return sum;
};

/** The point of the floor that a pixel shows, so that its pattern runs into the distance. */
export const onFloor = (x: number, y: number): readonly [number, number] => {
  const depth = 900 / (y - FLOOR + 9);
  return [((x - VIEW.width / 2) * depth) / 42 + 400, depth * 2.4];
};

/** Noise without edges, for ground that has no pattern. */
export const smooth = (x: number, y: number, seed: number): number => {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const a = (x - left) ** 2 * (3 - 2 * (x - left));
  const b = (y - top) ** 2 * (3 - 2 * (y - top));
  const upper = noise(left, top, seed) * (1 - a) + noise(left + 1, top, seed) * a;
  const lower = noise(left, top + 1, seed) * (1 - a) + noise(left + 1, top + 1, seed) * a;
  return upper * (1 - b) + lower * b;
};
