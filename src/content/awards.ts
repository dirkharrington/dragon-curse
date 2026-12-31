import type { Award, AwardKind, Measure } from '../core/awards/awards';
import { SHORT_FIGHT, type FeatId } from '../core/awards/feats';
import { MAX_LEVEL } from '../core/party/hero';
import { ENEMIES } from './enemies';
import { FORGE } from './forge';
import { PLATES } from './props';
import { QUESTS } from './quests';
import { SECRETS } from './secrets';

/** What an award says. A hint takes the place of everything else until it is won. */
interface Words {
  readonly name: string;
  readonly task: string;
  readonly about: string;
  readonly hint?: string;
  /** Whether it gets the whole screen when somebody wins it. */
  readonly isGrand?: boolean;
}

const RECIPES = FORGE.tempers.flatMap(({ recipe }) => (recipe === null ? [] : [recipe]));
const CREATURES = ENEMIES.filter(({ isListed }) => isListed).length;
const LETTERS = ['gnawbrand', 'bramble', 'keeper', 'ironmaw', 'sphinx', 'isvarra', 'spire'].map(
  (bearer) => `fragment-${bearer}`,
);

const flags = (kind: AwardKind, id: string, needed: readonly string[], words: Words): Award => ({
  id,
  kind,
  ...words,
  proof: { type: 'flags', flags: needed },
});

const chapter = (number: number, words: Omit<Words, 'task'>): Award => ({
  id: `chapter-${number}`,
  kind: 'story',
  task: `Finish chapter ${number}.`,
  isGrand: true,
  ...words,
  proof: { type: 'chapter', chapter: number },
});

const count = (kind: AwardKind, id: string, of: Measure, least: number, words: Words): Award => ({
  id,
  kind,
  ...words,
  proof: { type: 'count', of, least },
});

const feat = (kind: AwardKind, id: FeatId, words: Words): Award => ({
  id,
  kind,
  ...words,
  proof: { type: 'feat', feat: id },
});

/**
 * Everything there is to be proud of, in the order of the Journal. The IDs are kept in
 * browsers, so they never change.
 */
