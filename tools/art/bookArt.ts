import { PLATES } from '../../src/content/props';
import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import { GLYPH_HEIGHT, GLYPHS, SPACE_WIDTH, type Glyph } from './font';
import { PALETTE, type Colour } from './palette';
import { limb, sculpt } from './sculpt';
import { blob, eachMask, still, TILE, type Drawing } from './tileKit';

/** The paper of the second edition. It is good paper. Somebody expects it to be read for a long time. */
const paperAt = (x: number, y: number, seed: number): Colour => {
  const grain = noise(x, y, 3500 + seed);
  if (grain > 0.985) return 'bark4';
  return grain < 0.03 ? 'stone3' : 'stone4';
};

/** A page, lying on something very dark. */
const page = blob(
  1.2,
  (x, y, depth) => (depth < 3 && dither(x, y) > 0.55 ? 'bark4' : paperAt(x, y, 0)),
  (depth) => (depth < 1 ? 'bark3' : null),
  () => new Canvas(TILE, TILE).rect(0, 0, TILE, TILE, 'ink'),
  'bark1',
);

/** The middle of the book, where two pages are sewn together. */
const pageFold = (): Canvas =>
  new Canvas(TILE, TILE).paint((x, y) => {
    const far = Math.abs(x - 7.5);
    if (far < 1) return y % 8 < 4 ? 'bark1' : 'ink';
    if (far < 3.4) return dither(x, y) > 0.4 ? 'bark3' : 'bark2';
    if (far < 6) return dither(x, y) > 0.5 ? 'bark4' : 'bark3';
    return dither(x, y) > 0.7 ? 'bark4' : paperAt(x, y, 1);
  });

/** Ground to walk on, inside a book. */
export const BOOK_TILES: Readonly<Record<string, Drawing>> = {
  page: still(eachMask(page)),
  'page-fold': still([pageFold()]),
};

/** A smaller copy, in which every pixel has the colour that most of its surroundings had. */
export const shrunk = (source: Canvas, scale: number): Canvas =>
  new Canvas(Math.max(1, Math.floor(source.width * scale)), Math.max(1, Math.floor(source.height * scale))).paint((x, y) => {
    const counts = new Map<Colour | null, number>();
    for (let py = Math.floor(y / scale); py < (y + 1) / scale; py += 1) {
      for (let px = Math.floor(x / scale); px < (x + 1) / scale; px += 1) {
        const colour = source.get(px, py);
        // Lines are thin, and a small picture is mostly lines.
        counts.set(colour, (counts.get(colour) ?? 0) + (colour === 'ink' ? 0.7 : 1));
      }
    }
    return ([...counts].sort(([, a], [, b]) => b - a)[0] as [Colour | null, number])[0];
  });

const brightness = (colour: Colour): number => {
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(PALETTE[colour].slice(at, at + 2), 16)) as [number, number, number];
  return (red * 0.3 + green * 0.59 + blue * 0.11) / 255;
};

/** The same picture as an engraving: black lines on paper, closer together where it is dark. */
const engraved = (source: Canvas): Canvas =>
  source.copy().paint((x, y, colour) => {
    if (colour === null) return null;
    const around = [source.get(x - 1, y), source.get(x + 1, y), source.get(x, y - 1), source.get(x, y + 1)];
    const light = brightness(colour);
    // A line round everything, and one wherever something light meets something dark
    if (light < 0.2 || around.includes(null)) return 'ink';
    if (around.some((next) => next !== null && light - brightness(next) > 0.24)) return 'ink';
    if (light < 0.34) return (x + y) % 2 === 0 ? 'stone4' : 'ink';
    return light < 0.52 && (x + y) % 4 === 0 ? 'ink' : 'stone4';
  });

/** The largest scale at which a picture has room. */
const fitting = (source: Canvas, width: number, height: number): number => Math.min(1, width / source.width, height / source.height);

/** An empty frame of thin lines, as books have them. */
const frame = (width: number, height: number): Canvas =>
  new Canvas(width, height).paint((x, y) => {
    const rim = Math.min(x, y, width - 1 - x, height - 1 - y);
    if (rim === 1 || rim === 3) return 'ink';
    return rim === 2 && Math.min(x, width - 1 - x) === Math.min(y, height - 1 - y) ? 'ink' : 'stone4';
  });

/** An illustration, standing on a few lines of ground. */
const illustration = (enemy: Canvas, isInColour: boolean): Canvas => {
  const [width, height] = [TILE * 4, TILE * 3];
  const small = shrunk(enemy, fitting(enemy, width - 12, height - 11));
  const canvas = frame(width, height);
  for (const [y, from, to] of [[height - 8, 8, 55], [height - 6, 15, 44]] as const) canvas.line(from, y, to, y, isInColour ? 'bark3' : 'stone2');
  return canvas.draw(isInColour ? small : engraved(small), Math.floor((width - small.width) / 2), height - 6 - small.height);
};

