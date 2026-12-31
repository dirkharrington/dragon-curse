import { Canvas } from './canvas';
import type { Colour } from './palette';

/** The width and height of a walking character. */
export const CHARACTER_SIZE = { width: 16, height: 24 } as const;

type Rows = readonly string[];

/*
 * Bodies are drawn with letters that stand for a role rather than a colour:
 *   k outline   h H j hair (middle, light, dark)   s S z skin (middle, light, dark)
 *   e eyes      c C d clothes (middle, light, dark)   t trim   p P trousers   b boots
 *   A B D steel   q r R cape (dark, middle, light)   G gold   w W glass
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
  crown: {
    top: 0,
    front: half('....k.k.', '...kGkGk', '...kGGGR', '...kGGGG'),
    back: half('....k.k.', '...kGkGk', '...kGGGG', '...kGGGG'),
    side: ['....k.kk.k.k....', '...kGkGGkGkGk...', '...kGGRGGGGGk...', '...kGGGGGGGGk...'],
  },
  hood: {
    top: 0,
    front: half('.....kkk', '....kctC', '...kccCC', '...kcCcc', '..kccctt', '..kcctk.', '..kct...', '..kct...', '..kct...', '..kcct..', '...kcct.', '...kkcct'),
    back: half('.....kkk', '....kccC', '...kccCC', '...kcCCc', '..kccccc', '..kccccc', '..kccccc', '..kccccc', '..kdcccc', '..kdcccc', '...kdccc', '...kkddd'),
    side: ['.....kkkkkk.....', '....kccCCccck...', '...kccCCcccck...', '...kcCcccccck...', '..ktccccccccck..', '..kttcccccccck..', '....tccccccck...', '....tccccccck...', '....tccccccck...', '....tccccccdk...', '...ktcccccddk...', '....kttccddk....'],
  },
  plume: {
    top: 0,
    front: half('......rr', '.....krR', '......kr'),
    back: half('......rr', '.....krR', '......rr', '......rr', '......kr'),
    side: ['......rrrrr.....', '....krRRrrrrr...', '.....kkkkrrrrk..', '..........rrrk..', '...........rrk..', '...........kk...'],
  },
  cape: {
    top: 12,
    front: half('..kr....', '..kr....', '..kr....', '..kr....', '..kr....', '..kr....', '..kr....', '...k....'),
    back: half('...krrrr', '..krrRrr', '..krrRrr', '..krrRrr', '..krrRrr', '..krrRrr', '..krrRrr', '..kqrrrr', '..kqqrrr', '...kqqqq'),
    side: ['.........rrk....', '.........rrrk...', '.........rrrk...', '.........rrrk...', '.........rrrrk..', '.........rrrrk..', '.........rrrrk..', '.........qrrrk..', '.........qqrrk..', '..........kkk...'],
  },
  glasses: {
    top: 8,
    front: half('....wew.', '....wewk'),
    side: ['..wew...........', '..wewkkk........'],
  },
  headscarf: {
    top: 1,
    front: half('.....kkk', '....kttT', '...kttTT', '...ktttt', '..kttttt'),
    back: half('.....kkk', '....kttT', '...kttTT', '...ktttt', '..kttttt', '..kttttt', '...kttkt'),
    side: ['.....kkkkkk.....', '....kttTTttk....', '...kttTTttttk...', '...ktTtttttttk..', '..ktttttttttttk.', '..........ktttk.', '...........kkk..'],
  },
  earmuffs: {
    top: 0,
    front: half('.....RRR', '....R...', '...R....', '...R....', '..R.....', '..R.....', '.kRR....', '.kRRR...', '.kRR....', '..kk....'),
    back: half('.....RRR', '....R...', '...R....', '...R....', '..R.....', '..R.....', '.kRR....', '.kRRR...', '.kRR....', '..kk....'),
    side: ['.......RR.......', '.......RR.......', '.......RR.......', '.......RR.......', '.......RR.......', '......kRRk......', '.....kRRRRk.....', '.....kRRRRk.....', '......kRRk......'],
  },
  moustache: {
    top: 10,
    front: half('.....hhh', '....hh.k'),
    side: ['..khhh..........', '..khh...........'],
  },
  visor: {
    top: 7,
    front: half('..kDAAAA', '..kDkkkk', '..kDAkAA', '...kAAAA', '....kDAA'),
    side: ['..kAAAAAAAAADk..', '..kkkkkkAAADDk..', '..kAkAAAAADDk...', '...kAAAADDDk....', '....kDDDkkk.....'],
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
  /** The colours of a cape or a plume. */
  readonly cape?: readonly [dark: Colour, middle: Colour, light: Colour];
  /** What a face looks like, for people who have not been alive for a while. */
  readonly skin?: readonly [dark: Colour, middle: Colour, light: Colour];
  readonly steel?: readonly [dark: Colour, middle: Colour, light: Colour];
  readonly pieces?: readonly (keyof typeof PIECES)[];
  /** Rows of the body to leave out, which makes a person shorter. */
  readonly without?: readonly number[];
}

