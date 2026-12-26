import type { Battle, Conditions, Order } from '../../src/core/battle/battle';
import { ATTACK, STATUS_RULES, type Skill, type Status } from '../../src/core/battle/effects';
import { canPay, gearPlaces, missingFor, nextUpgrade, pieceAt, type GearPlace, type Price } from '../../src/core/forge/forge';
import { countOf, type Gear, type Material, type Potion } from '../../src/core/items/bag';
import { canWear, worksIn } from '../../src/core/items/use';
import {
  bonusOf,
  GEAR_SLOTS,
  gearOf,
  newPiece,
  powerOf,
  skillsOf,
  type GearPiece,
  type Hero,
  type Power,
} from '../../src/core/party/hero';
import { mostToBuy, type Shop } from '../../src/core/shop/shop';
import type { Command } from '../../src/core/state/events';
import { lookup } from '../../src/core/state/lookup';
import type { Content, GameState } from '../../src/core/state/state';

/** Someone with less than this share of health is helped during a battle. */
const HELP_BELOW = 0.45;
/** Between battles there is time to look after smaller wounds. */
const TEND_BELOW = 0.65;
/** With less than this, and nothing left to help, it is time to go back and rest. */
const REST_BELOW = 0.4;
/** How many of the cheapest potion to carry. */
const SUPPLY = 5;
/** Kept for a night at the inn. */
const PURSE = 12;
/** How many blows that break a shield to keep magic for, against someone who raises one. */
const BREAKS = 3;
/** With this many enemies, something that hits all of them is worth its magic. */
const CROWD = 3;

/** One way of giving somebody health. */
interface Help {
  readonly amount: number;
  readonly order: Exclude<Order, { type: 'guard' }>;
}

const healthOf = (content: Content, hero: Hero): { share: number; missing: number } => {
  const { maxHp } = powerOf(content, hero);
  return { share: hero.hp / maxHp, missing: maxHp - hero.hp };
};

/** How much health something gives back to whoever it is used on. */
const healing = ({ effects }: Pick<Skill, 'effects'>, { wisdom }: Power): number =>
  effects.reduce(
    (sum, effect) => (effect.type === 'heal' ? sum + effect.amount + effect.perWisdom * wisdom : sum),
    0,
  );

const skillsWith = (content: Content, hero: Hero): readonly Skill[] =>
  skillsOf(content, hero)
    .map((id) => lookup(content.skills, id, 'skill'))
    .filter(({ cost }) => cost <= hero.mp);

const potionsIn = (content: Content, state: GameState): readonly Potion[] =>
  Object.values(content.items).filter(
    (item): item is Potion => item.kind === 'potion' && countOf(state.bag, item.id) > 0,
  );

/** The smallest help that makes up for at least half of the harm, or else the greatest there is. */
const bestHelp = (helps: readonly Help[], missing: number): Help | undefined => {
  const byAmount = helps.filter(({ amount }) => amount > 0).sort((a, b) => a.amount - b.amount);
  return byAmount.find(({ amount }) => amount >= missing / 2) ?? byAmount.at(-1);
};

const helpsFor = (
  content: Content,
  state: GameState,
  hero: Hero,
  target: number,
  isLeft: (itemId: string) => boolean,
  canCast: boolean,
): readonly Help[] => {
  const power = powerOf(content, hero);
  const skills = canCast ? skillsWith(content, hero) : [];
  return [
    ...skills.map(
      (skill): Help => ({
        amount: healing(skill, power),
        order: { type: 'skill', skillId: skill.id, target },
      }),
    ),
    ...potionsIn(content, state)
      .filter(({ id }) => isLeft(id))
      .map(
        (item): Help => ({
          amount: healing(item, power),
          order: { type: 'item', itemId: item.id, target },
        }),
      ),
  ];
};

/** What a blow or a spell would do to an enemy, as well as a player can guess it. */
const harm = (skill: Skill, power: Power, defence: number): number =>
  skill.effects.reduce((sum, effect) => {
    if (effect.type === 'strike') {
      return sum + Math.max(1, power.attack / 2 - defence / 4) * effect.power;
    }
    return effect.type === 'blast' ? sum + effect.amount + effect.perWisdom * power.wisdom : sum;
  }, 0);

const suffersFrom = (conditions: Conditions, rule: 'skipsTurn' | 'mutes'): boolean =>
  (Object.keys(conditions) as Status[]).some((status) => STATUS_RULES[status][rule]);

