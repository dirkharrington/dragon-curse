import { PNG } from 'pngjs';

import { Canvas } from './canvas';
import { COLOURS, PALETTE, type Colour } from './palette';

const rgb = (hex: string): readonly [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

const RGB_OF = Object.fromEntries(
  COLOURS.map((colour) => [colour, rgb(PALETTE[colour])]),
) as Record<Colour, readonly [number, number, number]>;

/** The four bytes of every colour as one number, because that is much quicker to write. */
const RGBA_OF = Object.fromEntries(
  COLOURS.map((colour) => [colour, Number.parseInt(`${PALETTE[colour].slice(1)}ff`, 16)]),
) as Record<Colour, number>;

/** Turns a picture into the bytes of a PNG file, each pixel `scale` times as large. */
export function toPng(canvas: Canvas, scale = 1): Buffer {
  const png = new PNG({ width: canvas.width * scale, height: canvas.height * scale });
  png.data.fill(0);
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const colour = canvas.get(Math.floor(x / scale), Math.floor(y / scale));
      if (colour !== null) {
        png.data.writeUInt32BE(RGBA_OF[colour], (y * png.width + x) * 4);
      }
    }
  }
  return PNG.sync.write(png);
}

const nearest = (r: number, g: number, b: number): Colour =>
  COLOURS.reduce((best, colour) => {
    const gap = (name: Colour): number => {
      const [cr, cg, cb] = RGB_OF[name];
      return (cr - r) ** 2 + (cg - g) ** 2 + (cb - b) ** 2;
    };
    return gap(colour) < gap(best) ? colour : best;
  });

/** Reads a PNG file. Each colour becomes the closest one in the palette. */
export function fromPng(bytes: Buffer): Canvas {
  const png = PNG.sync.read(bytes);
  return new Canvas(png.width, png.height).paint((x, y) => {
    const [r, g, b, a] = png.data.subarray((y * png.width + x) * 4) as unknown as readonly number[];
    return (a as number) < 128 ? null : nearest(r as number, g as number, b as number);
  });
}
