import { buildBosses } from './bosses';
import { Canvas, dither } from './canvas';

/** Where the middle of the dragon's head is in its picture. */
const HEAD = { x: 36, y: 29 } as const;

/**
 * The picture that stands for the game on a home screen: the head of Cindermaw
 * before a night sky that glows behind it. It has no frame, because every
 * device cuts out a shape of its own.
 */
export function drawIcon(size: number): Canvas {
  const middle = size / 2;
  const canvas = new Canvas(size, size).paint((x, y) => {
    const away = Math.hypot(x - middle, y - middle) / size;
    const glow = 1.25 - away * 2.6 + (dither(x, y) - 0.5) * 0.35;
    return glow > 0.85 ? 'plum1' : glow > 0.35 ? 'plum0' : 'dusk';
  });
  const dragon = buildBosses()['cindermaw'] as Canvas;
  return canvas.draw(dragon, middle - HEAD.x, middle - HEAD.y);
}
