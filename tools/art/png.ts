import { crc32, deflateSync } from 'node:zlib';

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

/** Where every colour stands in the list of a file. The first place means that nothing is there. */
const PLACE_OF = Object.fromEntries(
  COLOURS.map((colour, index) => [colour, index + 1]),
) as Record<Colour, number>;

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const COLOUR_LIST = Buffer.from([0, 0, 0, ...COLOURS.flatMap((colour) => RGB_OF[colour])]);
const BITS = 8;
const FROM_A_LIST = 3;

/** One part of a PNG file: how long it is, what it is, what is in it, and a sum to check it by. */
const chunk = (type: string, data: Buffer): Buffer => {
  const named = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc32(named));
  return Buffer.concat([length, named, sum]);
};

/**
 * Turns a picture into the bytes of a PNG file, each pixel `scale` times as
 * large. The file lists the colours of the game once, and each pixel is a place
 * in that list. That makes it eight times smaller than one with full colours.
 */
export function toPng(canvas: Canvas, scale = 1): Buffer {
  const width = canvas.width * scale;
  const height = canvas.height * scale;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([BITS, FROM_A_LIST], 8);
  // Every row begins with a zero, which says that it is stored as it is.
  const rows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const colour = canvas.get(Math.floor(x / scale), Math.floor(y / scale));
      if (colour !== null) {
        rows[y * (width + 1) + 1 + x] = PLACE_OF[colour];
      }
    }
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('PLTE', COLOUR_LIST),
    // How solid the first colours of the list are. The first is not there at all.
    chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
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
