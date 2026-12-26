import { describe, expect, it } from 'vitest';

import { buildFont, fontWidths, GLYPHS, parseGlyphs } from '../../../tools/art/font';
import { carve } from '../../../tools/art/title';

const rows = (row: string): string => Array.from({ length: 9 }, () => row).join('\n');

describe('the font', () => {
  it('has every letter that English text needs', () => {
    const needed = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?:;\'"()-+/%';
    expect(Array.from(needed).filter((letter) => !GLYPHS.has(letter))).toEqual([]);
  });

  it('draws no two letters alike', () => {
    const drawings = [...GLYPHS.values()].map((glyph) => glyph.join('/'));
    const twice = [...GLYPHS.keys()].filter(
      (_letter, index) => drawings.indexOf(drawings[index] as string) !== index,
    );
    expect(twice).toEqual([]);
  });

  it('measures letters with the gap after them', () => {
    expect(fontWidths(parseGlyphs(`a b\n${rows('## #')}`))).toEqual({ ' ': 3, a: 3, b: 2 });
  });

  it('describes itself to Phaser', () => {
    const { canvas, xml } = buildFont(parseGlyphs(`& <\n${rows('## #')}`), 'my "font"');
    expect(canvas.get(1, 0)).toBe('stone4');
    expect(canvas.get(2, 0)).toBeNull();
    expect(xml).toContain('<info face="my &quot;font&quot;" size="9"/>');
    expect(xml).toContain('<char id="60" x="8" y="0" width="1" height="9"');
    expect(xml).toContain('<chars count="3">');
  });

  it.each([
    ['uneven', `a\n${rows('##')}`.replace(/##$/, '#')],
    ['too short', 'a\n##\n##'],
    ['only a name', 'a'],
    ['missing', `a b\n${rows('##')}`],
  ])('refuses a letter that is %s', (_what, text) => {
    expect(() => parseGlyphs(text)).toThrow('is not 9 even rows high');
  });
});

describe('carve', () => {
  it('makes letters larger and leaves a gap for unknown ones', () => {
    const wide = carve('AB', GLYPHS, 2);
    expect(wide.height).toBe(38);
    expect(carve('A B', GLYPHS, 2).width).toBe(wide.width + 14);
  });
});
