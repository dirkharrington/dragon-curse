import { CHARACTERS, type Character } from '../../src/content/characters';
import type { GameContent } from '../../src/content/types';
import { movesOf } from '../../src/core/battle/battle';
import type { Skill } from '../../src/core/battle/effects';
import type { Gear } from '../../src/core/items/bag';
import { lookup } from '../../src/core/state/lookup';
import { page, table } from './markdown';

const KINDS = { potion: 'Potion', material: 'Material', key: 'Key item', gear: 'Gear' } as const;

const bonusOf = ({ slot, bonus }: Gear): string =>
  `${slot}: ${Object.entries(bonus)
    .map(([stat, amount]) => `${stat} +${amount}`)
    .join(', ')}`;

/** Writes the reference pages, by file name. */
export function buildReference(
  content: GameContent,
  characters: readonly Character[] = CHARACTERS,
): ReadonlyMap<string, string> {
  const items = Object.values(content.items).map((item) => [
    item.name,
    KINDS[item.kind],
    item.description,
    item.kind === 'gear' ? bonusOf(item) : `Up to ${item.limit}`,
    item.price === null ? '-' : String(item.price),
    `\`${item.id}\``,
  ]);
  const skillOf = (id: string): Skill => lookup(content.skills, id, 'skill');
  const skills = Object.values(content.heroes).flatMap((hero) =>
    hero.skills.map(({ level, skillId }) => {
      const { name, cost, description } = skillOf(skillId);
      return [hero.name, String(level), name, String(cost), description];
    }),
  );
  const enemies = Object.values(content.enemies).map((enemy) => [
    enemy.name + (enemy.isBoss ? ' (boss)' : ''),
    enemy.about,
    String(enemy.hp),
    String(enemy.attack),
    String(enemy.defence),
    String(enemy.agility),
    Object.entries(enemy.elements)
      .map(([element, factor]) => `${factor > 1 ? 'weak to' : 'resists'} ${element}`)
      .join(', '),
    [...new Set(movesOf(enemy).map(({ skillId }) => skillOf(skillId).name))].join(', '),
    String(enemy.xp),
    String(enemy.gold),
    `\`${enemy.id}\``,
  ]);
  const maps = Object.values(content.maps).map((map) => [
    map.name,
    `${map.width} x ${map.height}`,
    String(map.actors.length),
    [...new Set(map.exits.map(({ to }) => content.maps[to.mapId]?.name ?? to.mapId))].join(', '),
    `\`${map.id}\``,
  ]);
  return new Map([
    [
      'items.md',
      page(
        'Items',
        'Everything the party can carry. Shops pay half the price.',
        table(['Name', 'Kind', 'Description', 'Bonus or limit', 'Price', 'Id'], items),
      ),
    ],
    [
      'skills.md',
      page(
        'Skills',
        'What the heroes learn, and at which level.',
        table(['Hero', 'Level', 'Skill', 'MP', 'Description'], skills),
      ),
    ],
    [
      'enemies.md',
      page(
        'Enemies',
        'Everything that fights back. **Bosses are listed too**, so this page spoils who they are.',
        table(
          ['Name', 'About', 'HP', 'Attack', 'Defence', 'Agility', 'Elements', 'Moves', 'XP', 'Gold', 'Id'],
          enemies,
        ),
      ),
    ],
    [
      'characters.md',
      page(
        'Characters',
        'Everyone who can speak.',
        table(['Name', 'About', 'Sprite'], characters.map(({ name, about, sprite }) => [name, about, `\`${sprite}\``])),
      ),
    ],
    [
      'maps.md',
      page('Maps', 'Every area, with its size in tiles.', table(['Name', 'Size', 'People', 'Leads to', 'Id'], maps)),
    ],
  ]);
}
