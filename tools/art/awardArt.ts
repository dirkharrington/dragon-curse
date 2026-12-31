import type { AwardKind } from '../../src/core/awards/awards';
import { lookup } from '../../src/core/state/lookup';
import { shrunk } from './bookArt';
import { Canvas, dither } from './canvas';
import type { Colour } from './palette';

/** The room for what an award shows, and the frame that hangs around all of them. */
const SIZE = 32;
const FRAME = SIZE + 8;

/** A picture of the world, or one drawn for an award, and where its upper left corner goes. */
type Layer = readonly [picture: string | Canvas, x: number, y: number];

const drawing = (width: number, height: number): Canvas => new Canvas(width, height);

/** A tower by the sea, with its light on. */
const lighthouse = (): Canvas =>
  drawing(SIZE, SIZE)
    .polygon([[16, 7], [0, 1], [0, 13]], 'fire4')
    .polygon([[16, 7], [32, 1], [32, 13]], 'fire4')
    .polygon([[12, 11], [20, 11], [23, 30], [9, 30]], 'stone4')
    .paint((_x, y, colour) => (colour === 'stone4' && Math.floor((y - 11) / 5) % 2 === 1 ? 'fire1' : colour))
    .paint((x, _y, colour) => (x > 18 && colour === 'stone4' ? 'stone3' : x > 18 && colour === 'fire1' ? 'fire0' : colour))
    .rect(11, 9, 10, 2, 'stone0')
    .rect(13, 4, 6, 5, 'fire3')
    .rect(14, 5, 3, 3, 'stone4')
    .polygon([[11, 4], [16, 0], [21, 4]], 'fire1')
    .rect(6, 29, 20, 3, 'stone1')
    .rect(8, 28, 16, 1, 'stone2');

/** Two notes that belong together. */
const notes = (): Canvas =>
  drawing(26, 26)
    .ellipse(6, 20, 4.5, 3.5, 'fire4')
    .ellipse(18, 17, 4.5, 3.5, 'fire4')
    .rect(9, 5, 2, 15, 'fire4')
    .rect(21, 2, 2, 15, 'fire4')
    .polygon([[9, 5], [23, 2], [23, 7], [9, 10]], 'fire4')
    .line(5, 22, 9, 21, 'fire3')
    .line(17, 19, 21, 18, 'fire3')
    .outline('ink');

/** A word on paper, and what it was written with. */
const written = (): Canvas =>
  drawing(30, 30)
    .polygon([[2, 9], [22, 6], [24, 25], [4, 28]], 'stone4')
    .line(6, 23, 20, 21, 'bark3')
    .line(7, 17, 11, 14, 'fire1')
    .line(11, 14, 13, 18, 'fire1')
    .line(13, 18, 17, 14, 'fire1')
    .polygon([[17, 14], [20, 6], [28, 1], [27, 8], [19, 15]], 'sky2')
    .line(17, 15, 26, 3, 'sky3')
    .outline('ink');

const envelope = (): Canvas =>
  drawing(28, 21)
    .rect(1, 1, 26, 18, 'stone4')
    .line(1, 18, 11, 9, 'stone3')
    .line(26, 18, 16, 9, 'stone3')
    .line(1, 1, 13, 11, 'bark3')
    .line(26, 1, 14, 11, 'bark3')
    .ellipse(13.5, 11, 3, 3, 'fire1')
    .set(12, 10, 'fire2')
    .outline('ink');

/** A list on which everything is done. */
const doneList = (): Canvas => {
  const canvas = drawing(24, 31).rect(1, 3, 22, 27, 'bark2').rect(3, 6, 18, 22, 'stone4').rect(8, 1, 8, 4, 'stone2').rect(9, 2, 6, 1, 'stone4');
  for (const y of [9, 15, 21]) {
    canvas.line(5, y + 1, 6, y + 3, 'leaf2').line(6, y + 3, 9, y - 1, 'leaf2').rect(12, y + 1, 7, 1, 'stone1');
  }
  return canvas.outline('ink');
};

/** A bag whose straps are shut. */
const bag = (): Canvas =>
  drawing(28, 27)
    .ellipse(14, 6, 6, 5, 'bark1')
    .ellipse(14, 7, 4, 4, null)
    .rect(2, 9, 24, 16, 'bark2')
    .rect(3, 24, 22, 1, 'bark1')
    .polygon([[2, 6], [26, 6], [25, 16], [3, 16]], 'bark3')
    .line(3, 16, 24, 16, 'bark1')
    .rect(7, 6, 3, 14, 'bark1')
    .rect(18, 6, 3, 14, 'bark1')
    .rect(7, 16, 3, 3, 'fire4')
    .rect(18, 16, 3, 3, 'fire4')
    .outline('ink');

const hourglass = (): Canvas =>
  drawing(22, 30)
    .polygon([[4, 4], [18, 4], [12, 15], [18, 26], [4, 26], [10, 15]], 'sky3')
    .polygon([[7, 9], [15, 9], [11, 15]], 'fire4')
    .rect(11, 14, 1, 9, 'fire4')
    .polygon([[5, 26], [17, 26], [11, 19]], 'fire4')
    .rect(2, 1, 18, 3, 'bark2')
    .rect(2, 26, 18, 3, 'bark2')
    .rect(3, 1, 16, 1, 'bark4')
    .rect(3, 26, 16, 1, 'bark4')
    .outline('ink');

