import { Canvas, dither, noise } from './canvas';
import type { Glyph } from './font';
import type { Colour } from './palette';

/** The size of the whole screen in pixels. */
export const SCREEN = { width: 384, height: 216 } as const;

const SKY: readonly Colour[] = ['dusk', 'sky0', 'plum0', 'plum1', 'fire1', 'fire2', 'fire3', 'fire4'];

/** The height of a mountain range, made of waves that get smaller. */
const ridge = (x: number, seed: number, rough: number): number =>
  Math.sin(x * 0.021 + seed) * 12 +
  Math.sin(x * 0.053 + seed * 3) * 7 +
  Math.abs(((x * 0.11 + seed * 5) % 2) - 1) * 8 +
  (noise(x >> 1, 0, seed) - 0.5) * rough;

const tower = (canvas: Canvas, x: number, top: number, width: number, bottom: number, spire: number): void => {
  canvas.rect(x, top, width, bottom - top, 'ink');
  canvas.rect(x + width - 2, top, 1, bottom - top, 'dusk');
  if (spire > 0) {
    canvas.polygon([[x - 2, top], [x + width / 2, top - spire], [x + width + 2, top]], 'ink');
    canvas.line(x + width / 2, top - spire, x + width / 2, top - spire - 5, 'ink');
    canvas.rect(x + width / 2, top - spire - 5, 5, 2, 'fire1');
  } else {
    for (let at = x - 1; at < x + width; at += 4) canvas.rect(at, top - 3, 2, 3, 'ink');
  }
};

/** Morning, for the sky after everything is over. */
const MORNING: readonly Colour[] = ['sky1', 'sky2', 'sky2', 'sky3', 'sky3', 'fire4', 'fire4', 'stone4'];

/** The friends who stand next to Rowan when he is not alone any more. */
const FRIENDS: readonly { readonly x: number; readonly y: number; readonly hair: Colour; readonly skin: Colour; readonly coat: Colour; readonly trim: Colour }[] = [
  { x: 62, y: 162, hair: 'fire0', skin: 'skin1', coat: 'leaf1', trim: 'leaf2' },
  { x: 78, y: 163, hair: 'bark0', skin: 'bark2', coat: 'stone4', trim: 'sky2' },
  { x: 30, y: 159, hair: 'plum0', skin: 'bark3', coat: 'bark2', trim: 'fire4' },
];

const FRIEND = [
  '...kkkk..',
  '..khhhhk.',
  '..khhhhk.',
  '..khhssk.',
  '...ksssk.',
  '...kkkk..',
  '..kccctk.',
  '.kcccctck',
  '.kccctcck',
  '.kccctcck',
  '.kskcccks',
  '..kccctk.',
  '..kccctk.',
  '..kppppk.',
  '..kppppk.',
  '..kpkkpk.',
  '..kbkkbk.',
  '.kbbkkbbk',
];

/**
 * Castle Aldercrest with the dragon above it: at dusk, with Rowan looking on, or in the
 * morning, with everybody there and a dragon that belongs to nobody.
 */
