import { DIFFICULTIES, HARM, type Difficulty } from '../../src/core/battle/difficulty';
import { GEAR_SLOTS, MAX_LEVEL } from '../../src/core/party/hero';
import type { Content } from '../../src/core/state/state';
import { lookup } from '../../src/core/state/lookup';
import type { Outlook, Trial, Wardrobe } from '../play/balance';
import { FEWER_GAMES, GAMES, middle, middles, ranges, type Journey } from '../play/journeys';
import type { ChapterNote } from '../play/robot';
import { ROUTES } from '../play/routes';
import { FIGHTS, percent, TARGETS, UNEVEN, type Balance, type BossOutlook } from '../play/trials';
import { page, table } from './markdown';

/** The names of the levels, as the settings show them. */
const NAMES: Readonly<Record<Difficulty, string>> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

/** A number from the middle, with the least and the most unless they are the same. */
const withRange = (inTheMiddle: number, least: number, most: number): string =>
  least === most ? String(inTheMiddle) : `${inTheMiddle} (${least} to ${most})`;

/** What whole games were like on each level, from beginning to end. */
export const levelTable = (journeys: readonly Journey[]): string =>
  table(
    ['Route', 'Difficulty', 'Games', 'Hours', 'Battles', 'Defeats', 'Level at the end'],
    ROUTES.flatMap(({ id, name }) =>
      DIFFICULTIES.flatMap((difficulty) => {
        const games = journeys.filter((one) => one.route === id && one.difficulty === difficulty);
        if (games.length === 0) {
          return [];
        }
        const sums = (count: 'seconds' | 'battles' | 'defeats'): readonly number[] =>
          games.map(({ chapters }) => chapters.reduce((sum, note) => sum + note[count], 0));
        const defeats = sums('defeats');
        return [
          [
            name,
            NAMES[difficulty],
            String(games.length),
            (middle(sums('seconds')) / 3600).toFixed(1),
            String(middle(sums('battles'))),
            withRange(middle(defeats), Math.min(...defeats), Math.max(...defeats)),
            String(middle(games.map(({ chapters }) => chapters.at(-1)?.level ?? 1))),
          ],
        ];
      }),
    ),
  );

/** What each chapter was like in the middle of all games on Normal, with a line for every chapter of every route. */
export const journeyTable = (all: readonly Journey[]): string => {
  const journeys = all.filter(({ difficulty }) => difficulty === 'normal');
  const apart = ranges(journeys);
  const minutes = ({ seconds }: ChapterNote): number => Math.round(seconds / 60);
  const defeats = (note: ChapterNote): number => note.defeats;
  return table(
    ['Route', 'Chapter', 'Level', 'Minutes', 'Battles', 'Defeats', 'Only blows', 'Gold earned', 'Spent', 'Left'],
    middles(journeys).flatMap(({ route, chapters }, at) =>
      chapters.map((note, index) => {
        const { least, most } = apart[at]?.[index] as (typeof apart)[number][number];
        const apartIn = (count: (one: ChapterNote) => number): string =>
          withRange(count(note), count(least), count(most));
        return [
          route,
          String(index + 1),
          String(note.level),
          apartIn(minutes),
          String(note.battles),
          apartIn(defeats),
          percent(note.plainRounds / Math.max(note.rounds, 1)),
          ...[note.earned, note.spent, note.gold].map(String),
        ];
      }),
    ),
  );
};

const wholeGames = (journeys: readonly Journey[]): string => `

## Whole games

The robot also plays the game from beginning to end, ${GAMES.normal} times on every route here, each time with
different luck. Each number is the one in the middle of these games. The least and the most are in
brackets. The minutes are those of somebody who never hesitates.

- **Level** and **Left** are how things stand at the end of the chapter.
- **Only blows** is the share of rounds in which everybody just strikes, so that "All attack" would do.
- **Gold earned** and **Spent** leave out what a defeat costs.

${journeyTable(journeys)}

On Easy and on Hard it plays ${FEWER_GAMES} games each on every route. Here they are next to the games on
Normal, from beginning to end:

${levelTable(journeys)}`;

