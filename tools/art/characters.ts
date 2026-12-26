import { Canvas } from './canvas';
import type { Colour } from './palette';

/** The width and height of a walking character. */
export const CHARACTER_SIZE = { width: 16, height: 24 } as const;

type Rows = readonly string[];

/*
 * Bodies are drawn with letters that stand for a role rather than a colour:
 *   k outline   h H j hair (middle, light, dark)   s S z skin (middle, light, dark)
 *   e eyes      c C d clothes (middle, light, dark)   t trim   p P trousers   b boots
 *
 * The front and the back are drawn as a left half and mirrored.
 */

const FRONT_HEAD: Rows = [
  '........',
  '.....kkk',
  '....khhH',
  '...khhHH',
  '...khHHh',
  '..khhhhh',
  '..khhsSS',
  '..khsSSS',
  '..kzSeSS',
  '..kzSeSS',
  '...ksSSS',
  '....kzss',
];

const BACK_HEAD: Rows = [
  '........',
  '.....kkk',
  '....khhH',
  '...khhHH',
  '...khHHh',
  '..khhHhh',
  '..khhhhh',
  '..khhhhh',
  '..kjhhhh',
  '..kjhhhh',
  '...kjjhh',
  '....kjjj',
];

const FRONT_BODY: Rows = [
  '...kkczz',
  '..kcCcct',
  '..kcCccc',
  '..kdkCcc',
  '..kskccc',
  '...kkttt',
  '...kdccc',
  '...kdcdc',
];

const BACK_BODY: Rows = [
  '...kkccc',
  '..kcCccc',
  '..kcCccc',
  '..kdkccc',
  '..kskccc',
  '...kkttt',
  '...kdccc',
  '...kdcdc',
];

const LEGS_STAND: Rows = ['...kkppP', '....kppk', '....kbbk', '....kkkk'];
const LEGS_RAISED: Rows = ['...kkppP', '....kbbk', '....kkkk', '........'];

const SIDE_HEAD: Rows = [
  '................',
  '.....kkkkkk.....',
  '....khhHHhhk....',
  '...khhHHhhhhk...',
  '...khHhhhhhhk...',
  '..khhhhhhhhhhk..',
  '..kSSShhhhhhhk..',
  '..kSSSSjhhhhjk..',
  '..kSeSSzshhhjk..',
  '..kSeSSSshhjk...',
  '...kSSSSzjjjk...',
  '....ksssskkk....',
];

const SIDE_BODY: Rows = [
  '.....kczzck.....',
  '....kcCccdk.....',
  '....kcCccdk.....',
  '....kckccdk.....',
  '....kkskcdk.....',
  '....kttkttk.....',
  '....kcccddk.....',
  '....kcccddk.....',
];

const SIDE_LEGS: readonly Rows[] = [
  ['.....kppPk......', '.....kppPk......', '....kbbbbk......', '....kkkkkk......'],
  ['....kppkPPk.....', '...kppk.kPPk....', '...kbbk..kbbk...', '...kkk....kkk...'],
  ['....kPPkppk.....', '...kPPk.kppk....', '...kbbk..kbbk...', '...kkk....kkk...'],
];

const mirror = (half: string): string => half + Array.from(half).reverse().join('');

const legsOf = (left: Rows, right: Rows): Rows =>
  left.map((row, index) => row + Array.from(right[index] as string).reverse().join(''));

const FRONT_LEGS: readonly Rows[] = [
  legsOf(LEGS_STAND, LEGS_STAND),
  legsOf(LEGS_RAISED, LEGS_STAND),
  legsOf(LEGS_STAND, LEGS_RAISED),
];

/** Extra pieces drawn over the body. Sides are drawn facing left. */
interface Piece {
  readonly front?: Rows;
  readonly back?: Rows;
  readonly side?: Rows;
  readonly top: number;
}

const half = (...rows: string[]): Rows => rows.map(mirror);

