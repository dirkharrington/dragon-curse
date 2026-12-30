import type { Battle, Conditions, Foe, Order } from '../../core/battle/battle';
import { ATTACK, type Effect, type Skill } from '../../core/battle/effects';
import { isPossible, outfitIn, sleeps } from '../../core/battle/fight';
import { getsUp, traitsOf } from '../../core/forge/tempers';
import { countOf, type Potion } from '../../core/items/bag';
import { powerOf, type Hero } from '../../core/party/hero';
import { lookup } from '../../core/state/lookup';
import type { Content, GameState } from '../../core/state/state';

/** The orders of a round, one for each hero. Whoever cannot do anything has none. */
export type Orders = readonly (Order | null)[];

/** Whether a hero can do anything this round. */
export function isAwake({ party }: GameState, { conditions }: Battle, index: number): boolean {
  return (party[index] as Hero).hp > 0 && !sleeps(conditions[index] as Conditions);
}

/** Whether a skill of a hero gets to any of these enemies, or is not meant for them. */
export function canReach(
  { items }: Pick<Content, 'items'>,
  { party }: GameState,
  battle: Battle,
  index: number,
  { target, effects }: Pick<Skill, 'target' | 'effects'>,
  foes: readonly Foe[] = battle.foes,
): boolean {
  const isForFoes = target === 'one-foe' || target === 'all-foes';
  return (
    !isForFoes ||
    foes.some(({ hp, lift }) => hp > 0 && lift === 0) ||
    getsUp(effects, traitsOf(items, outfitIn(battle, party[index] as Hero, index)))
  );
}

/** Whether something would do any good to a hero right now. */
const isOfUse = (content: Content, effects: readonly Effect[], hero: Hero, conditions: Conditions): boolean =>
  effects.some((effect) => {
    switch (effect.type) {
      case 'revive':
        return hero.hp === 0;
      case 'heal':
        return hero.hp > 0 && hero.hp < powerOf(content, hero).maxHp;
      case 'restore':
        return hero.hp > 0 && hero.mp < powerOf(content, hero).maxMp;
      case 'cure':
        return hero.hp > 0 && effect.statuses.some((status) => conditions[status] !== undefined);
      default:
        return true;
    }
  });

/** The same order for this round, or null if it cannot be carried out any more, or would be wasted. */
function again(
  content: Content,
  state: GameState,
  battle: Battle,
  index: number,
  order: Order,
  planned: (itemId: string) => number,
): Order | null {
  if (!isPossible(content, state, battle, index, order)) {
    return null;
  }
  if (order.type === 'guard') {
    return order;
  }
  const isItem = order.type === 'item';
  if (isItem ? countOf(state.bag, order.itemId) <= planned(order.itemId) : isSilenced(battle, index, order.skillId)) {
    return null;
  }
  const what: Pick<Skill, 'target' | 'effects'> = isItem
    ? (lookup(content.items, order.itemId, 'item') as Potion)
    : lookup(content.skills, order.skillId, 'skill');
  if (what.target === 'one-foe') {
    // Whoever has beaten one enemy goes on with the next.
    const aims = [order.target, ...battle.foes.keys()];
    const target = aims.find((at) => {
      const foe = battle.foes[at] as Foe;
      return foe.hp > 0 && canReach(content, state, battle, index, what, [foe]);
    });
    return target === undefined ? null : { ...order, target };
  }
  if (what.target === 'all-foes') {
    return canReach(content, state, battle, index, what) ? order : null;
  }
  const isGood = state.party.some(
    (hero, at) =>
      (what.target === 'all-allies' || at === (what.target === 'self' ? index : order.target)) &&
      isOfUse(content, what.effects, hero, battle.conditions[at] as Conditions),
  );
  return isGood ? order : null;
}

const isSilenced = ({ conditions }: Battle, index: number, skillId: string): boolean =>
  skillId !== ATTACK && conditions[index]?.silence !== undefined;

/**
 * What everybody would do who does the same as last time. Whoever has to be asked, because it
 * does not work any more or would be wasted, has no order.
 *
 * @param last What everybody did the last time they could do anything in this battle.
 */
export function sameAgain(content: Content, state: GameState, battle: Battle, last: Orders): Orders {
  const orders: (Order | null)[] = [];
  const planned = (itemId: string): number =>
    orders.filter((order) => order?.type === 'item' && order.itemId === itemId).length;
  state.party.forEach((_hero, index) => {
    const order = last[index] ?? null;
    orders.push(
      order === null || !isAwake(state, battle, index)
        ? null
        : again(content, state, battle, index, order, planned),
    );
  });
  return orders;
}