/** Somebody as the second edition shows them: paper, ink, and one thing in red. */
const PRINTED = {
  hair: ['ink', 'ink', 'stone0'],
  clothes: ['stone0', 'stone4', 'stone4'],
  trim: 'fire1',
  trimLight: 'fire2',
  trousers: ['stone0', 'stone3'],
  boots: 'ink',
  apron: ['stone2', 'stone4'],
  cape: ['ink', 'stone1', 'stone3'],
  skin: ['stone2', 'stone4', 'stone4'],
} as const satisfies Look;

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

  // The capital
  aldric: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'fire4',
    cape: ['sky0', 'sky1', 'sky2'],
    pieces: ['skirt', 'cape', 'beard', 'crown'],
  },
  maren: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire4',
    trimLight: 'stone4',
    pieces: ['longHair', 'skirt', 'crown'],
  },
  morrow: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['stone1', 'stone2', 'stone3'],
    trim: 'fire4',
    cape: ['fire0', 'fire1', 'fire2'],
    trousers: ['stone0', 'stone1'],
    pieces: ['cape', 'helmet', 'plume', 'moustache'],
  },
  ilse: {
    hair: ['stone1', 'stone3', 'stone4'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'bark4',
    pieces: ['bun', 'skirt', 'glasses'],
  },
  orla: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['bark2', 'bark3', 'bark4'],
    trim: 'fire1',
    trimLight: 'fire2',
    apron: ['bark0', 'bark1'],
    skin: ['bark1', 'skin0', 'skin1'],
    pieces: ['headscarf', 'apron'],
  },
  fenn: {
    hair: ['fire0', 'fire1', 'fire2'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'fire3',
    trimLight: 'fire4',
    pieces: ['hood', 'skirt'],
  },
  hobb: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['stone0', 'stone1', 'stone2'],
    trim: 'bark3',
    apron: ['bark2', 'bark3'],
    pieces: ['bald', 'moustache', 'apron'],
  },
  nettie: {
    hair: ['fire1', 'fire2', 'fire3'],
    clothes: ['leaf1', 'leaf2', 'leaf3'],
    trim: 'plum1',
    apron: ['stone3', 'stone4'],
    pieces: ['longHair', 'skirt', 'glasses', 'apron'],
  },
  dorrit: {
    hair: ['stone0', 'stone1', 'stone2'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'fire4',
    apron: ['stone3', 'stone4'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['bun', 'skirt', 'apron'],
  },
  guard: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire4',
    trousers: ['stone0', 'stone1'],
    pieces: ['helmet'],
  },
  ottoline: {
    hair: ['bark2', 'bark4', 'fire4'],
    clothes: ['plum0', 'plum2', 'stone4'],
    trim: 'fire4',
    trimLight: 'stone4',
    pieces: ['longHair', 'skirt', 'scarf'],
  },
  perrin: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['fire1', 'fire2', 'fire3'],
    trim: 'sky2',
    skin: ['bark1', 'skin0', 'skin1'],
    without: [13, 16, 18, 21],
  },
  wilmot: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark1', 'bark2', 'bark3'],
    trim: 'leaf1',
    trousers: ['stone0', 'stone1'],
    pieces: ['cap', 'moustache'],
  },

  // Below the castle, and far above it
  halvard: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['sky0', 'stone1', 'sky2'],
    trim: 'sky3',
    cape: ['ink', 'sky0', 'sky1'],
    trousers: ['stone0', 'stone1'],
    boots: 'stone0',
    skin: ['sky0', 'sky1', 'sky3'],
    steel: ['stone0', 'stone1', 'stone3'],
    pieces: ['cape', 'helmet', 'visor', 'plume'],
  },

  // Thornwood
  wren: {
    hair: ['bark0', 'fire0', 'fire1'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'bark3',
    trimLight: 'bark4',
    trousers: ['bark1', 'bark2'],
    cape: ['ink', 'leaf0', 'leaf1'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['longHair', 'cape', 'scarf'],
  },
  alder: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['leaf1', 'bark2', 'bark3'],
    trim: 'stone4',
    trousers: ['leaf0', 'leaf1'],
    pieces: ['glasses', 'moustache', 'bald'],
  },
  tobin: {
    hair: ['bark1', 'bark3', 'bark4'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'stone4',
    apron: ['stone3', 'stone4'],
    pieces: ['beard', 'apron'],
  },
  ebba: {
    hair: ['bark2', 'bark4', 'fire4'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'bark1',
    apron: ['bark0', 'bark1'],
    pieces: ['headscarf', 'apron'],
  },
  sorrel: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['leaf0', 'leaf2', 'leaf3'],
    trim: 'bark4',
    skin: ['bark1', 'bark2', 'skin1'],
    apron: ['plum1', 'plum2'],
    pieces: ['longHair', 'skirt', 'apron'],
  },
  midge: {
    hair: ['fire0', 'fire2', 'fire3'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'fire4',
    pieces: ['bun', 'skirt'],
    without: [13, 16, 18, 21],
  },
  bram: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark0', 'bark1', 'bark2'],
    trim: 'fire2',
    trousers: ['stone0', 'stone1'],
    pieces: ['cap', 'beard', 'scarf'],
  },
  linnet: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['fire0', 'fire2', 'fire3'],
    trim: 'stone4',
    trimLight: 'stone4',
    pieces: ['bun', 'skirt', 'scarf'],
  },
  jory: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire3',
    trousers: ['stone0', 'stone1'],
    cape: ['ink', 'dusk', 'sky0'],
    pieces: ['cap', 'cape'],
  },

  // The four of them, once they have seen how they look in a book
  'rowan-printed': { ...PRINTED, pieces: ['scarf'] },
  'wren-printed': { ...PRINTED, pieces: ['longHair', 'cape', 'scarf'] },
  'osric-printed': { ...PRINTED, pieces: ['beard', 'skirt', 'scarf'] },
  'tamsin-printed': { ...PRINTED, trim: 'stone1', apron: ['fire1', 'fire2'], pieces: ['longHair', 'apron', 'glasses'] },

  // Saltwick
  osric: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['stone1', 'stone3', 'stone4'],
    trim: 'fire1',
    trimLight: 'fire2',
    apron: ['sky1', 'sky2'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['beard', 'skirt', 'scarf'],
  },
  marga: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['dusk', 'stone0', 'stone1'],
    trim: 'fire4',
    pieces: ['bun', 'skirt', 'glasses'],
  },
  tarn: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['sky0', 'sky1', 'sky1'],
    trim: 'bark3',
    trousers: ['bark0', 'bark1'],
    cape: ['ink', 'dusk', 'stone0'],
    skin: ['skin0', 'skin0', 'skin1'],
    pieces: ['longHair', 'cape', 'cap'],
  },
  posy: {
    hair: ['bark3', 'fire4', 'stone4'],
    clothes: ['sky1', 'sky2', 'sky3'],
    trim: 'stone4',
    apron: ['stone3', 'stone4'],
    pieces: ['bun', 'skirt', 'apron'],
  },
  thora: {
    hair: ['fire0', 'fire1', 'fire2'],
    clothes: ['bark0', 'bark1', 'bark2'],
    trim: 'stone3',
    trousers: ['stone0', 'stone1'],
    apron: ['bark2', 'bark3'],
    pieces: ['headscarf', 'apron'],
  },
  barnaby: {
    hair: ['fire1', 'fire2', 'fire3'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'bark4',
    apron: ['stone3', 'stone4'],
    pieces: ['bald', 'moustache', 'apron'],
  },
  nat: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['stone2', 'fire4', 'stone4'],
    trim: 'sky1',
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['cap'],
    without: [13, 16, 18, 21],
  },
  pell: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark2', 'fire3', 'fire4'],
    trim: 'bark1',
    trousers: ['stone0', 'stone1'],
    pieces: ['beard', 'bald'],
  },
  sailor: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['stone3', 'stone4', 'stone4'],
    trim: 'sky1',
    trousers: ['sky0', 'sky1'],
    pieces: ['cap'],
  },
  dov: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'stone4',
    trousers: ['stone0', 'stone1'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['beard', 'scarf'],
  },
  keeper: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['sky0', 'bark2', 'bark3'],
    trim: 'sky2',
    trousers: ['sky0', 'sky1'],
    boots: 'stone0',
    skin: ['sky0', 'sky1', 'sky2'],
    pieces: ['beard', 'hood'],
  },

  // Dunmarrow
  samira: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire4',
    trimLight: 'stone4',
    cape: ['fire0', 'fire1', 'fire2'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['longHair', 'skirt', 'cape'],
  },
  qadir: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'fire4',
    trimLight: 'fire4',
    trousers: ['bark1', 'fire3'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['headscarf', 'beard'],
  },
  lulu: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['fire1', 'fire2', 'fire3'],
    trim: 'sky3',
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['longHair', 'skirt'],
    without: [13, 16, 18, 21],
  },
  bes: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'stone4',
    apron: ['stone3', 'stone4'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['bald', 'beard', 'apron'],
  },
  baraka: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark2', 'bark3', 'bark4'],
    trim: 'fire1',
    trousers: ['bark1', 'bark2'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['headscarf', 'beard'],
  },
  nour: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['leaf0', 'leaf2', 'leaf3'],
    trim: 'fire3',
    trimLight: 'fire4',
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['headscarf', 'skirt', 'scarf'],
  },
  nobody: {
    hair: ['sky2', 'sky3', 'stone4'],
    clothes: ['stone2', 'stone3', 'stone4'],
    trim: 'sky3',
    trousers: ['stone2', 'stone3'],
    skin: ['sky2', 'sky3', 'stone4'],
    pieces: ['longHair', 'beard'],
  },
  tamsin: {
    hair: ['ink', 'plum0', 'plum1'],
    clothes: ['dusk', 'sky0', 'sky1'],
    trim: 'fire4',
    trousers: ['bark0', 'bark1'],
    apron: ['bark1', 'bark2'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['longHair', 'apron', 'glasses'],
  },
  kester: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['stone2', 'stone4', 'stone4'],
    trim: 'fire4',
    trousers: ['sky0', 'sky1'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['cap', 'moustache'],
  },
  halla: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'fire4',
    cape: ['stone2', 'stone3', 'stone4'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['bun', 'skirt', 'cape'],
  },
  idris: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'stone3',
    apron: ['bark0', 'bark1'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['beard', 'apron'],
  },
  porter: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['bark1', 'bark3', 'bark4'],
    trim: 'fire1',
    trousers: ['stone0', 'stone1'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['headscarf', 'beard'],
  },
  weaver: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['leaf0', 'leaf2', 'leaf3'],
    trim: 'stone4',
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['longHair', 'skirt'],
  },
  clerk: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['dusk', 'sky0', 'sky1'],
    trim: 'fire4',
    trousers: ['dusk', 'stone0'],
    pieces: ['glasses'],
  },
  safi: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['leaf0', 'leaf1', 'sky2'],
    trim: 'fire3',
    trimLight: 'fire4',
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['headscarf', 'skirt'],
  },
  tull: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark0', 'bark1', 'bark2'],
    trim: 'stone4',
    trimLight: 'stone4',
    trousers: ['stone0', 'stone1'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['beard', 'bald', 'scarf'],
  },
  nima: {
    hair: ['bark0', 'fire0', 'fire1'],
    clothes: ['fire1', 'fire3', 'fire4'],
    trim: 'sky1',
    apron: ['stone3', 'stone4'],
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['bun', 'skirt', 'apron'],
  },
  juno: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire4',
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['bun', 'skirt'],
    without: [13, 16, 18, 21],
  },
  bo: {
    hair: ['fire0', 'fire1', 'fire2'],
    clothes: ['stone2', 'stone4', 'stone4'],
    trim: 'leaf1',
    pieces: ['cap'],
    without: [13, 16, 18, 21],
  },
  mab: {
    hair: ['bark1', 'bark3', 'bark4'],
    clothes: ['fire0', 'fire2', 'fire3'],
    trim: 'stone4',
    skin: ['bark1', 'bark2', 'skin1'],
    pieces: ['longHair', 'skirt'],
    without: [13, 16, 18, 21],
  },
  odo: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['stone0', 'stone1', 'stone2'],
    trim: 'fire2',
    trousers: ['bark0', 'bark1'],
    skin: ['bark0', 'bark1', 'bark2'],
    pieces: ['cap', 'beard'],
  },
  bettany: {
    hair: ['fire0', 'fire1', 'fire2'],
    clothes: ['dusk', 'stone0', 'stone1'],
    trim: 'fire4',
    trimLight: 'fire4',
    trousers: ['dusk', 'stone0'],
    boots: 'bark0',
    pieces: ['helmet', 'scarf'],
  },
  joren: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['dusk', 'sky0', 'sky1'],
    trim: 'bark3',
    trousers: ['dusk', 'stone0'],
    skin: ['bark0', 'bark1', 'bark2'],
    boots: 'bark0',
    pieces: ['helmet'],
  },
  miner: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['dusk', 'stone0', 'stone1'],
    trim: 'bark2',
    trousers: ['dusk', 'stone0'],
    boots: 'bark0',
    pieces: ['helmet', 'beard'],
  },
  jem: {
    hair: ['bark1', 'bark3', 'bark4'],
    clothes: ['bark0', 'bark1', 'bark2'],
    trim: 'fire2',
    trousers: ['dusk', 'stone0'],
    boots: 'bark0',
    pieces: ['helmet', 'moustache'],
  },
  ada: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['dusk', 'stone0', 'stone1'],
    trim: 'leaf2',
    trousers: ['dusk', 'stone0'],
    apron: ['bark1', 'bark2'],
    skin: ['bark1', 'bark2', 'skin1'],
    boots: 'bark0',
    pieces: ['helmet', 'apron', 'longHair'],
  },
  marrick: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['fire0', 'bark0', 'bark1'],
    trim: 'stone3',
    trousers: ['dusk', 'stone0'],
    skin: ['bark1', 'bark2', 'skin1'],
    boots: 'bark0',
    pieces: ['helmet', 'scarf'],
  },
  hatty: {
    hair: ['fire0', 'fire2', 'fire3'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'bark4',
    trousers: ['dusk', 'stone0'],
    apron: ['bark0', 'bark1'],
    boots: 'bark0',
    pieces: ['headscarf', 'apron'],
  },
  bassett: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark0', 'bark1', 'bark2'],
    trim: 'stone2',
    trousers: ['dusk', 'stone0'],
    boots: 'bark0',
    pieces: ['beard', 'bald', 'glasses'],
  },
  oske: {
    hair: ['ink', 'dusk', 'bark0'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'bark3',
    trousers: ['dusk', 'stone0'],
    skin: ['bark0', 'bark1', 'bark2'],
    boots: 'bark0',
    pieces: ['helmet'],
  },

  // Frostgate, where nobody takes off a hat before May
  hjalmar: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['sky0', 'stone0', 'stone1'],
    trim: 'stone4',
    trousers: ['dusk', 'stone0'],
    steel: ['sky1', 'sky2', 'sky3'],
    pieces: ['helmet', 'beard', 'scarf'],
  },
  birna: {
    hair: ['fire1', 'fire2', 'fire3'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'stone4',
    apron: ['bark3', 'bark4'],
    pieces: ['bun', 'skirt', 'apron', 'scarf'],
  },
  gyda: {
    hair: ['bark3', 'bark4', 'fire4'],
    clothes: ['bark0', 'bark1', 'bark2'],
    trim: 'stone4',
    apron: ['stone0', 'stone1'],
    pieces: ['longHair', 'apron'],
  },
  torvald: {
    hair: ['bark1', 'stone1', 'stone2'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'bark4',
    trousers: ['bark0', 'bark1'],
    pieces: ['beard', 'scarf'],
  },
  liv: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'stone4',
    pieces: ['longHair', 'skirt', 'scarf'],
  },
  inge: {
    hair: ['bark3', 'bark4', 'fire4'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'stone4',
    pieces: ['bun', 'skirt', 'scarf'],
    without: [13, 16, 18],
  },
  ulf: {
    hair: ['bark3', 'bark4', 'fire4'],
    clothes: ['fire1', 'fire2', 'fire3'],
    trim: 'stone4',
    pieces: ['scarf'],
    without: [13, 16, 18, 21],
  },
  runa: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['dusk', 'plum0', 'plum1'],
    trim: 'stone3',
    trimLight: 'stone4',
    pieces: ['headscarf', 'skirt', 'glasses'],
  },
  olaf: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark2', 'bark3', 'bark4'],
    trim: 'fire4',
    trousers: ['bark0', 'bark1'],
    pieces: ['hood', 'moustache'],
  },
  fisher: {
    hair: ['bark0', 'bark1', 'bark2'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire2',
    trousers: ['dusk', 'stone0'],
    pieces: ['cap', 'scarf'],
  },
  dagny: {
    hair: ['fire0', 'bark1', 'bark2'],
    clothes: ['stone2', 'stone3', 'stone4'],
    trim: 'fire2',
    apron: ['stone3', 'stone4'],
    pieces: ['bun', 'skirt', 'apron'],
  },
  isvarra: {
    hair: ['stone3', 'stone4', 'stone4'],
    clothes: ['sky1', 'sky2', 'sky3'],
    trim: 'stone4',
    skin: ['stone2', 'stone3', 'stone4'],
    cape: ['sky0', 'sky1', 'sky2'],
    pieces: ['longHair', 'skirt', 'cape'],
  },
  signe: {
    hair: ['bark1', 'bark2', 'bark3'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'fire4',
    pieces: ['longHair', 'skirt'],
    without: [13, 16, 18, 21],
  },

  // The last camp, where everybody has ash on the collar
  quill: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['dusk', 'plum0', 'plum1'],
    trim: 'stone4',
    trousers: ['dusk', 'stone0'],
    pieces: ['earmuffs', 'glasses', 'scarf'],
  },
  ottilie: {
    hair: ['fire0', 'fire1', 'fire2'],
    clothes: ['stone2', 'stone3', 'stone4'],
    trim: 'plum2',
    apron: ['leaf1', 'leaf2'],
    pieces: ['bun', 'skirt', 'apron'],
  },
  sigge: {
    hair: ['bark2', 'bark3', 'bark4'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'fire3',
    trousers: ['bark0', 'bark1'],
    pieces: ['cap', 'moustache', 'scarf'],
  },
  hadda: {
    hair: ['stone0', 'stone1', 'stone2'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'fire4',
    apron: ['bark0', 'bark1'],
    pieces: ['bun', 'apron'],
  },

  // The warm valley
  sefa: {
    hair: ['stone3', 'stone4', 'stone4'],
    clothes: ['leaf0', 'leaf1', 'leaf2'],
    trim: 'fire3',
    trimLight: 'fire4',
    pieces: ['bun', 'skirt', 'scarf'],
  },
  ansel: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['bark1', 'bark2', 'bark3'],
    trim: 'leaf3',
    trousers: ['leaf0', 'leaf1'],
    apron: ['leaf1', 'leaf2'],
    pieces: ['hood', 'beard'],
  },
  // The moor, the Spire, and whoever comes down from it
  pettibone: {
    hair: ['stone1', 'stone2', 'stone3'],
    clothes: ['plum0', 'plum1', 'plum2'],
    trim: 'fire4',
    trimLight: 'stone4',
    apron: ['bark2', 'bark4'],
    pieces: ['headscarf', 'skirt', 'apron'],
  },
  perpetua: {
    hair: ['ink', 'dusk', 'stone0'],
    clothes: ['stone1', 'stone3', 'stone4'],
    trim: 'plum1',
    pieces: ['bun', 'skirt', 'glasses'],
  },
  // The First Forge, and the cellar of the Spire
  una: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['fire0', 'fire1', 'fire2'],
    trim: 'skin1',
    trousers: ['dusk', 'stone0'],
    apron: ['bark2', 'bark3'],
    pieces: ['bun', 'apron'],
  },
  'una-dusty': {
    hair: ['stone1', 'stone1', 'stone2'],
    clothes: ['dusk', 'stone0', 'stone1'],
    trim: 'stone2',
    skin: ['stone1', 'stone2', 'stone3'],
    trousers: ['ink', 'dusk'],
    apron: ['stone0', 'stone1'],
    pieces: ['bun', 'apron'],
  },
  petra: {
    hair: ['ink', 'bark0', 'bark1'],
    clothes: ['stone1', 'stone2', 'stone3'],
    trim: 'leaf3',
    skin: ['bark1', 'bark2', 'skin1'],
    apron: ['bark3', 'bark4'],
    pieces: ['headscarf', 'apron'],
  },
  'robin-faint': {
    hair: ['dusk', 'plum0', 'plum1'],
    clothes: ['dusk', 'sky0', 'plum0'],
    trim: 'plum1',
    skin: ['dusk', 'plum0', 'plum1'],
    without: [13, 16, 18, 21],
  },
  robin: {
    hair: ['bark1', 'bark2', 'bark3'],
    clothes: ['sky0', 'sky1', 'sky2'],
    trim: 'fire2',
    without: [13, 16, 18, 21],
  },
  vezarin: {
    hair: ['stone2', 'stone3', 'stone4'],
    clothes: ['dusk', 'plum0', 'plum1'],
    trim: 'fire4',
    pieces: ['longHair', 'skirt', 'beard'],
  },
  linde: {
    hair: ['bark3', 'bark4', 'fire4'],
    clothes: ['fire1', 'fire2', 'fire3'],
    trim: 'leaf2',
    pieces: ['longHair', 'scarf'],
    without: [13, 16, 18, 21],
  },
};