const PIECES = {
  beard: {
    top: 9,
    front: half('..kj....', '...kjhhh', '...kjhhh', '....kjhh', '.....kjj'),
    side: ['..kS....', '..khhhhh', '..khhhhj', '...khhjk', '....kkk.'],
  },
  longHair: {
    top: 6,
    front: half('..khh...', '..khh...', '..khz...', '..khz...', '..khk...', '..khjk..', '..khhk..', '...kk...'),
    back: half('..khhhhh', '..khhhhh', '..khhHhh', '..khhHhh', '..khhhhh', '..kjhhhh', '..kjhhhh', '...kjhhh', '....kjjj'),
    side: ['', '', '......hhhhhhhk..', '......hhhhhhjk..', '.......hhhhhjk..', '.......khhhhjk..', '........khhhjk..', '.........kkkk...'],
  },
  bun: {
    top: 0,
    front: half('.....kkk', '....khhH', '....khhh'),
    back: half('.....kkk', '....khhH', '....khhh'),
    side: ['.........kkkk...', '........khhHhk..', '........khhhhk..', '.........khhk...'],
  },
  bald: {
    top: 1,
    front: half('.....kkk', '....ksSS', '...ksSSS', '...ksSSS', '..kjsSSS', '..khsSSS'),
    back: half('.....kkk', '....ksSS', '...ksSSS', '...kssSS', '..kjssss', '..khssss'),
    side: ['.....kkkkkk.....', '....kSSSSssk....', '...kSSSSSsssk...', '...kSSSSSSssk...', '..kSSSSSSsssjk..', '..kSSSSSSshhjk..'],
  },
  cap: {
    top: 0,
    front: half('.....kkk', '....kttt', '...ktttt', '...ktttt', '..kttttt', '..kddddd'),
    back: half('.....kkk', '....kttt', '...ktttt', '...ktttt', '..kttttt', '..kddddd'),
    side: ['.....kkkkkk.....', '....kttttttk....', '...kttttttttk...', '...kttttttttk...', '..kttttttttttk..', '.kddddddddddk...'],
  },
  helmet: {
    top: 0,
    front: half('.....kkk', '....kAAB', '...kAABB', '...kABBB', '..kAAAAA', '..kDDDDD', '..kDA...', '..kDA...'),
    back: half('.....kkk', '....kAAB', '...kAABB', '...kABBB', '..kAAAAA', '..kDDDDD', '..kDAAAA', '..kDAAAA', '..kDDAAA'),
    side: ['.....kkkkkk.....', '....kAABBAAk....', '...kAABBAAADk...', '...kAABAAAADk...', '..kAAAAAAAADDk..', '..kDDDDDDDDDDk..', '......AAAAAADk..', '......DAAAADDk..', '.......DDDDDk...'],
  },
  apron: {
    top: 13,
    front: half('......at', '.....aaa', '.....aaa', '.....aaa', '....aaaa', '.....aaa', '.....aaA', '.....aaA'),
    side: ['', '.....a..........', '.....a..........', '', '', '....kaaa........', '....kaaa........', '....kaaa........'],
  },
  skirt: {
    top: 17,
    front: half('...kkttt', '...kdccc', '..kdcccc', '..kdcdcc', '..kdcdcc', '...kkkbb'),
    back: half('...kkttt', '...kdccc', '..kdcccc', '..kdcdcc', '..kdcdcc', '...kkkbb'),
    side: ['....kttkttk.....', '....kccccdk.....', '...kcccccddk....', '...kccdccddk....', '...kccdccddk....', '....kkbbkkk.....'],
  },
  scarf: {
    top: 11,
    front: half('....ktTT', '...ktttt', '......tt'),
    back: half('....kttt', '...ktttt'),
    side: ['....kTTttkkk....', '....kttttttk....', '.........ttk....'],
  },
} as const satisfies Record<string, Piece>;

/** The looks of one person. */
interface Look {
  readonly hair: readonly [dark: Colour, middle: Colour, light: Colour];
  readonly clothes: readonly [dark: Colour, middle: Colour, light: Colour];
  readonly trim: Colour;
  readonly trimLight?: Colour;
  readonly trousers?: readonly [dark: Colour, light: Colour];
  readonly boots?: Colour;
  readonly apron?: readonly [dark: Colour, light: Colour];
  readonly pieces?: readonly (keyof typeof PIECES)[];
  /** Rows of the body to leave out, which makes a person shorter. */
  readonly without?: readonly number[];
}