/** A picture that somebody has hung not quite straight. */
const crooked = (): Canvas =>
  drawing(30, 28)
    .polygon([[2, 5], [26, 1], [28, 22], [4, 26]], 'bark3')
    .polygon([[5, 8], [24, 5], [25, 20], [7, 23]], 'stone4')
    .line(2, 5, 25, 1, 'bark4');

/** Something red to drink. */
const potion = (): Canvas =>
  drawing(22, 28)
    .ellipse(11, 18, 9, 8, 'sky3')
    .ellipse(11, 19, 7.5, 6.5, 'fire1')
    .rect(5, 13, 13, 3, 'fire2')
    .rect(8, 5, 6, 8, 'sky3')
    .rect(7, 5, 8, 1, 'stone4')
    .rect(8, 1, 6, 4, 'bark3')
    .rect(6, 17, 2, 3, 'stone4')
    .outline('ink');

const fist = (): Canvas =>
  drawing(26, 28)
    .rect(7, 18, 14, 9, 'sky1')
    .rect(7, 18, 14, 2, 'sky2')
    .ellipse(13, 11, 11, 9, 'skin1')
    .rect(3, 4, 20, 7, 'skin2')
    .rect(7, 4, 1, 7, 'skin0')
    .rect(12, 4, 1, 7, 'skin0')
    .rect(17, 4, 1, 7, 'skin0')
    .rect(2, 11, 15, 5, 'skin2')
    .line(2, 16, 16, 16, 'skin0')
    .line(17, 11, 17, 15, 'skin0')
    .outline('ink');

const coins = (): Canvas => {
  const canvas = drawing(32, 26);
  for (const [x, y, count] of [[8, 23, 3], [23, 23, 4], [15, 23, 6]] as const) {
    for (let height = 0; height < count; height += 1) {
      canvas
        .ellipse(x, y - height * 3, 7, 3, 'bark2')
        .ellipse(x, y - 1 - height * 3, 7, 2.5, 'fire3')
        .ellipse(x, y - 1 - height * 3, 5, 1.5, 'fire4');
    }
  }
  return canvas.outline('ink');
};

/** A smith's hammer, on its way down. */
const hammer = (): Canvas =>
  drawing(22, 18)
    .polygon([[8, 7], [10, 5], [20, 14], [18, 16]], 'bark3')
    .line(9, 8, 18, 16, 'bark1')
    .polygon([[1, 9], [9, 1], [14, 5], [6, 13]], 'stone2')
    .polygon([[1, 9], [9, 1], [11, 3], [3, 11]], 'stone4')
    .outline('ink');

/** A boot that has been a long way. */
const boot = (): Canvas =>
  drawing(17, 20)
    .rect(2, 1, 8, 13, 'bark2')
    .rect(2, 1, 8, 3, 'bark4')
    .polygon([[2, 11], [10, 11], [16, 14], [16, 17], [2, 17]], 'bark2')
    .rect(8, 4, 2, 9, 'bark1')
    .rect(5, 6, 3, 1, 'bark4')
    .rect(5, 9, 3, 1, 'bark4')
    .rect(1, 17, 15, 2, 'bark0')
    .outline('ink');

/** What lies behind a door that is open. */
const dark = (width: number, height: number): Canvas => drawing(width, height).rect(0, 0, width, height, 'ink');

const FOOT = SIZE - 2;