/** Everyone who has a walking sprite. */
export const CHARACTER_NAMES: readonly string[] = Object.keys(LOOKS);

const keyOf = (look: Look): Record<string, Colour | undefined> => ({
  k: 'ink',
  e: 'ink',
  j: look.hair[0],
  h: look.hair[1],
  H: look.hair[2],
  z: look.skin?.[0] ?? 'skin0',
  s: look.skin?.[1] ?? 'skin1',
  S: look.skin?.[2] ?? 'skin2',
  d: look.clothes[0],
  c: look.clothes[1],
  C: look.clothes[2],
  t: look.trim,
  T: look.trimLight ?? look.trim,
  P: look.trousers?.[0] ?? 'bark0',
  p: look.trousers?.[1] ?? 'bark1',
  b: look.boots ?? 'bark1',
  a: look.apron?.[1] ?? look.trim,
  A: look.pieces?.includes('helmet') === true ? (look.steel?.[1] ?? 'stone2') : (look.apron?.[0] ?? look.trim),
  B: look.steel?.[2] ?? 'stone3',
  D: look.steel?.[0] ?? 'stone1',
  q: look.cape?.[0],
  r: look.cape?.[1],
  R: look.cape?.[2] ?? 'fire2',
  G: 'fire4',
  w: 'stone3',
  W: 'stone4',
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
