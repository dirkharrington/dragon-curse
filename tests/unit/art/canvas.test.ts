import { describe, expect, it } from 'vitest';

import { Canvas, dither, noise } from '../../../tools/art/canvas';
import { fromPng, toPng } from '../../../tools/art/png';
import { limb, sculpt } from '../../../tools/art/sculpt';
import { atlasJson, packAtlas } from '../../../tools/art/atlas';

/** Shows a picture as text: a dot where it is empty, otherwise the first letter of the colour. */
const show = (canvas: Canvas): string[] =>
  Array.from({ length: canvas.height }, (_row, y) =>
    Array.from({ length: canvas.width }, (_column, x) => canvas.get(x, y)?.charAt(0) ?? '.').join(''),
  );

describe('Canvas', () => {
  it('starts empty and ignores what lies outside', () => {
    const canvas = new Canvas(3, 2).set(1, 0, 'ink').set(9, 9, 'ink').set(-1, 0, 'ink');
    expect(show(canvas)).toEqual(['.i.', '...']);
    expect(canvas.get(-1, 0)).toBeNull();
    expect(canvas.get(3, 1)).toBeNull();
    expect(show(canvas.set(1, 0, null))).toEqual(['...', '...']);
  });

  it('draws rectangles, boxes and lines', () => {
    expect(show(new Canvas(4, 3).rect(1, 1, 2, 5, 'ink'))).toEqual(['....', '.ii.', '.ii.']);
    expect(show(new Canvas(4, 3).box(0, 0, 4, 3, 'fire0', 'ink'))).toEqual(['iiii', 'iffi', 'iiii']);
    expect(show(new Canvas(3, 3).line(0, 0, 2, 2, 'ink'))).toEqual(['i..', '.i.', '..i']);
    expect(show(new Canvas(3, 1).line(1, 0, 1, 0, 'ink'))).toEqual(['.i.']);
  });

  it('draws round and many-sided shapes', () => {
    expect(show(new Canvas(5, 5).ellipse(2, 2, 2, 2, 'ink'))).toEqual([
      '..i..',
      '.iii.',
      'iiiii',
      '.iii.',
      '..i..',
    ]);
    expect(show(new Canvas(4, 4).polygon([[0, 0], [4, 0], [0, 4]], 'ink'))).toEqual([
      'iii.',
      'ii..',
      'i...',
      '....',
    ]);
  });

  it('draws from letters and skips the ones it does not know', () => {
    expect(show(new Canvas(3, 2).letters(['ab?'], { a: 'ink', b: 'fire0' }, 0, 1))).toEqual(['...', 'if.']);
  });

  it('outlines what was drawn', () => {
    expect(show(new Canvas(4, 4).rect(1, 1, 2, 1, 'fire0').outline('ink'))).toEqual([
      '.ii.',
      'iffi',
      '.ii.',
      '....',
    ]);
  });

  it('copies, mirrors and cuts', () => {
    const canvas = new Canvas(3, 2).set(0, 0, 'ink').set(1, 1, 'fire0');
    const copy = canvas.copy().set(2, 0, 'ink');
    expect(show(canvas)).toEqual(['i..', '.f.']);
    expect(show(copy)).toEqual(['i.i', '.f.']);
    expect(show(canvas.mirrored())).toEqual(['..i', '.f.']);
    expect(show(canvas.cut(1, 1, 2, 2))).toEqual(['f.', '..']);
  });

  it('doubles a picture and smooths its stairs', () => {
    expect(show(new Canvas(2, 2).rect(0, 0, 2, 2, 'ink').doubled())).toEqual(['.ii.', 'iiii', 'iiii', '.ii.']);
    expect(show(new Canvas(2, 2).set(0, 0, 'ink').set(1, 1, 'ink').doubled())[1]).toBe('iii.');
  });
});