const attackWith = (content: Content, hero: Hero, battle: Battle, canCast: boolean): Order => {
  const standing = battle.foes.flatMap(({ enemyId, hp }, index) =>
    hp > 0 ? [{ index, hp, enemy: lookup(content.enemies, enemyId, 'enemy') }] : [],
  );
  const weakest = standing.reduce((a, b) => (b.hp < a.hp ? b : a));
  const isBig = standing.some(({ enemy }) => enemy.isBoss);
  const isCrowd = standing.length >= CROWD;
  const power = powerOf(content, hero);
  const raisesShield = standing.some(({ enemy }) =>
    enemy.moves.some(({ skillId }) =>
      lookup(content.skills, skillId, 'skill').effects.some(({ type }) => type === 'cover'),
    ),
  );
  const skills = canCast ? skillsWith(content, hero) : [];
  const kept = raisesShield ? BREAKS * (skills.find(breaks)?.cost ?? 0) : 0;
  // Magic is saved for the fights that need it, and for the moments in them that do.
  const special = skills.filter(
    ({ target, cost }) =>
      hero.mp - cost >= kept &&
      ((isBig && target === 'one-foe') || ((isBig || isCrowd) && target === 'all-foes')),
  );
  const [best] = [lookup(content.skills, ATTACK, 'skill'), ...special]
    .map((skill) => ({
      skillId: skill.id,
      harm:
        harm(skill, power, weakest.enemy.defence) * (skill.target === 'all-foes' ? standing.length : 1),
    }))
    .sort((a, b) => b.harm - a.harm);
  return { type: 'skill', skillId: (best as { skillId: string }).skillId, target: weakest.index };
};

const breaks = ({ effects }: Skill): boolean =>
  effects.some((effect) => effect.type === 'strike' && effect.breaks === true);

/** How to bring down a raised shield, if there is one that a single blow can break. */
const breakingOrder = (content: Content, hero: Hero, battle: Battle, canCast: boolean): Order | null => {
  const target = battle.foes.findIndex(({ hp, cover }) => hp > 0 && cover > 0);
  if (target < 0) {
    return null;
  }
  if (battle.foes[target]?.cover === 1) {
    return { type: 'skill', skillId: ATTACK, target };
  }
  const breaker = (canCast ? skillsWith(content, hero) : []).find(breaks);
  return breaker === undefined ? null : { type: 'skill', skillId: breaker.id, target };
};

/**
 * What a player of middling skill would order this round: after a warning, break
 * the shield in front of it or guard, help whoever is badly hurt, and otherwise
 * strike the weakest enemy.
 */
export function ordersFor(content: Content, state: GameState): readonly Order[] {
  const { battle, party, bag } = state;
  if (battle === null) {
    throw new Error('There is no battle to give orders in');
  }
  const isWarned = battle.foes.some(({ hp, prepared }) => hp > 0 && prepared !== null);
  const orders: Order[] = [];
  const planned = (itemId: string): number =>
    orders.filter((order) => order.type === 'item' && order.itemId === itemId).length;
  const isHelped = (index: number): boolean =>
    orders.some((order) => order.type !== 'guard' && order.target === index && isHelp(content, order));

  party.forEach((hero, index) => {
    const conditions = battle.conditions[index] as Conditions;
    if (hero.hp === 0 || suffersFrom(conditions, 'skipsTurn')) {
      orders.push({ type: 'guard' });
      return;
    }
    const canCast = !suffersFrom(conditions, 'mutes');
    if (isWarned) {
      orders.push(breakingOrder(content, hero, battle, canCast) ?? { type: 'guard' });
      return;
    }
    const [worst] = party
      .map((one, at) => ({ at, hp: one.hp, ...healthOf(content, one) }))
      .filter(({ at, hp, share }) => hp > 0 && share < HELP_BELOW && !isHelped(at))
      .sort((a, b) => a.share - b.share);
    const help =
      worst === undefined
        ? undefined
        : bestHelp(
            helpsFor(
              content,
              state,
              hero,
              worst.at,
              (itemId) => countOf(bag, itemId) > planned(itemId),
              canCast,
            ),
            worst.missing,
          );
    orders.push(
      help?.order ??
        breakingOrder(content, hero, battle, canCast) ??
        attackWith(content, hero, battle, canCast),
    );
  });
  return orders;
}

/** Whether an order gives health to a hero. */
const isHelp = (content: Content, order: Help['order']): boolean => {
  const { effects } =
    order.type === 'item'
      ? (lookup(content.items, order.itemId, 'item') as Potion)
      : lookup(content.skills, order.skillId, 'skill');
  return effects.some(({ type }) => type === 'heal');
};