/** What every award shows, by its ID. Whoever has not won one sees only its shape. */
const MOTIFS: Readonly<Record<string, () => readonly Layer[]>> = {
  'chapter-1': () => [['prop/crate', 13, 13], ['character/rowan/down/0', 3, 6]],
  'chapter-2': () => [['prop/fern', 1, 17], ['prop/name-lamp-lit', 9, -2], ['prop/fern', 16, 17]],
  'chapter-3': () => [[lighthouse(), 0, 0]],
  'chapter-4': () => [['prop/abacus', -1, 4]],
  'chapter-5': () => [['prop/snowman', 6, 2]],
  'chapter-6': () => [['prop/bell-amber', 7, -1]],
  'chapter-7': () => [['prop/open-book', -1, 2]],
  'by-ear': () => [[notes(), 3, 3]],
  'by-name': () => [[written(), 1, 1]],
  'secrets-10': () => [['prop/chest-open', 7, 7]],
  'secrets-25': () => [
    ['prop/cracked-bricks', 0, 0],
    ['prop/cracked-bricks', 16, 0],
    ['prop/cracked-bricks', 0, 16],
    ['prop/cracked-bricks', 16, 16],
    ['prop/niche', 8, 4],
  ],
  'secrets-all': () => [['prop/telescope', 3, 2]],
  letters: () => [[envelope(), 2, 6]],
  'quests-10': () => [['prop/note-post', 6, 3]],
  'quests-all': () => [[doneList(), 4, 0]],
  'creatures-half': () => [['enemy/hedge-wolf', 0, FOOT]],
  'creatures-all': () => [['prop/scarecrow', 2, -1]],
  places: () => [['prop/milestone', 0, 12], ['prop/signpost', 13, 9]],
  'nobody-fell': () => [
    ['character/osric/down/0', 1, 1],
    ['character/tamsin/down/0', 15, 1],
    ['character/rowan/down/0', 4, 7],
    ['character/wren/down/0', 12, 7],
  ],
  'bag-shut': () => [[bag(), 2, 2]],
  'short-fight': () => [[hourglass(), 5, 1]],
  'no-wrong-answer': () => [['enemy/sphinx', 0, FOOT]],
  'finished-one': () => [['prop/anvil', 7, 14], [hammer(), 11, -1]],
  'finished-all': () => [['prop/armour-stand', 6, -1]],
  tempered: () => [['prop/quench-tub', 8, 11], ['prop/dawn-steel', 4, -4]],
  recipes: () => [['prop/cauldron', 6, 5]],
  level: () => [['prop/ladder', 8, -1]],
  uninvited: () => [[dark(14, 30), 9, 2], ['prop/iron-door-open', 8, 0]],
  plates: () => [[crooked(), 1, 2], ['enemy/gnawbrand', 9, 22]],
  'cover-to-cover': () => [['prop/bookmark', 10, 1]],
  'ran-from-one': () => [['enemy/cellar-rat', 0, FOOT]],
  'was-beaten': () => [['prop/sled', -1, 12], ['prop/grave-flowers', 8, 2]],
  'wide-awake': () => [['prop/bed', 7, -1]],
  'needless-potion': () => [[potion(), 5, 2]],
  'bare-hands': () => [[fist(), 3, 2]],
  gold: () => [[coins(), 0, 4]],
  steps: () => [[boot(), 1, 3], [boot(), 13, 9]],
  beaten: () => [['prop/cinder-rose', 1, 6], ['prop/cinder-rose', 15, 6], ['prop/cinder-rose', 8, 9]],
  wished: () => [['prop/well', -1, -8]],
  cabbages: () => [['prop/cabbage', 8, 3], ['prop/cabbage', 0, 14], ['prop/cabbage', 16, 14]],
};

/** The awards that have a picture. */
export const AWARD_NAMES: readonly string[] = Object.keys(MOTIFS);

/** What lies behind the pictures of one kind, dark enough for all of them. */
const FIELDS: Readonly<Record<AwardKind | 'none', readonly [light: Colour, dark: Colour]>> = {
  story: ['sky1', 'sky0'],
  finding: ['leaf1', 'leaf0'],
  skill: ['fire1', 'fire0'],
  nonsense: ['plum1', 'plum0'],
  none: ['dusk', 'dusk'],
};

/** A frame around a field that is lighter at the top. */
const frame = ([light, dark]: readonly [Colour, Colour], isWon: boolean): Canvas => {
  const [bright, dull]: readonly [Colour, Colour] = isWon ? ['fire4', 'bark2'] : ['stone1', 'stone0'];
  return new Canvas(FRAME, FRAME).paint((x, y) => {
    const [right, below] = [FRAME - 1 - x, FRAME - 1 - y];
    const rim = Math.min(x, y, right, below);
    // The corners are cut off.
    if (Math.min(x, right) + Math.min(y, below) < 2) return null;
    if (rim === 0 || rim === 3) return 'ink';
    if (rim < 3) return Math.min(x, y) < Math.min(right, below) ? bright : dull;
    return dither(x, y) > y / FRAME + 0.2 ? light : dark;
  });
};

/** An enemy as large as there is room for, standing on the line that is given. */
const standing = (enemy: Canvas, x: number, foot: number): Canvas => {
  const room = SIZE - x * 2;
  const small = shrunk(enemy, Math.min(1, room / enemy.width, (foot - 1) / enemy.height));
  return new Canvas(SIZE, SIZE).draw(small, Math.floor((SIZE - small.width) / 2), foot - small.height);
};

/**
 * The pictures of the awards, by ID, and the frames they hang in, by kind.
 *
 * @param world What stands and lives in the world. Most awards show something of it.
 */
export function buildAwards(world: Readonly<Record<string, Canvas>>): Record<string, Canvas> {
  const motifs = Object.entries(MOTIFS).map(([id, layers]) => {
    const canvas = new Canvas(SIZE, SIZE);
    for (const [picture, x, y] of layers()) {
      if (typeof picture !== 'string') {
        canvas.draw(picture, x, y);
      } else {
        const source = lookup(world, picture, 'picture');
        if (picture.startsWith('enemy/')) {
          canvas.draw(standing(source, x, y), 0, 0);
        } else {
          canvas.draw(source, x, y);
        }
      }
    }
    return [id, canvas] as const;
  });
  const frames = Object.entries(FIELDS).map(([kind, field]) => [`frame-${kind}`, frame(field, kind !== 'none')] as const);
  return Object.fromEntries([...motifs, ...frames]);
}