describe('noise and dither', () => {
  it('stay between 0 and 1 and never change', () => {
    for (let x = 0; x < 20; x += 1) {
      expect(noise(x, 3, 1)).toBe(noise(x, 3, 1));
      for (const value of [noise(x, 3), dither(x, 3)]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      }
    }
  });
});

describe('PNG files', () => {
  it('come back as they were', () => {
    const canvas = new Canvas(3, 2).set(0, 0, 'ink').set(2, 1, 'fire4');
    expect(show(fromPng(toPng(canvas)))).toEqual(show(canvas));
  });

  it('can be enlarged', () => {
    const large = fromPng(toPng(new Canvas(1, 1).set(0, 0, 'ink'), 3));
    expect(show(large)).toEqual(['iii', 'iii', 'iii']);
  });
});

describe('sculpt', () => {
  it('strings balls along a limb', () => {
    const balls = limb([0, 0, 0, 2], [4, 0, 2, 1]);
    expect(balls[0]).toEqual({ x: 0, y: 0, z: 0, r: 2 });
    expect(balls.at(-1)).toEqual({ x: 4, y: 0, z: 2, r: 1 });
    expect(balls).toHaveLength(7);
  });

  it('lights a ball from the top left', () => {
    const ball = sculpt(20, 20, [
      { ramp: ['ink', 'bark2', 'stone4'], balls: [{ x: 10, y: 10, z: 0, r: 8 }] },
    ]);
    expect(ball.get(0, 0)).toBeNull();
    expect(ball.get(6, 5)).toBe('stone4');
    expect(ball.get(14, 15)).toBe('ink');
  });

  it('puts what is nearer in front, with a shadow around it', () => {
    const both = sculpt(24, 24, [
      { ramp: ['ink', 'fire2'], glow: 1, balls: [{ x: 12, y: 12, z: 0, r: 10 }] },
      { ramp: ['ink', 'leaf2'], glow: 1, rough: 0.1, balls: [{ x: 12, y: 12, z: 20, r: 4 }] },
    ]);
    expect(both.get(12, 12)).toBe('leaf2');
    expect(both.get(12, 5)).toBe('fire2');
    expect(both.get(12, 7)).toBe('ink');
  });
});

describe('packAtlas', () => {
  const pictures = {
    b: new Canvas(4, 2).rect(0, 0, 4, 2, 'ink'),
    a: new Canvas(4, 2).rect(0, 0, 4, 2, 'fire0'),
    tall: new Canvas(3, 5).rect(0, 0, 3, 5, 'leaf0'),
    slim: new Canvas(2, 5).rect(0, 0, 2, 5, 'sky0'),
  };

  it('lays the tallest first and never lets pictures touch', () => {
    const { frames, canvas } = packAtlas(pictures, 8);
    expect(frames).toEqual({
      tall: { x: 0, y: 0, w: 3, h: 5 },
      slim: { x: 4, y: 0, w: 2, h: 5 },
      a: { x: 0, y: 6, w: 4, h: 2 },
      b: { x: 0, y: 9, w: 4, h: 2 },
    });
    expect([canvas.width, canvas.height]).toEqual([8, 11]);
    expect(canvas.get(0, 6)).toBe('fire0');
  });

  it('does not depend on the order of the pictures', () => {
    const reversed = Object.fromEntries(Object.entries(pictures).reverse());
    expect(packAtlas(reversed, 8).frames).toEqual(packAtlas(pictures, 8).frames);
  });

  it('refuses a picture that is too wide', () => {
    expect(() => packAtlas(pictures, 3)).toThrow('does not fit on a sheet of 3');
  });

  it('describes the sheet for Phaser', () => {
    const json = JSON.parse(atlasJson(packAtlas(pictures, 8), 'x.png')) as {
      frames: Record<string, { frame: unknown }>;
      meta: { image: string };
    };
    expect(json.frames['slim']?.frame).toEqual({ x: 4, y: 0, w: 2, h: 5 });
    expect(json.meta.image).toBe('x.png');
  });
});