/** The next thing to do about wounds between two battles, or null when nothing needs or helps. */
export function careFor(content: Content, state: GameState): Command | null {
  for (const [target, hero] of state.party.entries()) {
    const { share, missing } = healthOf(content, hero);
    if (hero.hp === 0 || share >= TEND_BELOW) {
      continue;
    }
    // Magic comes back with a night's sleep, and potions do not.
    for (const [user, healer] of state.party.entries()) {
      const skill = skillsWith(content, healer).find(
        (one) => worksIn(one, 'field') && healing(one, powerOf(content, healer)) > 0,
      );
      if (healer.hp > 0 && skill !== undefined) {
        return { type: 'useSkill', user, skillId: skill.id, target };
      }
    }
    const help = bestHelp(helpsFor(content, state, hero, target, () => true, false), missing);
    if (share < REST_BELOW && help?.order.type === 'item') {
      return { type: 'useItem', itemId: help.order.itemId, target };
    }
  }
  return null;
}

/** Whether it is time to go back and rest, after everything has been done that `careFor` says. */
export function needsRest(content: Content, state: GameState): boolean {
  return state.party.some((hero) => healthOf(content, hero).share < REST_BELOW);
}

const worth = (content: Content, piece: GearPiece): number =>
  Object.values(bonusOf(content.items, piece)).reduce((sum, value) => sum + value, 0);

/** How much better a piece is than what a hero wears there now. */
const gainFrom = (content: Content, hero: Hero, piece: GearPiece): number => {
  const gear = gearOf(content.items, piece);
  const worn = hero.gear[gear.slot];
  return canWear(hero, gear) ? worth(content, piece) - (worn === null ? 0 : worth(content, worn)) : 0;
};

/** The next piece to put on, or null when everyone wears the best there is. */
export function dressing(content: Content, state: GameState): Command | null {
  for (const [hero, wearer] of state.party.entries()) {
    for (const slot of GEAR_SLOTS) {
      const [best] = state.armoury
        .map((one, piece) => ({ piece, one }))
        .filter(({ one }) => gearOf(content.items, one).slot === slot)
        .map(({ piece, one }) => ({ piece, gain: gainFrom(content, wearer, one) }))
        .filter(({ gain }) => gain > 0)
        .sort((a, b) => b.gain - a.gain);
      if (best !== undefined) {
        return { type: 'equip', hero, slot, piece: best.piece };
      }
    }
  }
  return null;
}

/** What everyone wears, and what the next level of it costs, from the worst to the best. */
const upgradesFor = (
  content: Content,
  state: GameState,
): readonly { readonly place: GearPlace; readonly price: Price }[] =>
  gearPlaces(state)
    .filter((place) => 'hero' in place)
    .map((place) => ({ place, piece: pieceAt(state, place) as GearPiece }))
    .sort((a, b) => a.piece.level - b.piece.level)
    .flatMap(({ place, piece }) => {
      const price = nextUpgrade(content, piece);
      return price === null ? [] : [{ place, price }];
    });

/** The next piece to improve at a forge, or null when there is nothing left to do or to pay with. */
export function forging(content: Content, state: GameState): Command | null {
  const next = upgradesFor(content, state).find(
    ({ price }) => canPay(state, price) && state.gold - price.gold >= PURSE,
  );
  return next === undefined ? null : { type: 'upgrade', place: next.place };
}

/** The next thing worth buying in a shop, or null when there is nothing left to want or to spend. */
export function shopping(content: Content, state: GameState, shop: Shop): Command | null {
  const owns = (itemId: string): boolean => state.armoury.some((piece) => piece.itemId === itemId);
  const goods = shop.stock
    .map((id) => lookup(content.items, id, 'item'))
    .filter(({ id, price }) => mostToBuy(content, state, id).count > 0 && state.gold - (price as number) >= PURSE);
  const [gear] = goods
    .filter((item): item is Gear => item.kind === 'gear' && !owns(item.id))
    .map((item) => ({
      itemId: item.id,
      gain: Math.max(...state.party.map((hero) => gainFrom(content, hero, newPiece(item.id)))),
    }))
    .filter(({ gain }) => gain > 0)
    .sort((a, b) => b.gain - a.gain);
  if (gear !== undefined) {
    return { type: 'buy', itemId: gear.itemId, count: 1 };
  }
  const potion = goods.find(
    (item): item is Potion => item.kind === 'potion' && item.effects.some(({ type }) => type === 'heal'),
  );
  if (potion !== undefined && countOf(state.bag, potion.id) < SUPPLY) {
    return { type: 'buy', itemId: potion.id, count: 1 };
  }
  const isNeeded = ({ id }: Material): boolean =>
    upgradesFor(content, state).some(({ price }) => id in missingFor(state, price).materials);
  const material = goods.find((item): item is Material => item.kind === 'material' && isNeeded(item));
  return material === undefined ? null : { type: 'buy', itemId: material.id, count: 1 };
}