/** By how much harm changes on a level, in words. */
const changeOf = (difficulty: 'easy' | 'hard'): string =>
  `${percent(Math.abs(HARM[difficulty] - 1))} ${HARM[difficulty] < 1 ? 'less' : 'more'}`;

/** How the same fights go on the other levels. */
const everyLevel = ({ bosses: all, wild }: Balance, nameOf: (enemyId: string) => string): string => {
  const bosses = all.filter(({ isRematch }) => isRematch !== true);
  const { easy, hard } = TARGETS.levels;
  const notes = bosses.filter(({ id }) => UNEVEN.has(id)).map(({ id }) => nameOf(id));
  const wins = (all: readonly Outlook[]): readonly string[] => {
    const shares = all.map(({ won }) => won);
    return [
      percent(Math.min(...shares)),
      String(shares.filter((won) => won < TARGETS.wild.least).length),
      percent(Math.max(...all.map(({ hurt }) => hurt))),
    ];
  };
  return `## Easy and Hard

The settings offer two more levels. On Easy the blows and spells of all enemies do ${changeOf('easy')} harm, and on
Hard ${changeOf('hard')}. Nothing else is different. Each number is again the share of fights that were won.

- **As planned**: at least ${percent(easy.boss.least)} on Easy, and ${percent(hard.boss.least)} to ${percent(hard.boss.most)} on Hard. For the hardest fight, at least ${percent(easy.hardest.least)}
  and ${percent(hard.hardest.least)}. Every boss is easier on Easy than on Normal, and harder on Hard.
- **Stronger**: at least ${percent(easy.strong)} on Easy, and ${percent(hard.strong)} on Hard.
- **Wild creatures**: at least ${percent(easy.wild)} on Easy, and ${percent(hard.wild)} on Hard.

${table(
  ['Boss', 'As planned: Easy', 'Normal', 'Hard', 'Stronger: Easy', 'Normal', 'Hard'],
  bosses.map(({ id, asPlanned, stronger, elsewhere }) => [
    nameOf(id),
    ...[elsewhere.easy.asPlanned, asPlanned, elsewhere.hard.asPlanned].map(({ won }) => percent(won)),
    ...[elsewhere.easy.stronger, stronger, elsewhere.hard.stronger].map((seen) =>
      seen === null ? '-' : percent(seen.won),
    ),
  ]),
)}${notes
    .map(
      (name) => `

${name} is an exception on Hard. That fight has a few great blows, and hangs on when a wounded hero is
helped. The robot helps whoever has less than a certain share of health left. A little more harm can
bring somebody just below it, and so in time. For this fight, the stronger party has to win less often
on Hard instead.`,
    )
    .join('')}

Wild creatures, for a party that has just arrived:

${table(
  ['Difficulty', 'Least won of any group', `Groups below ${percent(TARGETS.wild.least)}`, 'Most health lost'],
  wild.length === 0
    ? []
    : [
        ['Easy', ...wins(wild.map(({ elsewhere }) => elsewhere.easy))],
        ['Normal', ...wins(wild.map(({ outlook: seen }) => seen))],
        ['Hard', ...wins(wild.map(({ elsewhere }) => elsewhere.hard))],
      ],
)}`;
};

/** How it goes in the book, where everybody comes with the same gear, and only their bags differ. */
const secondEdition = (
  all: readonly BossOutlook[],
  nameOf: (enemyId: string) => string,
  gearOf: (ready: Trial) => string,
): string => {
  const fights = all.filter(({ isRematch }) => isRematch === true);
  const [first] = fights.slice(-1);
  if (first === undefined) {
    return '';
  }
  const { hardest, gearIsWorth, levels } = TARGETS;
  return `

## The second edition

Whoever has seen an ending can fight every boss once more, in a stronger form. These fights are for level
${first.ready.level} and for the best gear there is, so they have the targets of the hardest fight: ${percent(hardest.least)} to ${percent(hardest.most)} on
Normal, at least ${percent(levels.easy.hardest.least)} on Easy and ${percent(levels.hard.hardest.least)} on Hard. What each of them asks for has to matter: without it, at least
${percent(gearIsWorth)} less are won.

Everybody comes with this: ${gearOf(first.ready)}. Only for Gnawbrand there is less to drink
in the bag, and more salve.

${table(
  ['Boss', 'Easy', 'Normal', 'Hard', 'Rounds', 'Unprepared'],
  fights.map(({ id, name = nameOf(id), asPlanned, unprepared, elsewhere }) => [
    name,
    ...[elsewhere.easy.asPlanned, asPlanned, elsewhere.hard.asPlanned].map(({ won }) => percent(won)),
    asPlanned.rounds.toFixed(0),
    unprepared.map(({ what, outlook: seen }) => `${percent(seen.won)} without ${what}`).join(', '),
  ]),
)}`;
};