export function titleScene(isFree = false): Canvas {
  const sky = isFree ? MORNING : SKY;
  const { width, height } = SCREEN;
  const canvas = new Canvas(width, height);
  const horizon = 168;
  canvas.paint((x, y) => {
    const t = Math.min(1, y / horizon) ** 1.25 * (sky.length - 1);
    const step = Math.floor(t + dither(x, y));
    return sky[Math.min(sky.length - 1, step)] as Colour;
  });

  // Stars, then a low sun
  for (let index = 0; index < (isFree ? 0 : 70); index += 1) {
    const x = Math.floor(noise(index, 0, 200) * width);
    const y = Math.floor(noise(index, 1, 200) ** 1.6 * 80);
    canvas.set(x, y, noise(index, 2, 200) > 0.7 ? 'stone4' : 'stone2');
  }
  canvas.paint((x, y, current) => {
    const far = Math.hypot(x - 286, y - 128);
    if (far < 30) return 'stone4';
    if (far < 32) return 'fire4';
    return far < 58 && dither(x, y) > (far - 30) / 28 ? 'fire4' : current;
  });

  // Clouds
  for (const [cx, cy, size] of [[70, 92, 46], [168, 112, 34], [340, 84, 40], [250, 66, 26]] as const) {
    canvas.paint((x, y, current) => {
      const across = Math.abs(x - cx) / size;
      const lift = (noise(x >> 3, cy, 210) + noise(x >> 2, cy, 211)) * 3;
      const top = cy - (1 - across ** 2) * 4 - lift * (1 - across);
      if (across > 1 || y < top || y > cy + 2) return current;
      if (isFree) return y < top + 1.5 ? 'stone4' : 'sky3';
      return y < top + 1.5 ? 'fire3' : 'plum1';
    });
  }

  // Mountains
  canvas.paint((x, y, current) => {
    const far = 138 - ridge(x, 1.3, 3);
    const near = 158 - ridge(x, 4.1, 4) * 0.8;
    if (y > near) return y < near + 1.5 ? (isFree ? 'leaf1' : 'plum1') : isFree ? 'sky0' : 'plum0';
    if (y > far) return y < far + 1.5 ? (isFree ? 'fire4' : 'fire2') : dither(x, y) > 0.8 ? (isFree ? 'sky0' : 'plum0') : isFree ? 'sky1' : 'plum1';
    return current;
  });

  // The hill and the castle
  canvas.paint((x, y, current) => {
    const hill = 200 - Math.exp(-(((x - 270) / 62) ** 2)) * 48 - Math.sin(x * 0.03) * 3;
    return y > hill ? (y < hill + 1 ? 'dusk' : 'ink') : current;
  });
  tower(canvas, 232, 132, 14, 190, 16);
  tower(canvas, 294, 130, 14, 190, 18);
  tower(canvas, 246, 142, 48, 190, 0);
  tower(canvas, 260, 106, 20, 190, 24);
  tower(canvas, 250, 122, 9, 190, 11);
  tower(canvas, 281, 118, 9, 190, 12);
  tower(canvas, 218, 156, 10, 194, 9);
  tower(canvas, 312, 154, 10, 194, 9);
  canvas.rect(222, 166, 94, 28, 'ink');
  for (const [x, y] of [[238, 142], [300, 140], [267, 114], [272, 114], [269, 128], [254, 130], [285, 126], [256, 152], [270, 152], [284, 152], [222, 164], [316, 162]] as const) {
    canvas.rect(x, y, 2, 4, 'fire4').set(x, y + 3, 'fire3');
  }

  // Foreground, with Rowan looking on
  canvas.paint((x, y, current) => {
    const cliff = x < 120 ? 178 + (x / 120) ** 3 * 34 + Math.sin(x * 0.2) * 1.2 : 210 + Math.sin(x * 0.08) * 2;
    if (y > cliff) return 'ink';
    const blade = noise(x, 0, 220) * 5;
    return y > cliff - blade && x < 118 ? 'ink' : current;
  });
  canvas
    .letters(
      [
        '....kkkk.........',
        '...krrrrk........',
        '...krrRRRk.......',
        '...krrRssk.......',
        '....krsssk.......',
        '..yyykkkk........',
        'yyYYyccck........',
        'yYYyyccCCk.......',
        '.yy.kccCCkk.....w',
        '..y.kcccckssk..w.',
        '....kttttkkskww..',
        '....kdccck.kbw...',
        '....kdcdck.b.....',
        '....kppppk.......',
        '....kppppk.......',
        '....kpkkpk.......',
        '....kbkkbk.......',
        '...kbbkkbbk......',
      ],
      { k: 'ink', r: 'fire1', R: 'fire2', s: 'skin1', c: 'sky1', C: 'sky2', d: 'sky0', y: 'fire3', Y: 'fire4', t: 'fire4', p: 'bark1', b: 'bark0', w: 'stone4' },
      44,
      160,
    );

  for (const { x, y, hair, skin, coat, trim } of isFree ? FRIENDS : []) {
    canvas.letters(FRIEND, { k: 'ink', h: hair, s: skin, c: coat, t: trim, p: 'bark1', b: 'bark0' }, x, y);
  }

  // The dragon
  const dragon: readonly (readonly (readonly [number, number])[])[] = [
    [[150, 92], [164, 86], [178, 88], [196, 94], [214, 92], [232, 96], [246, 90], [234, 101], [214, 100], [196, 103], [178, 100], [166, 96], [156, 98], [147, 96]],
    [[176, 90], [170, 70], [152, 54], [178, 60], [196, 50], [198, 68], [214, 66], [204, 80], [200, 94]],
    [[186, 92], [196, 76], [222, 60], [218, 74], [238, 72], [224, 84], [204, 96]],
    [[243, 91], [252, 85], [251, 94]],
    [[152, 90], [158, 82], [160, 88]],
    [[182, 100], [178, 109], [186, 103]],
    [[206, 100], [204, 110], [212, 102]],
  ];
  for (const corners of dragon) canvas.polygon(corners, 'ink');
  if (isFree) {
    // The sun behind it shines through its wings, and along its back.
    canvas.paint((x, y, current) => {
      const isBody = current === 'ink' && y < 112 && x > 140 && x < 256;
      if (!isBody) return current;
      return y < 86 ? (dither(x, y) > 0.55 ? 'fire3' : 'fire2') : y > 98 ? 'fire4' : dither(x, y) > 0.7 ? 'fire2' : 'fire1';
    });
  }
  canvas.line(178, 62, 180, 88, 'fire0').line(196, 54, 188, 90, 'fire0').line(220, 62, 200, 90, 'fire0');
  canvas.set(152, 93, 'fire4').set(153, 93, 'fire4');
  return canvas;
}