export const AWARDS: readonly Award[] = [
  chapter(1, { name: 'Somebody Had To', about: 'It was only supposed to be a delivery.' }),
  chapter(2, { name: 'Out of the Woods', about: 'The forest remembers everybody again. You, too.' }),
  chapter(3, { name: 'A Light Left On', about: 'Ships come home by it again.' }),
  chapter(4, { name: 'It All Adds Up', about: 'A city has its names back. The wind has one as well.' }),
  chapter(5, { name: 'A Week of Soup', about: 'Whoever has slept for forty years wakes up hungry.' }),
  chapter(6, { name: 'In Tune', about: 'One wrong note in seven. Now you know which.' }),
  flags('story', 'chapter-7', ['saw-an-ending'], {
    name: 'Back to Work',
    task: 'Finish the story.',
    about: 'After all that, the king still needed a sword.',
    isGrand: true,
  }),
  flags('story', 'by-ear', ['seen-tune'], {
    name: 'By Ear',
    task: 'See the ending "The Right Tune".',
    about: 'It sang its line right through. You know it by heart now.',
    hint: 'This waits at the end of the story. It takes nothing but courage.',
    isGrand: true,
  }),
  flags('story', 'by-name', ['seen-name'], {
    name: 'By Name',
    task: 'See the ending "The Right Word".',
    about: 'Nobody had called it that for a long time.',
    hint: 'This waits at the end of the story as well. It takes more than courage.',
    isGrand: true,
  }),

  count('finding', 'secrets-10', 'secrets', 10, {
    name: 'Nobody Mentioned That',
    task: 'Find 10 secrets.',
    about: 'Somebody did mention it. You were the one who listened.',
  }),
  count('finding', 'secrets-25', 'secrets', 25, {
    name: 'Behind the Wallpaper',
    task: 'Find 25 secrets.',
    about: 'By now you knock on every wall. People have begun to notice.',
  }),
  count('finding', 'secrets-all', 'secrets', SECRETS.length, {
    name: 'Nothing Left to Find',
    task: `Find all ${SECRETS.length} secrets.`,
    about: 'You have looked behind everything. Something has looked back.',
    isGrand: true,
  }),
  flags('finding', 'letters', LETTERS, {
    name: 'You Have Post',
    task: 'Find all seven letters.',
    about: 'Seven letters, and not one of them had a stamp.',
  }),
  count('finding', 'quests-10', 'quests', 10, {
    name: 'Obliging',
    task: 'Finish 10 quests.',
    about: 'People ask you because you do it.',
  }),
  count('finding', 'quests-all', 'quests', QUESTS.length, {
    name: 'Anything Else?',
    task: `Finish all ${QUESTS.length} quests.`,
    about: 'No, thank you. That was everything.',
    isGrand: true,
  }),
  count('finding', 'creatures-half', 'creatures', CREATURES / 2, {
    name: 'We Have Met',
    task: `Beat ${CREATURES / 2} different creatures.`,
    about: 'Half of everything that growls knows your face.',
  }),
  count('finding', 'creatures-all', 'creatures', CREATURES, {
    name: 'Even the Straw One',
    task: `Beat all ${CREATURES} creatures in the Journal.`,
    about: 'The farmers would like a word about the one made of straw.',
    isGrand: true,
  }),
  count('finding', 'places', 'places', 50, {
    name: 'Been There',
    task: 'Go to 50 different places.',
    about: "Some of them were somebody's kitchen. They count.",
  }),

  feat('skill', 'nobody-fell', {
    name: 'Still Standing',
    task: 'Beat a boss without anybody falling. There have to be at least two of you.',
    about: 'Everybody who went in came out on their own feet.',
  }),
  feat('skill', 'bag-shut', {
    name: 'The Bag Stays Shut',
    task: 'Beat a boss without using anything from the bag.',
    about: 'You were saving it for something important. You still are.',
  }),
  feat('skill', 'short-fight', {
    name: 'Short and Polite',
    task: `Beat a boss in ${SHORT_FIGHT} rounds or fewer.`,
    about: 'It was about to explain its plans.',
  }),
  feat('skill', 'no-wrong-answer', {
    name: 'Think Before You Speak',
    task: "Answer the Sphinx's riddles without a mistake, and beat her.",
    about: 'She shut her eyes for a moment. She liked that.',
  }),
  count('skill', 'finished-one', 'finished', 1, {
    name: "Smith's Honour",
    task: 'Bring a piece of gear to +5.',
    about: 'There is a mark on it now, and whoever made it answers for it.',
  }),
  count('skill', 'finished-all', 'worn', 16, {
    name: 'Sixteen Out of Sixteen',
    task: 'Wear nothing but gear at +5, all four of you.',
    about: 'The anvil would like to lie down.',
  }),
  count('skill', 'tempered', 'tempered', 1, {
    name: 'Something in the Steel',
    task: 'Temper a piece of gear.',
    about: 'It is the same steel as before. Somebody has only told it something.',
  }),
  flags('skill', 'recipes', RECIPES, {
    name: 'Eight Recipes, No Kitchen',
    task: 'Find all eight recipes for the forge.',
    about: 'Not one of them is for soup, whatever the library says.',
  }),
  count('skill', 'level', 'level', MAX_LEVEL, {
    name: 'A Long Way Up',
    task: `Reach level ${MAX_LEVEL}.`,
    about: 'You began at 1, with a sword that was meant for somebody else.',
  }),
  flags('skill', 'uninvited', ['beat-una', 'beat-nameless'], {
    name: 'Uninvited',
    task: 'Beat the First Smith, and the one in the cellar.',
    about: 'You would never have met either of them by going straight on.',
    hint: 'There are two whom the story never leads you to. You have to find them, and then you have to beat them.',
  }),
  flags('skill', 'plates', PLATES.map((plate) => `mark-${plate}`), {
    name: 'Thirteen Plates',
    task: 'After the story, beat every boss once more, in the book.',
    about: 'All the frames are full now. None of them hangs quite straight.',
  }),
  flags('skill', 'cover-to-cover', ['mark-everybody'], {
    name: 'No Bookmark',
    task: 'After the story, beat all thirteen of them in a row.',
    about: 'You did not even put it down to eat.',
  }),

  feat('nonsense', 'ran-from-one', {
    name: 'Four Against One',
    task: 'Run away from a single creature, all four of you.',
    about: 'It still tells the others about it.',
  }),
  feat('nonsense', 'was-beaten', {
    name: 'Carried Home',
    task: 'Lose a fight, and wake up somewhere else.',
    about: 'Somebody always brings you back. Nobody has ever said who.',
  }),
  feat('nonsense', 'wide-awake', {
    name: 'Wide Awake',
    task: 'Pay for a bed when nobody lacks any health or magic.',
    about: 'You lay there and counted the beams. There were nine.',
  }),
  feat('nonsense', 'needless-potion', {
    name: 'Just in Case',
    task: 'Give somebody something from the bag that they do not need at all.',
    about: 'They said thank you, and gave it back.',
  }),
  feat('nonsense', 'bare-hands', {
    name: 'Bare Hands',
    task: 'Win a fight with no weapon on anybody.',
    about: 'Brannoc would rather not hear about it.',
  }),
  count('nonsense', 'gold', 'gold', 25_000, {
    name: 'Too Heavy to Carry',
    task: 'Have 25000 gold at once.',
    about: 'You jingle. Everybody hears you coming.',
  }),
  count('nonsense', 'steps', 'steps', 10_000, {
    name: 'New Soles',
    task: 'Walk 10000 steps in one game.',
    about: 'Your boots have asked for a day off.',
  }),
  count('nonsense', 'beaten', 'beaten', 500, {
    name: 'Five Hundred Apologies',
    task: 'Beat 500 creatures in one game.',
    about: 'Most of them were only standing in the grass.',
  }),
  flags('nonsense', 'wished', ['wished'], {
    name: 'One Pebble',
    task: 'Make a wish at the well in Hearthmere.',
    about: 'You wished for something to happen. It did.',
  }),
  flags('nonsense', 'cabbages', ['heard-cabbages'], {
    name: "It's the Soil",
    task: 'Listen to a talk about cabbages.',
    about: "It's always been the soil.",
    hint: 'Far away, somebody is talking about something quite unimportant. Listen to all of it.',
  }),
];