/** Whoever has not been beaten yet has not been drawn yet either. Somebody has written "to follow". */
const toFollow = (): Canvas => {
  const canvas = frame(TILE * 4, TILE * 3);
  return canvas.line(20, 24, 24, 21, 'fire1').line(24, 21, 27, 25, 'fire1').line(27, 25, 32, 21, 'fire1').line(32, 21, 35, 25, 'fire1').line(35, 25, 44, 22, 'fire1').line(22, 30, 41, 29, 'fire1');
};

/** All thirteen in a row, for the last page. */
const everybody = (enemies: readonly Canvas[], isInColour: boolean): Canvas => {
  const [width, height] = [TILE * 9, TILE * 4];
  const canvas = frame(width, height);
  const stand = (some: readonly Canvas[], foot: number, tall: number): void => {
    const room = (width - 14) / some.length;
    for (const [index, enemy] of some.entries()) {
      const small = shrunk(enemy, fitting(enemy, room + 3, tall));
      canvas.draw(isInColour ? small : engraved(small), Math.round(7 + room * (index + 0.5) - small.width / 2), foot - small.height);
    }
  };
  stand(enemies.slice(6), 34, 27);
  stand(enemies.slice(0, 6), height - 6, 28);
  return canvas;
};

/** The last page, seen from behind. It sticks to the cover, and the ink is coming through. */
const stuck = (): Canvas => {
  const [width, height] = [TILE * 9, TILE * 4];
  const canvas = new Canvas(width, height).paint((x, y) => {
    const [right, below] = [width - 1 - x, height - 1 - y];
    // A line of print stands right above it.
    const rim = Math.min(x, y - 1, right, below);
    if (rim < 0) return null;
    // One corner has come loose, and is folded over.
    if (right + below < 15) return null;
    if (right + below < 17 || rim === 0) return 'stone1';
    const fold = Math.max(right, below);
    if (fold < 16) return fold === 15 ? 'stone1' : dither(x, y) > 0.6 ? 'stone2' : 'stone3';
    if (rim === 1) return 'stone2';
    // Wet ink on the other side, and nobody can say of what
    const wet = smooth(x / 13, y / 9, 3530) * 0.7 + smooth(x / 5, y / 4, 3531) * 0.3 - Math.max(0, 9 - rim) * 0.05;
    if (wet > 0.54) return dither(x, y) < (wet - 0.6) * 4 ? 'stone2' : 'stone3';
    return paperAt(x, y, 2);
  });
  return canvas.draw(remark(2), 57, 18);
};

/** Words that somebody has printed, and nobody can read from up here. */
const writing = (width: number, lines: number, seed: number): Canvas =>
  new Canvas(width, lines * 5 + 1).paint((x, y) => {
    const line = Math.floor(y / 5);
    // The last line of a paragraph is shorter, and the first one begins a little later.
    if (y % 5 > 1 || (line === lines - 1 && x > width * 0.6) || (line === 0 && x < 7)) return null;
    if (noise((x + line * 7) >> 2, line, 3510 + seed) < 0.18) return null;
    return noise(x, y, 3511 + seed) > 0.42 ? 'stone1' : 'stone2';
  });

/** A remark in the margin, in red ink and a very neat hand. */
const remark = (seed: number): Canvas => {
  const canvas = new Canvas(30, 28);
  for (let line = 0; line < 4; line += 1) {
    let y = 4 + line * 6;
    for (let x = 1; x < (line === 3 ? 16 : 29); x += 1) {
      const next = 4 + line * 6 + Math.round(noise(x, line, 3520 + seed) * 2.6 - 1.3);
      if (noise(x >> 2, line, 3521 + seed) > 0.14) canvas.line(x, y, x, next, 'fire1');
      y = next;
    }
  }
  return canvas;
};

/** One line in the letters of the game, twice as large. */
const printed = (text: string, colour: Colour): Canvas => {
  const letters = Array.from(text).map((letter) => (letter === ' ' ? null : (GLYPHS.get(letter) as Glyph)));
  const width = letters.reduce((sum, glyph) => sum + (glyph === null ? SPACE_WIDTH : (glyph[0] as string).length + 1), 0);
  const canvas = new Canvas(width, GLYPH_HEIGHT);
  let x = 0;
  for (const glyph of letters) {
    if (glyph !== null) canvas.letters(glyph, { '#': colour }, x, 0);
    x += glyph === null ? SPACE_WIDTH : (glyph[0] as string).length + 1;
  }
  return new Canvas(width * 2, GLYPH_HEIGHT * 2).paint((px, py) => canvas.get(px >> 1, py >> 1));
};