const LOOKS: Readonly<Record<string, Look>> = {
  rowan: {
    hair: ['fire0', 'fire1', 'fire2'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire4',
    trimLight: 'stone4',
    trousers: ['bark1', 'bark2'],
    pieces: ['scarf'],
  },
  brannoc: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'bark1',
    apron: ['bark1', 'bark2'],
    pieces: ['bald', 'beard', 'apron'],
  },
  maud: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'stone3',
    trimLight: 'stone4',
    pieces: ['bun', 'skirt', 'scarf'],
  },
  pip: {
    hair: ['bark2', 'bark3', 'bark4'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'fire3',
    without: [13, 16, 18, 21],
  },
  hesper: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['leaf1', 'leaf2', 'leaf3'],
    trim: 'stone4',
    apron: ['stone3', 'stone4'],
    pieces: ['longHair', 'skirt', 'apron'],
  },
  joss: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['bark1', 'fire3', 'fire4'],
    trim: 'plum1',
    trousers: ['plum0', 'plum1'],
    pieces: ['cap', 'beard'],
  },
  tilda: {
    hair: ['fire0', 'fire2', 'fire3'],
    clothes: ['sky0', 'stone1', 'stone2'],
    trim: 'stone4',
    apron: ['stone3', 'stone4'],
    pieces: ['bun', 'skirt', 'apron'],
  },
  corin: {
    hair: ['bark1', 'bark2', 'bark3'],
    clothes: ['stone0', 'stone1', 'stone2'],
    trim: 'fire1',
    trousers: ['stone0', 'stone1'],
    pieces: ['helmet'],
  },
};

/** Everyone who has a walking sprite. */
export const CHARACTER_NAMES: readonly string[] = Object.keys(LOOKS);

const keyOf = (look: Look): Record<string, Colour> => ({
  k: 'ink',
  e: 'ink',
  j: look.hair[0],
  h: look.hair[1],
  H: look.hair[2],
  z: 'skin0',
  s: 'skin1',
  S: 'skin2',
  d: look.clothes[0],
  c: look.clothes[1],
  C: look.clothes[2],
  t: look.trim,
  T: look.trimLight ?? look.trim,
  P: look.trousers?.[0] ?? 'bark0',
  p: look.trousers?.[1] ?? 'bark1',
  b: look.boots ?? 'bark1',
  a: look.apron?.[1] ?? look.trim,
  A: look.pieces?.includes('helmet') === true ? 'stone2' : (look.apron?.[0] ?? look.trim),
  B: 'stone3',
  D: 'stone1',
});

type View = 'front' | 'back' | 'side';

const bodyRows = (view: View, frame: number): Rows => {
  const legs = view === 'side' ? SIDE_LEGS : FRONT_LEGS;
  const upper = {
    front: [...FRONT_HEAD, ...FRONT_BODY].map(mirror),
    back: [...BACK_HEAD, ...BACK_BODY].map(mirror),
    side: [...SIDE_HEAD, ...SIDE_BODY],
  }[view];
  return [...upper, ...(legs[frame] as Rows)];
};

const drawPerson = (look: Look, view: View, frame: number): Canvas => {
  const { width, height } = CHARACTER_SIZE;
  const key = keyOf(look);
  const canvas = new Canvas(width, height).letters(bodyRows(view, frame), key);
  for (const name of look.pieces ?? []) {
    const piece: Piece = PIECES[name];
    canvas.letters(piece[view] ?? [], key, 0, piece.top);
  }

  const without = look.without ?? [];
  const short = new Canvas(width, height);
  let row = height - 1;
  for (let y = height - 1; y >= 0; y -= 1) {
    if (!without.includes(y)) {
      short.draw(canvas.cut(0, y, width, 1), 0, row);
      row -= 1;
    }
  }
  if (frame === 0) {
    return short;
  }
  // The head and shoulders sink a little with every step.
  const split = height - 4;
  return new Canvas(width, height)
    .draw(short.cut(0, split, width, 4), 0, split)
    .draw(short.cut(0, 0, width, split), 0, 1);
};

/** Every picture of every person, named `person/direction/frame`. */
export function buildCharacters(): Record<string, Canvas> {
  const pictures: Record<string, Canvas> = {};
  for (const [name, look] of Object.entries(LOOKS)) {
    for (const frame of [0, 1, 2]) {
      const side = drawPerson(look, 'side', frame);
      pictures[`${name}/down/${frame}`] = drawPerson(look, 'front', frame);
      pictures[`${name}/up/${frame}`] = drawPerson(look, 'back', frame);
      pictures[`${name}/left/${frame}`] = side;
      pictures[`${name}/right/${frame}`] = side.mirrored();
    }
  }
  return pictures;
}
