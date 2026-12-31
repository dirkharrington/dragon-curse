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

/** A letter with a seal. Its folds are gaps, so that the shape alone says what it is. */
const envelope = (): Canvas =>
  drawing(30, 22)
    .rect(1, 1, 28, 20, 'stone4')
    .rect(1, 20, 28, 1, 'stone3')
    .line(2, 20, 10, 11, null)
    .line(27, 20, 19, 11, null)
    .line(1, 1, 14, 12, null)
    .line(1, 2, 13, 12, null)
    .line(28, 1, 15, 12, null)
    .line(28, 2, 16, 12, null)
    .ellipse(14.5, 12, 5, 5, null)
    .ellipse(14.5, 12, 3.5, 3.5, 'fire1')
    .rect(13, 10, 2, 1, 'fire2');

/** What opens most of the things that nobody has mentioned. */
const key = (): Canvas =>
  drawing(30, 30)
    .ellipse(9, 9, 8, 8, 'fire3')
    .ellipse(8, 8, 6, 6, 'fire4')
    .ellipse(9, 9, 4, 4, null)
    .polygon([[13, 15], [15, 13], [28, 26], [26, 28]], 'fire3')
    .line(14, 13, 27, 26, 'fire4')
    .polygon([[20, 22], [22, 20], [18, 16 + 11], [16, 25]], 'fire3')
    .polygon([[24, 26], [26, 24], [22, 30], [20, 29]], 'fire3')
    .outline('ink');

/** Stairs that go down, where there should be none. */
const stairs = (): Canvas => {
  const canvas = drawing(SIZE, SIZE);
  for (let step = 0; step < 5; step += 1) {
    const [x, y] = [1 + step * 6, 5 + step * 5];
    canvas.rect(x, y, 6, 3, 'stone3').rect(x, y, 6, 1, 'stone4').rect(x, y + 3, 6, SIZE - 1 - y - 3, 'stone1').rect(x + 5, y + 1, 1, 2, 'stone1');
  }
  return canvas.rect(29, 0, 2, 25, 'bark3').rect(28, 0, 4, 2, 'fire3').line(7, 0, 28, 17, 'bark3').line(7, 1, 28, 18, 'bark2');
};

/** An eye that does not think of shutting. */
const eye = (): Canvas =>
  drawing(SIZE, 26)
    .polygon([[0, 14], [8, 7], [16, 5], [23, 7], [31, 14], [23, 21], [16, 23], [8, 21]], 'stone4')
    .ellipse(15.5, 14, 6.5, 6.5, null)
    .ellipse(15.5, 14, 5, 5, 'sky2')
    .ellipse(15.5, 14, 2.5, 2.5, null)
    .rect(12, 10, 3, 3, 'stone4')
    .line(6, 6, 3, 2, 'bark3')
    .line(12, 3, 11, 0, 'bark3')
    .line(19, 3, 20, 0, 'bark3')
    .line(25, 6, 28, 2, 'bark3');

/** A sword that is still in the making, on the coals. */
const newSword = (): Canvas =>
  drawing(SIZE, 31)
    .polygon([[4, 27], [9, 22], [22, 22], [28, 27], [30, 30], [2, 30]], 'fire0')
    .ellipse(8, 27, 3, 2, 'fire2')
    .ellipse(15, 28, 3, 2, 'fire3')
    .ellipse(23, 27, 3, 2, 'fire2')
    .rect(14, 7, 4, 16, 'stone4')
    .rect(17, 7, 1, 16, 'stone2')
    .rect(14, 17, 4, 4, 'fire4')
    .rect(14, 21, 4, 5, 'fire3')
    .rect(9, 5, 14, 2, 'fire3')
    .rect(9, 5, 14, 1, 'fire4')
    .rect(15, 1, 2, 4, 'bark2')
    .rect(14, 0, 4, 1, 'fire4')
    .outline('ink');