/** The title of the book, and what has been added to it by hand. */
const pageTitle = (): Canvas => {
  const [title, edition] = [printed('On Being Beaten', 'ink'), printed('second, revised edition', 'fire1')];
  const canvas = new Canvas(TILE * 16, TILE * 3);
  canvas.draw(title, Math.floor((canvas.width - title.width) / 2), 2).draw(edition, Math.floor((canvas.width - edition.width) / 2), 24);
  return canvas.line(38, 21, canvas.width - 39, 21, 'ink');
};

/** The ribbon of the book. It hangs out at the bottom, and so does whoever follows it. */
const ribbon = (): Canvas =>
  new Canvas(TILE, TILE * 3).paint((x, y) => {
    const middle = 7.5 + Math.sin(y / 9) * 1.4;
    const across = x - middle;
    if (Math.abs(across) > 4) return null;
    if (y > TILE * 3 - 5 && Math.abs(across) < y - (TILE * 3 - 6)) return null;
    if (Math.abs(across) > 3) return 'fire0';
    return across < -1 ? 'fire2' : 'fire1';
  });

/** A strip of card with a tassel. Somebody stopped reading here. */
const bookmark = (): Canvas => {
  const canvas = new Canvas(12, 30).box(1, 6, 10, 23, 'sky1', 'sky0').rect(2, 7, 1, 21, 'sky2').rect(4, 11, 5, 1, 'fire4').rect(4, 25, 5, 1, 'fire4').ellipse(6, 18, 2, 3, 'fire4').set(6, 18, 'sky1');
  return canvas.line(6, 0, 6, 6, 'fire3').line(5, 0, 4, 3, 'fire4').line(7, 0, 8, 3, 'fire4');
};

/** A large book on a small stand, open somewhere near the beginning. */
const openBook = (): Canvas => {
  const canvas = new Canvas(34, 30).rect(15, 16, 4, 11, 'bark1').rect(15, 16, 1, 11, 'bark3').rect(9, 26, 16, 3, 'bark2').rect(9, 26, 16, 1, 'bark3');
  canvas.polygon([[2, 8], [17, 11], [17, 21], [2, 17]], 'fire0').polygon([[32, 8], [17, 11], [17, 21], [32, 17]], 'fire0');
  canvas.polygon([[3, 4], [10, 3], [17, 7], [17, 19], [10, 15], [3, 15]], 'stone4').polygon([[31, 4], [24, 3], [17, 7], [17, 19], [24, 15], [31, 15]], 'stone4');
  canvas.line(17, 7, 17, 19, 'stone2').line(16, 8, 16, 18, 'stone3');
  for (const y of [6, 8, 10, 12]) canvas.line(5, y, 13, y + 2, 'stone2');
  canvas.box(21, 6, 8, 7, 'stone3', 'stone0').set(24, 9, 'fire1').set(25, 9, 'fire1').line(21, 14, 28, 14, 'fire1');
  return canvas.rect(16, 19, 2, 8, 'fire2').outline('ink');
};

/** A comma, a long way from its sentence. */
const lostComma = (): Canvas => {
  const canvas = new Canvas(12, 16).ellipse(6, 5, 3.6, 3.6, 'ink').line(8, 6, 8, 9, 'ink').line(8, 9, 5, 13, 'ink').line(7, 8, 7, 10, 'ink');
  return canvas.set(4, 4, 'stone4').set(7, 4, 'stone4');
};

/** Everything that lies on the pages of the second edition, given the pictures of all enemies. */
export function buildBookProps(enemies: Readonly<Record<string, Canvas>>): Record<string, Canvas> {
  const cast = PLATES.map((name) => enemies[name] as Canvas);
  return {
    ...Object.fromEntries(
      PLATES.flatMap((name, index) => [
        [`plate-${name}`, illustration(cast[index] as Canvas, false)],
        [`plate-${name}-won`, illustration(cast[index] as Canvas, true)],
      ]),
    ),
    'plate-empty': toFollow(),
    'plate-everybody-shut': stuck(),
    'plate-everybody': everybody(cast, false),
    'plate-everybody-won': everybody(cast, true),
    'page-title': pageTitle(),
    writing: writing(62, 3, 0),
    'writing-long': writing(110, 4, 1),
    remark: remark(0),
    'remark-other': remark(1),
    ribbon: ribbon(),
    bookmark: bookmark(),
    'open-book': openBook(),
    'lost-comma': lostComma(),
  };
}

