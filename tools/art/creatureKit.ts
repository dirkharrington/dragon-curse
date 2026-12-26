import type { Canvas } from './canvas';
import type { Colour, Ramp } from './palette';
import { limb, type Part } from './sculpt';

export const PINK: Ramp = ['skin0', 'skin1', 'skin1', 'skin2'];
export const STEEL: Ramp = ['ink', 'stone0', 'stone1', 'stone2', 'stone3'];
export const CREAM: Ramp = ['bark2', 'bark3', 'bark4', 'stone4'];

/** An eye with a gleam in it. */
export const eye = (canvas: Canvas, x: number, y: number, colour: Colour): Canvas =>
  canvas.rect(x, y, 3, 3, 'ink').rect(x + 1, y + 1, 2, 2, colour).set(x + 1, y + 1, 'stone4');

/** Three or four claws in a row. */
export const toes = (ramp: Ramp, x: number, y: number, z: number, count = 3): Part => ({
  ramp,
  balls: Array.from({ length: count }, (_, index) =>
    limb([x + index * 3.4, y, z, 1.5], [x + index * 3.4 - 2, y + 1.6, z + 1, 0.8]),
  ).flat(),
});
