import { Canvas, dither, noise } from './canvas';
import type { Colour, Ramp } from './palette';

/** A ball of one material. `z` points towards the viewer. */
export interface Ball {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
}

/** A body part: balls strung together, all of one material. */
export interface Part {
  readonly ramp: Ramp;
  readonly balls: readonly Ball[];
  /** How rough the surface looks, from 0, smooth, to 1. */
  readonly rough?: number;
  /** Makes the whole part lighter or darker. */
  readonly glow?: number;
}

/** Balls along a smooth line through the given ones, close enough to look solid. */
export function limb(...joints: readonly (readonly [x: number, y: number, z: number, r: number])[]): Ball[] {
  const balls: Ball[] = [];
  joints.slice(1).forEach((to, index) => {
    const from = joints[index] as readonly [number, number, number, number];
    const count = Math.max(2, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.5));
    for (let step = 0; step <= count; step += 1) {
      const t = step / count;
      const mix = (axis: 0 | 1 | 2 | 3): number => from[axis] + (to[axis] - from[axis]) * t;
      balls.push({ x: mix(0), y: mix(1), z: mix(2), r: mix(3) });
    }
  });
  return balls;
}

const LIGHT = { x: -0.48, y: -0.72, z: 0.5 } as const;

/**
 * Draws round body parts lit from the top left, then flattens them to the
 * palette with a little dithering, so they look drawn by hand.
 */
export function sculpt(width: number, height: number, parts: readonly Part[]): Canvas {
  const depth = new Float64Array(width * height).fill(-Infinity);
  const owner = new Int16Array(width * height).fill(-1);
  const light = new Float64Array(width * height);

  parts.forEach((part, index) => {
    for (const ball of part.balls) {
      for (let y = Math.max(0, Math.floor(ball.y - ball.r)); y <= Math.min(height - 1, ball.y + ball.r); y += 1) {
        for (let x = Math.max(0, Math.floor(ball.x - ball.r)); x <= Math.min(width - 1, ball.x + ball.r); x += 1) {
          const dx = x + 0.5 - ball.x;
          const dy = y + 0.5 - ball.y;
          const left = ball.r * ball.r - dx * dx - dy * dy;
          if (left <= 0) {
            continue;
          }
          const dz = Math.sqrt(left);
          const at = y * width + x;
          if (ball.z + dz > (depth[at] as number)) {
            depth[at] = ball.z + dz;
            owner[at] = index;
            light[at] = (dx * LIGHT.x + dy * LIGHT.y + dz * LIGHT.z) / ball.r;
          }
        }
      }
    }
  });

  const canvas = new Canvas(width, height).paint((x, y): Colour | null => {
    const at = y * width + x;
    const part = parts[owner[at] as number];
    if (part === undefined) {
      return null;
    }
    const near = depth[at] as number;
    const behindEdge = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ].some(([nx, ny]) => {
      const other = (ny as number) * width + (nx as number);
      return (nx as number) >= 0 && (nx as number) < width && (depth[other] ?? -Infinity) > near + 5;
    });
    if (behindEdge) {
      return part.ramp[0];
    }
    const rough = (noise(x, y, owner[at] as number) - 0.5) * (part.rough ?? 0);
    const value = 0.42 + (light[at] as number) * 0.55 + rough + (part.glow ?? 0);
    const step = value * part.ramp.length - 0.5 + (dither(x, y) - 0.5) * 0.4;
    return part.ramp[Math.max(0, Math.min(part.ramp.length - 1, Math.round(step)))] as Colour;
  });
  return canvas;
}