/** A child of Mother Bramble, with a watering can. It takes its work seriously. */
const sapling = (): Canvas => {
  const bark = ['bark0', 'bark1', 'bark2', 'bark3'] as const;
  const leaves = ['leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4'] as const;
  const canvas = sculpt(62, 74, [
    { ramp: bark, balls: [...limb([30, 40, 2, 9], [30, 54, 2, 10], [30, 62, 2, 11]), ...limb([26, 62, 6, 5], [19, 70, 8, 3.4]), ...limb([35, 62, 6, 5], [42, 70, 8, 3.4])], rough: 0.26 },
    { ramp: bark, balls: [...limb([24, 44, 8, 4], [14, 50, 10, 3], [11, 44, 12, 2.4]), ...limb([37, 44, 8, 4], [45, 49, 10, 3], [48, 46, 12, 2.6])], rough: 0.2 },
    { ramp: leaves, balls: [[30, 20, 0, 13], [18, 24, 3, 9], [43, 24, 3, 9], [24, 12, 5, 8], [37, 12, 5, 8], [30, 30, 5, 9]].map(([x, y, z, r]) => ({ x, y, z, r }) as { x: number; y: number; z: number; r: number }), rough: 0.5 },
    { ramp: leaves, balls: [...limb([11, 43, 13, 3], [7, 37, 14, 1])], rough: 0.2 },
  ]).outline('ink');
  // Eyes that are too large for it, and a very small frown
  for (const x of [24, 34]) canvas.ellipse(x + 1, 43, 3.4, 4, 'ink').rect(x, 41, 3, 4, 'fire4').rect(x + 1, 42, 2, 2, 'ink');
  canvas.line(22, 37, 26, 39, 'ink').line(38, 37, 34, 39, 'ink').rect(28, 51, 5, 2, 'ink');
  // The can
  const can = new Canvas(62, 74).box(44, 48, 13, 11, 'sky1', 'sky0').rect(45, 49, 2, 9, 'sky2').line(57, 52, 61, 46, 'sky2').line(57, 53, 61, 47, 'sky0').line(46, 47, 50, 43, 'stone2').line(50, 43, 55, 47, 'stone2');
  return canvas.draw(can.outline('ink'), 0, 0).rect(60, 49, 1, 2, 'sky3').set(61, 53, 'sky3');
};

/** Whoever stands in a battle of the second edition, and was not in the first. */
export function buildBookEnemies(): Record<string, Canvas> {
  return { sapling: sapling() };
}

/** The last trial happens on the paper itself. The lines go on behind it, into the distance. */
const bookPage = (): Canvas => {
  const { width, height } = VIEW;
  return new Canvas(width, height).paint((x, y) => {
    if (y < FLOOR) {
      // The left page stands up like a wall. Whatever is printed on it is about the party.
      const curl = Math.abs(x - width / 2) / (width / 2);
      const shade = (1 - curl) ** 6 * 0.7 + Math.max(0, y / FLOOR - 0.8) * 0.8;
      const line = y % 9;
      const isWritten = line < 2 && y > 8 && y < 80 && x % 192 > 22 && x % 192 < 170 && noise((x + (y - line) * 5) >> 3, y - line, 3530) > 0.16 && noise(x, y, 3531) > 0.4;
      if (Math.abs(x - width / 2) < 1) return 'bark1';
      if (isWritten) return 'stone3';
      return dither(x, y) < shade ? 'bark4' : 'stone4';
    }
    const depth = (y - FLOOR) / (height - FLOOR);
    const across = (x - width / 2) / (0.5 + depth);
    const row = 60 / (depth + 0.14);
    const isRule = row % 22 < 2 + depth * 0.6 && Math.abs(across) > 26 && noise(Math.floor((across + 900) / 9), Math.floor(row / 22), 3532) > 0.2;
    if (Math.abs(across) < 1.2) return 'bark1';
    if (Math.abs(across) < 12 && dither(x, y) > Math.abs(across) / 12) return 'bark3';
    if (isRule && dither(x, y) > 0.3) return 'stone3';
    if (y < FLOOR + 1) return 'bark2';
    if (y < FLOOR + 6) return dither(x, y) > (y - FLOOR) / 6 ? 'bark4' : 'stone4';
    return smooth(x / 30, y / 12, 3533) * 0.34 > dither(x, y) + 0.1 ? 'bark4' : 'stone4';
  });
};

/** Where the last trial takes place. */
export function buildBookBackdrops(): Record<string, Canvas> {
  return { 'book-page': bookPage() };
}