/** Soup, too hot to eat, and a spoon. */
const soup = (): Canvas =>
  drawing(30, 28)
    .line(20, 17, 27, 5, 'bark3')
    .line(21, 17, 28, 5, 'bark2')
    .ellipse(14.5, 17, 13, 3.5, 'stone4')
    .ellipse(14.5, 17, 11, 2.5, 'fire3')
    .rect(9, 16, 2, 1, 'leaf3')
    .rect(16, 17, 2, 1, 'leaf3')
    .polygon([[2, 18], [27, 18], [23, 25], [19, 27], [10, 27], [6, 25]], 'sky2')
    .ellipse(14.5, 17.5, 11, 2.5, 'fire3')
    .rect(9, 17, 2, 1, 'leaf3')
    .rect(16, 18, 2, 1, 'leaf3')
    .line(4, 21, 25, 21, 'stone4')
    .line(8, 11, 7, 8, 'stone3')
    .line(7, 7, 8, 4, 'stone3')
    .line(14, 12, 13, 8, 'stone3')
    .line(13, 7, 15, 2, 'stone3');

/** A wheelbarrow, and somebody's boots. */
const barrow = (): Canvas =>
  drawing(SIZE, 28)
    .rect(8, 2, 4, 8, 'sky2')
    .rect(6, 1, 6, 3, 'bark2')
    .rect(15, 1, 4, 9, 'sky2')
    .rect(13, 0, 6, 3, 'bark2')
    .polygon([[4, 10], [25, 10], [21, 19], [8, 19]], 'bark3')
    .polygon([[4, 10], [25, 10], [25, 11], [5, 11]], 'bark4')
    .line(22, 13, 31, 9, 'bark2')
    .line(22, 14, 31, 10, 'bark2')
    .line(20, 19, 23, 26, 'bark2')
    .line(21, 19, 24, 26, 'bark2')
    .ellipse(6, 21, 5.5, 5.5, 'stone3')
    .ellipse(6, 21, 3, 3, null)
    .rect(5, 20, 2, 2, 'stone4');

/** A wall that somebody has looked behind. */
const brokenWall = (): Canvas => {
  const canvas = drawing(SIZE, SIZE);
  for (let row = 0; row < 5; row += 1) {
    for (let x = row % 2 === 0 ? 0 : -6; x < SIZE; x += 12) {
      canvas.rect(x, row * 7 - 2, 10, 5, 'stone2').rect(x, row * 7 - 2, 10, 1, 'stone3').rect(x + 9, row * 7 - 1, 1, 4, 'stone1');
    }
  }
  return canvas.polygon([[10, 6], [17, 4], [24, 9], [25, 19], [20, 26], [11, 25], [7, 16]], null);
};

/** A list on which everything is done. */
const doneList = (): Canvas => {
  const canvas = drawing(24, 31).rect(1, 3, 22, 27, 'bark2').rect(3, 6, 18, 22, 'stone4').rect(8, 1, 8, 4, 'stone2').rect(9, 2, 6, 1, 'stone4').outline('ink');
  for (const y of [9, 15, 21]) {
    canvas.line(5, y + 1, 6, y + 3, null).line(6, y + 3, 9, y - 1, null).line(5, y + 2, 6, y + 4, null).rect(12, y + 1, 7, 2, null);
  }
  return canvas;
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

const FOOT = SIZE - 2;

/** What every award shows, by its ID. Whoever has not won one sees only its shape. */
const MOTIFS: Readonly<Record<string, () => readonly Layer[]>> = {
  'chapter-1': () => [['prop/crate', 13, 13], ['character/rowan/down/0', 3, 6]],
  'chapter-2': () => [['prop/fern', 1, 17], ['prop/name-lamp-lit', 9, -2], ['prop/fern', 16, 17]],
  'chapter-3': () => [[lighthouse(), 0, 0]],
  'chapter-4': () => [['prop/abacus', -1, 4]],
  'chapter-5': () => [[soup(), 1, 2]],
  'chapter-6': () => [['prop/bell-amber', 7, -1]],
  'chapter-7': () => [[newSword(), 0, 0]],
  'by-ear': () => [[notes(), 3, 3]],
  'by-name': () => [[written(), 1, 1]],
  'secrets-10': () => [[key(), 1, 1]],
  'secrets-25': () => [[brokenWall(), 0, 0]],
  'secrets-all': () => [['prop/telescope', 3, 2]],
  letters: () => [[envelope(), 1, 5]],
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
  uninvited: () => [[stairs(), 0, 0]],
  plates: () => [[crooked(), 1, 2], ['enemy/gnawbrand', 9, 22]],
  'cover-to-cover': () => [['prop/bookmark', 10, 1]],
  'ran-from-one': () => [['enemy/cellar-rat', 0, FOOT]],
  'was-beaten': () => [[barrow(), 0, 2]],
  'wide-awake': () => [[eye(), 0, 3]],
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
