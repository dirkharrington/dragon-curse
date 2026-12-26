import { GEAR_SLOTS } from '../../src/core/party/hero';
import type { Content } from '../../src/core/state/state';
import { lookup } from '../../src/core/state/lookup';
import type { Trial, Wardrobe } from '../play/balance';
import { FIGHTS, percent, TARGETS, type Balance } from '../play/trials';
import { page, table } from './markdown';

/** The report as a page of the documentation. */
export function balancePage(content: Content, { bosses, wild }: Balance): string {
  const nameOfItem = (id: string): string => lookup(content.items, id, 'item').name;
  const nameOfEnemy = (id: string): string => lookup(content.enemies, id, 'enemy').name;
  const { boss, gearIsWorth, strong, extraLevels, wild: calm } = TARGETS;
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
    percent(stronger.won),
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
)}`,
  );
}