/** The report as a page of the documentation. The part about whole games needs some that have been played. */
export function balancePage(
  content: Content,
  balance: Balance,
  journeys: readonly Journey[],
): string {
  const { bosses, wild } = balance;
  const nameOfItem = (id: string): string => lookup(content.items, id, 'item').name;
  const nameOfEnemy = (id: string): string => lookup(content.enemies, id, 'enemy').name;
  const { boss, hardest, gearIsWorth, strong, extraLevels, wild: calm } = TARGETS;
  const wardrobeOf = (wardrobe: Wardrobe, forged: number): string =>
    GEAR_SLOTS.flatMap((slot) =>
      wardrobe[slot] === undefined ? [] : [nameOfItem(wardrobe[slot]) + (forged > 0 ? ` +${forged}` : '')],
    ).join(', ');
  const gearOf = ({ party, bag, forged = 0 }: Trial): string => {
    const wardrobes = Object.entries(party);
    const isAlone = wardrobes.length === 1;
    return [
      ...wardrobes.map(([id, wardrobe]) =>
        isAlone
          ? wardrobeOf(wardrobe, forged)
          : `${lookup(content.heroes, id, 'hero').name}: ${wardrobeOf(wardrobe, forged)}`,
      ),
      ...Object.entries(bag).map(([id, count]) => `${count} × ${nameOfItem(id)}`),
    ].join(isAlone ? ', ' : '. ');
  };
  return page(
    'Balance',
    `How hard the fights are. A robot of middling skill fights every battle many times over, with the
rules of the game and without its screens. \`npm run balance\` does so and complains when a fight
misses its target.`,
    `## Bosses

Each number is the share of ${FIGHTS.boss} fights that were won.

- **As planned**, at the level and with the gear given here: ${percent(boss.least)} to ${percent(boss.most)}.
  The hardest fight is one for level ${MAX_LEVEL} and the best gear there is: ${percent(hardest.least)} to ${percent(hardest.most)}.
- **Unprepared**, at the same level but without what the table names: at least ${percent(gearIsWorth)} less.
- **Stronger**, ${extraLevels} levels above: at least ${percent(strong)}.

${table(
  ['Boss', 'Level', 'With', 'As planned', 'Rounds', 'Unprepared', 'Stronger'],
  bosses.filter(({ isRematch }) => isRematch !== true).map(({ id, ready, asPlanned, unprepared, stronger }) => [
    nameOfEnemy(id),
    String(ready.level),
    gearOf(ready),
    percent(asPlanned.won),
    asPlanned.rounds.toFixed(0),
    unprepared.map(({ what, outlook: seen }) => `${percent(seen.won)} without ${what}`).join(', '),
    stronger === null ? '-' : percent(stronger.won),
  ]),
)}

## Wild creatures

For a party that has just arrived, without potions, in ${FIGHTS.wild} fights each. At least
${percent(calm.least)} should be won, and a victory should cost at most ${percent(calm.mostHurt)} of all health.

${table(
  ['Area', 'Level', 'Creatures', 'Won', 'Health lost', 'Rounds'],
  wild.map(({ id, ready, foes, outlook: seen }) => [
    id,
    String(ready.level),
    foes.map(nameOfEnemy).join(', '),
    percent(seen.won),
    percent(seen.hurt),
    seen.rounds.toFixed(1),
  ]),
)}

${everyLevel(balance, nameOfEnemy)}${secondEdition(bosses, nameOfEnemy, gearOf)}${journeys.length === 0 ? '' : wholeGames(journeys)}`,
  );
}