/** The small G closes up into a 6 when it is enlarged, so the big one is drawn anew. */
const BIG_LETTERS: Readonly<Record<string, Glyph>> = {
  G: ['.####', '#....', '#....', '#..##', '#...#', '#...#', '.####'],
};

/** Big carved letters, made by smoothing the small font and adding light and shadow. */
export function carve(text: string, glyphs: ReadonlyMap<string, Glyph>, gap: number): Canvas {
  const letters = Array.from(text).map((letter) => {
    const glyph = BIG_LETTERS[letter] ?? glyphs.get(letter);
    if (glyph === undefined) return new Canvas(12, 40);
    const rows = glyph.slice(0, 7);
    // Upright strokes are drawn twice as wide, which makes the letters heavy.
    const small = new Canvas((rows[0] as string).length + 1, 7);
    rows.forEach((row, y) => {
      Array.from(row).forEach((mark, x) => {
        if (mark === '#') small.set(x, y, 'stone4').set(x + 1, y, 'stone4');
      });
    });
    return small.doubled().doubled();
  });
  const width = letters.reduce((sum, letter) => sum + letter.width + gap, 0) - gap + 8;
  const shape = new Canvas(width, 38);
  let x = 4;
  for (const letter of letters) {
    shape.draw(letter, x, 4);
    x += letter.width + gap;
  }
  const bands: readonly Colour[] = ['stone4', 'fire4', 'fire4', 'fire3', 'fire2', 'fire1'];
  const face = new Canvas(width, 38).paint((px, py) => {
    if (shape.get(px, py) === null) return null;
    if (shape.get(px, py - 1) === null || shape.get(px - 1, py) === null) return 'stone4';
    if (shape.get(px, py + 1) === null || shape.get(px + 1, py) === null) return 'fire0';
    const t = ((py - 4) / 28) * (bands.length - 1);
    return bands[Math.min(bands.length - 1, Math.floor(t + dither(px, py) * 0.9))] as Colour;
  });
  const outlined = face.outline('ink').outline('ink');
  return new Canvas(width, 38).paint((px, py) => outlined.get(px, py) ?? (outlined.get(px - 1, py - 2) === null ? null : 'ink'));
}
