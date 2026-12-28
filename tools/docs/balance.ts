import { GEAR_SLOTS, MAX_LEVEL } from '../../src/core/party/hero';
import type { Content } from '../../src/core/state/state';
import { lookup } from '../../src/core/state/lookup';
import type { Trial, Wardrobe } from '../play/balance';
import { GAMES, middles, ranges, type Journey } from '../play/journeys';
import type { ChapterNote } from '../play/robot';
import { FIGHTS, percent, TARGETS, type Balance } from '../play/trials';
import { page, table } from './markdown';

/** What each chapter was like in the middle of all games, with a line for every chapter of every route. */
export const journeyTable = (journeys: readonly Journey[]): string => {
  const apart = ranges(journeys);
  const minutes = ({ seconds }: ChapterNote): number => Math.round(seconds / 60);
  const defeats = (note: ChapterNote): number => note.defeats;
  return table(
    ['Route', 'Chapter', 'Level', 'Minutes', 'Battles', 'Defeats', 'Only blows', 'Gold earned', 'Spent', 'Left'],
    middles(journeys).flatMap(({ route, chapters }, at) =>
      chapters.map((note, index) => {
        const { least, most } = apart[at]?.[index] as (typeof apart)[number][number];
        const withRange = (count: (one: ChapterNote) => number): string =>
          count(least) === count(most)
            ? String(count(note))
            : `${count(note)} (${count(least)} to ${count(most)})`;
        return [
          route,
          String(index + 1),
          String(note.level),
          withRange(minutes),
          String(note.battles),
          withRange(defeats),
          percent(note.plainRounds / Math.max(note.rounds, 1)),
          ...[note.earned, note.spent, note.gold].map(String),
        ];
      }),
    ),
  );
};

const wholeGames = (journeys: readonly Journey[]): string => `

## Whole games

The robot also plays the game from beginning to end, ${GAMES} times on every route here, each time with
different luck. Each number is the one in the middle of these games. The least and the most are in
brackets. The minutes are those of somebody who never hesitates.

- **Level** and **Left** are how things stand at the end of the chapter.
- **Only blows** is the share of rounds in which everybody just strikes, so that "All attack" would do.
- **Gold earned** and **Spent** leave out what a defeat costs.

${journeyTable(journeys)}`;

/** The report as a page of the documentation. The part about whole games needs some that have been played. */
export function balancePage(
  content: Content,
  { bosses, wild }: Balance,
  journeys: readonly Journey[],
): string {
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
  bosses.map(({ id, ready, asPlanned, unprepared, stronger }) => [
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
)}${journeys.length === 0 ? '' : wholeGames(journeys)}`,
  );
}
