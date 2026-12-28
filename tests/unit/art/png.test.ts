import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { Canvas } from '../../../tools/art/canvas';
import { COLOURS, PALETTE } from '../../../tools/art/palette';
import { fromPng, toPng } from '../../../tools/art/png';

/** Every colour of the game side by side, and one pixel of none. */
const everything = new Canvas(COLOURS.length + 1, 2).paint((x) => COLOURS[x] ?? null);

const hexAt = ({ data, width }: PNG, x: number, y: number): string =>
  data.toString('hex', (y * width + x) * 4, (y * width + x) * 4 + 4);

describe('toPng', () => {
  it('keeps every colour exactly, and what is empty stays empty', () => {
    const png = PNG.sync.read(toPng(everything));
    expect([png.width, png.height]).toEqual([COLOURS.length + 1, 2]);
    COLOURS.forEach((colour, x) => {
      expect(hexAt(png, x, 1), colour).toBe(`${PALETTE[colour].slice(1)}ff`);
    });
    expect(hexAt(png, COLOURS.length, 1)).toBe('00000000');
  });

  it('makes each pixel as large as it should be', () => {
    const png = PNG.sync.read(toPng(new Canvas(2, 1).set(1, 0, 'fire1'), 3));
    expect([png.width, png.height]).toEqual([6, 3]);
    expect([2, 3, 5].map((x) => hexAt(png, x, 2))).toEqual([
      '00000000',
      `${PALETTE.fire1.slice(1)}ff`,
      `${PALETTE.fire1.slice(1)}ff`,
    ]);
  });

  it('takes one byte for each pixel and not four, so that the game is quick to load', () => {
    // Bytes 24 and 25 of the file say how many bits a pixel has, and that they mean a place in a list.
    expect([...toPng(everything).subarray(24, 26)]).toEqual([8, 3]);
  });
});

describe('fromPng', () => {
  it('reads what toPng wrote', () => {
    const read = fromPng(toPng(everything));
    for (let x = 0; x < everything.width; x += 1) {
      expect(read.get(x, 0)).toBe(everything.get(x, 0));
    }
  });

  it('takes the closest colour of the game for any other', () => {
    const png = new PNG({ width: 3, height: 1 });
    png.data.set([0xff, 0xff, 0xff, 0xff, 0, 0, 0, 0xff, 0xff, 0xff, 0xff, 0x10]);
    const read = fromPng(PNG.sync.write(png));
    expect([0, 1, 2].map((x) => read.get(x, 0))).toEqual(['stone4', 'ink', null]);
  });
});
