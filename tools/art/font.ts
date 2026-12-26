import { readFileSync } from 'node:fs';

import { Canvas } from './canvas';

/** The height of a letter, including the tails of g and y. */
export const GLYPH_HEIGHT = 9;
/** The distance between two lines of text. */
export const LINE_HEIGHT = 12;
/** The width of a space. */
export const SPACE_WIDTH = 3;

const INKED = '#';
const GAP = 1;

/** One letter of the font as rows of `#` and `.`. */
export type Glyph = readonly string[];

/** Reads the letters from the drawing file. */
export function parseGlyphs(text: string): ReadonlyMap<string, Glyph> {
  const lines = text.trimEnd().split('\n');
  const glyphs = new Map<string, Glyph>();
  for (let start = 0; start < lines.length; start += GLYPH_HEIGHT + 1) {
    const letters = (lines[start] as string).split(' ');
    const rows = lines.slice(start + 1, start + 1 + GLYPH_HEIGHT).map((line) => line.split(' '));
    letters.forEach((letter, column) => {
      const glyph = rows.map((row) => row[column] ?? '');
      const width = glyph[0]?.length ?? 0;
      if (glyph.length !== GLYPH_HEIGHT || width === 0 || glyph.some((row) => row.length !== width)) {
        throw new Error(`The letter "${letter}" is not ${GLYPH_HEIGHT} even rows high`);
      }
      glyphs.set(letter, glyph);
    });
  }
  return glyphs;
}

/** Every letter the game can write. */
export const GLYPHS = parseGlyphs(readFileSync(new URL('./glyphs.txt', import.meta.url), 'utf8'));

/** How far each letter moves the pen, for working out where lines break. */
export function fontWidths(glyphs: ReadonlyMap<string, Glyph>): Record<string, number> {
  return {
    ' ': SPACE_WIDTH,
    ...Object.fromEntries(
      [...glyphs].map(([letter, rows]) => [letter, (rows[0] as string).length + GAP]),
    ),
  };
}

const escapeXml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The font as one white picture, with the description that Phaser reads. */
export function buildFont(glyphs: ReadonlyMap<string, Glyph>, name: string): { canvas: Canvas; xml: string } {
  const columns = 16;
  const cell = 8;
  const rowHeight = GLYPH_HEIGHT + 1;
  const canvas = new Canvas(columns * cell, Math.ceil(glyphs.size / columns) * rowHeight);
  const chars = [
    `<char id="32" x="0" y="0" width="0" height="0" xoffset="0" yoffset="0" xadvance="${SPACE_WIDTH}" page="0" chnl="15"/>`,
  ];
  [...glyphs].forEach(([letter, rows], index) => {
    const x = (index % columns) * cell;
    const y = Math.floor(index / columns) * rowHeight;
    const width = (rows[0] as string).length;
    canvas.letters(rows, { [INKED]: 'stone4' }, x, y);
    chars.push(
      `<char id="${letter.charCodeAt(0)}" x="${x}" y="${y}" width="${width}" height="${GLYPH_HEIGHT}" xoffset="0" yoffset="0" xadvance="${width + GAP}" page="0" chnl="15"/>`,
    );
  });
  const xml = [
    '<?xml version="1.0"?>',
    '<font>',
    `<info face="${escapeXml(name)}" size="${GLYPH_HEIGHT}"/>`,
    `<common lineHeight="${LINE_HEIGHT}" base="7" scaleW="${canvas.width}" scaleH="${canvas.height}" pages="1"/>`,
    `<pages><page id="0" file="${escapeXml(name)}.png"/></pages>`,
    `<chars count="${chars.length}">`,
    ...chars,
    '</chars>',
    '</font>',
  ].join('\n');
  return { canvas, xml };
}

/** Writes a line of text straight onto a new picture. */
export function writeText(text: string, glyphs: ReadonlyMap<string, Glyph>): Canvas {
  const widths = fontWidths(glyphs);
  const width = Array.from(text).reduce((sum, letter) => sum + (widths[letter] ?? 0), 0);
  const canvas = new Canvas(Math.max(1, width - GAP), GLYPH_HEIGHT);
  let x = 0;
  for (const letter of text) {
    canvas.letters(glyphs.get(letter) ?? [], { [INKED]: 'stone4' }, x, 0);
    x += widths[letter] ?? 0;
  }
  return canvas;
}
