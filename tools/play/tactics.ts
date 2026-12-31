import {
  movesOf,
  wordOf,
  type Battle,
  type Conditions,
  type Enemy,
  type Foe,
  type Order,
  type OrderWord,
  type Phase,
  type Riddle,
} from '../../src/core/battle/battle';
import type { Difficulty } from '../../src/core/battle/difficulty';
import { dueIn } from '../../src/core/battle/fight';
import { ATTACK, STATUS_RULES, type Element, type Skill, type Status } from '../../src/core/battle/effects';
import { getsUp, liftOf, traitsOf, type Traits } from '../../src/core/forge/tempers';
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
/** How many potions to carry. */
const SUPPLY = 5;
/** A potion that gives back less than this share of all health is not worth a turn. */
const WORTHWHILE = 0.35;
/** Kept for a night at the inn. */
const PURSE = 12;
/** How many blows that break a shield to keep magic for, against someone who raises one. */
const BREAKS = 3;
/** How many times whoever can help everyone at once keeps enough magic to do so. */
const RESCUES = 3;
/** With this many enemies, something that hits all of them is worth its magic. */
const CROWD = 3;
/** With this many wounded, something that helps all of them is worth its magic. */
const WOUNDED = 2;
/** What does less than this share of what it could do at another time is not worth any magic. */
const IN_VAIN = 1 / 3;
/** With less than this, not even a plain blow is worth lowering the guard. */
const HOPELESS = 0.1;
/** With less than this share of magic left, a tonic is worth a turn against a boss. */
const DRY = 0.2;
/** Whoever has been getting hotter for this many rounds needs something cold. */
const TOO_HOT = 2;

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

const potions = new WeakMap<Content, readonly Potion[]>();

/** Every potion of the game. Somebody asks in every round of a million fights, so it is only looked up once. */
function potionsOf(content: Content): readonly Potion[] {
  const all =
    potions.get(content) ?? Object.values(content.items).filter((item): item is Potion => item.kind === 'potion');
  potions.set(content, all);
  return all;
}

const potionsIn = (content: Content, state: GameState): readonly Potion[] =>
  potionsOf(content).filter(({ id }) => countOf(state.bag, id) > 0);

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
  const skills = canCast ? skillsWith(content, hero).filter(isForOne) : [];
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

const isForOne = ({ target }: Skill): boolean => target !== 'all-allies';

/** What an enemy is like at a moment of the battle. */
interface Moment {
  readonly phase: Phase | undefined;
  /** Whether nothing keeps blows out. */
  readonly isBare: boolean;
}

/** What every part of a skill does to an enemy, as well as a player can guess it, and with what. */
const harms = (
  skill: Skill,
  power: Power,
  traits: Traits,
  enemy: Enemy,
  { phase, isBare }: Moment,
): readonly { readonly amount: number; readonly element: Element | null }[] => {
  const { steel = 1, magic = 1, high } = phase ?? {};
  if (high !== undefined && !getsUp(skill.effects, traits)) {
    return [];
  }
  return skill.effects.flatMap((effect) => {
    if (effect.type !== 'strike' && effect.type !== 'blast') {
      return [];
    }
    const element = effect.element ?? (effect.type === 'strike' ? traits.element : null);
    const force =
      effect.type === 'strike'
        ? Math.max(1, power.attack / 2 - enemy.defence / 4) * effect.power * steel
        : (effect.amount + effect.perWisdom * power.wisdom) * magic;
    const isOpen = isBare || (effect.type === 'strike' && traits.pierces);
    const passes = isOpen ? 1 : (enemy.scales ?? 1);
    const match = (element === null ? undefined : enemy.elements[element]) ?? 1;
    const isFood = element !== null && phase?.feeds === element;
    return [{ element, amount: force * passes * match * (isFood ? -1 : 1) }];
  });
};

const suffersFrom = (conditions: Conditions, rule: 'skipsTurn' | 'mutes'): boolean =>
  (Object.keys(conditions) as Status[]).some((status) => STATUS_RULES[status][rule]);

const attackWith = (
  content: Content,
  hero: Hero,
  battle: Battle,
  canCast: boolean,
  /** Whether somebody already burns something in this round. */
  isBurning: boolean,
  /** Whether somebody can open scales, so that it is worth waiting for that. */
  isOpening: boolean,
  /** The most harm that magic may do, so that nobody gets ideas. */
  limit: number,
): { readonly order: Order; readonly isInVain: boolean } => {
  const standing = battle.foes.flatMap(({ enemyId, hp, phase, conditions }, index) => {
    const enemy = lookup(content.enemies, enemyId, 'enemy');
    const moment = { phase: enemy.phases?.list[phase], isBare: conditions.bared !== undefined };
    return hp > 0 ? [{ index, hp, enemy, moment }] : [];
  });
  const weakest = standing.reduce((a, b) => (b.hp < a.hp ? b : a));
  const isBig = standing.some(({ enemy }) => enemy.isBoss);
  const isCrowd = standing.length >= CROWD;
  const raisesShield = standing.some(({ enemy }) =>
    movesOf(enemy).some(({ skillId }) =>
      lookup(content.skills, skillId, 'skill').effects.some(({ type }) => type === 'cover' || type === 'borrow'),
    ),
  );
  const skills = canCast ? skillsWith(content, hero) : [];
  const rescue = skills.find((skill) => !isForOne(skill) && skill.effects.some(heals));
  const kept =
    (raisesShield ? BREAKS * (skills.find(breaks)?.cost ?? 0) : 0) + RESCUES * (rescue?.cost ?? 0);
  const power = powerOf(content, hero);
  const traits = traitsOf(content.items, hero.gear);
  const harmOf = (skill: Skill, moment: Moment): number => {
    const parts = harms(skill, power, traits, weakest.enemy, moment);
    // What does not grow back does not have to be struck again.
    const isSaving = !isBurning && parts.some(({ element }) => element === 'fire');
    return (
      parts.reduce((sum, { amount }) => sum + amount, 0) *
        (skill.target === 'all-foes' ? standing.length : 1) +
      (isSaving ? (weakest.enemy.regrowth ?? 0) * weakest.enemy.hp : 0)
    );
  };
  // Magic is saved for the fights that need it, and for the moments in them that do.
  const special = skills.filter(
    (skill) =>
      hero.mp - skill.cost >= kept &&
      !(isMagic(skill) && harmOf(skill, weakest.moment) > limit) &&
      ((isBig && skill.target === 'one-foe') || ((isBig || isCrowd) && skill.target === 'all-foes')),
  );
  const blow = lookup(content.skills, ATTACK, 'skill');
  const bestIn = (moment: Moment): Skill =>
    [blow, ...special].reduce((a, b) => (harmOf(b, moment) > harmOf(a, moment) ? b : a));
  const { moment } = weakest;
  const best = bestIn(moment);
  const later = (weakest.enemy.phases?.list ?? [moment.phase]).map(
    (phase): Moment => ({ phase, isBare: moment.isBare || isOpening }),
  );
  const couldBe = Math.max(...later.map((other) => harmOf(bestIn(other), other)));
  const strikeWith = (skill: Skill): Order => ({
    type: 'skill',
    skillId: skill.id,
    target: weakest.index,
  });
  if (harmOf(best, moment) >= couldBe * IN_VAIN) {
    return { order: strikeWith(best), isInVain: false };
  }
  return {
    order: harmOf(blow, moment) >= couldBe * HOPELESS ? strikeWith(blow) : { type: 'guard' },
    isInVain: true,
  };
};

const isMagic = ({ effects }: Skill): boolean => effects.some(({ type }) => type === 'blast');

/** Magic that does less than this share of what a weapon does is not going to be the best by chance. */
const SAFELY_LESS = 0.8;

/**
 * The most that magic may do in this round, if somebody is there who copies the best: less
 * than a weapon does in an order that has already been given.
 */
const mostToShow = (content: Content, { party }: GameState, battle: Battle, orders: readonly Order[]): number => {
  const watcher = battle.foes
    .filter(({ hp }) => hp > 0)
    .map(({ enemyId }) => lookup(content.enemies, enemyId, 'enemy'))
    .find(({ mirrors }) => mirrors === 'strongest');
  if (watcher === undefined) {
    return Infinity;
  }
  const blows = orders.map((order, index) => {
    const hero = party[index] as Hero;
    const skill = order.type === 'skill' ? lookup(content.skills, order.skillId, 'skill') : undefined;
    return skill === undefined || isMagic(skill)
      ? 0
      : harms(skill, powerOf(content, hero), traitsOf(content.items, hero.gear), watcher, {
          phase: undefined,
          isBare: false,
        }).reduce((sum, { amount }) => sum + amount, 0);
  });
  return Math.max(0, ...blows) * SAFELY_LESS;
};

/** Whether a skill of a hero touches whoever it hits with fire, or with another element. */
const touches = (content: Content, { gear }: Hero, { effects }: Skill, wanted: Element): boolean =>
  effects.some(
    (effect) =>
      (effect.type === 'strike' && (effect.element ?? traitsOf(content.items, gear).element) === wanted) ||
      (effect.type === 'blast' && effect.element === wanted),
  );

/** The least that a hero can do to touch somebody with an element. */
const touchingOrder = (
  content: Content,
  hero: Hero,
  target: number,
  canCast: boolean,
  wanted: Element,
): Order | undefined => {
  const [best] = [lookup(content.skills, ATTACK, 'skill'), ...(canCast ? skillsWith(content, hero) : [])]
    .filter((skill) => touches(content, hero, skill, wanted))
    .sort((a, b) => a.cost - b.cost);
  return best && { type: 'skill', skillId: best.id, target };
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

/** How to take a plate off somebody's armour at once, if there is any left, or to get back what was borrowed. */
const platingOrder = (content: Content, hero: Hero, battle: Battle, canCast: boolean): Order | undefined => {
  const target = battle.foes.findIndex(({ hp, plates, loan }) => hp > 0 && (plates > 0 || loan !== null));
  const breaker = (canCast ? skillsWith(content, hero) : []).find(breaks);
  return target < 0 || breaker === undefined ? undefined : { type: 'skill', skillId: breaker.id, target };
};

/**
 * How to bring down somebody in the air, if there is one and the hero has something that gets
 * there. Lightning counts double, and otherwise the least magic will do.
 */
const skyOrder = (content: Content, hero: Hero, battle: Battle, canCast: boolean): Order | undefined => {
  const target = battle.foes.findIndex(({ hp, lift }) => hp > 0 && lift > 0);
  if (target < 0) {
    return undefined;
  }
  const traits = traitsOf(content.items, hero.gear);
  const strengthOf = ({ effects }: Skill): number =>
    effects.reduce((sum, effect) => sum + liftOf(effect, traits), 0);
  const [best] = [lookup(content.skills, ATTACK, 'skill'), ...(canCast ? skillsWith(content, hero) : [])]
    .filter((skill) => strengthOf(skill) > 0)
    .sort((a, b) => strengthOf(b) - strengthOf(a) || a.cost - b.cost);
  return best && { type: 'skill', skillId: best.id, target };
};

/** What to do without the word for a blow, or for a guard. */
const instead = (content: Content, hero: Hero, battle: Battle, order: Order, canCast: boolean): Order => {
  const target = battle.foes.findIndex(({ hp }) => hp > 0);
  if (order.type === 'guard') {
    return { type: 'skill', skillId: ATTACK, target };
  }
  const power = powerOf(content, hero);
  const strengthOf = ({ effects }: Skill): number =>
    effects.reduce(
      (sum, effect) =>
        effect.type === 'strike'
          ? sum + (power.attack / 2) * effect.power
          : effect.type === 'blast'
            ? sum + effect.amount + effect.perWisdom * power.wisdom
            : sum,
      0,
    );
  const [best] = (canCast ? skillsWith(content, hero) : [])
    .filter((skill) => strengthOf(skill) > 0)
    .sort((a, b) => strengthOf(b) - strengthOf(a));
  return best === undefined ? { type: 'guard' } : { type: 'skill', skillId: best.id, target };
};

/** Whether something ends frost. */
const thaws = (effect: Skill['effects'][number]): boolean =>
  effect.type === 'cure' && effect.statuses.includes('frozen');

/** How to free somebody from frost: all at once if there are several, and with an item before magic. */
const thawingOrder = (
  content: Content,
  state: GameState,
  hero: Hero,
  frozen: readonly number[],
  isLeft: (itemId: string) => boolean,
  canCast: boolean,
): Order | undefined => {
  const [target] = frozen;
  if (target === undefined) {
    return undefined;
  }
  const warm = canCast ? skillsWith(content, hero).filter(({ effects }) => effects.some(thaws)) : [];
  const forAll = warm.filter((skill) => !isForOne(skill));
  const items = potionsIn(content, state).filter(({ id, effects }) => effects.some(thaws) && isLeft(id));
  const spell = ({ id }: Skill): Order => ({ type: 'skill', skillId: id, target });
  const [best] = [
    ...(frozen.length > 1 ? forAll.map(spell) : []),
    ...items.map(({ id }): Order => ({ type: 'item', itemId: id, target })),
    ...warm.filter(isForOne).map(spell),
    ...forAll.map(spell),
  ];
  return best;
};

/** The first skill of a hero that is for the whole party and does something in particular. */
const forEveryone = (
  content: Content,
  hero: Hero,
  does: (effect: Skill['effects'][number]) => boolean,
): Order | undefined => {
  const skill = skillsWith(content, hero).find((one) => !isForOne(one) && one.effects.some(does));
  return skill && { type: 'skill', skillId: skill.id, target: 0 };
};

/** What somebody does who takes a lesson: whatever the teacher says, with the first thing there is for it. */
function asTold(content: Content, { party, bag }: GameState, due: OrderWord): Order {
  switch (due) {
    case 'attack':
      return { type: 'skill', skillId: ATTACK, target: 0 };
    case 'skills':
      return { type: 'skill', skillId: skillsOf(content, party[0] as Hero)[0] as string, target: 0 };
    case 'items':
      return { type: 'item', itemId: Object.keys(bag)[0] as string, target: 0 };
    case 'guard':
      return { type: 'guard' };
  }
}

/**
 * What a player of middling skill would order this round: after a warning, break
 * the shield in front of it or guard, wake the fallen, help whoever is badly hurt, find
 * shelter from a boss, and otherwise strike the weakest enemy with whatever hurts it
 * most. When nothing gets through for now, it is time to look after smaller wounds. While
 * somebody copies the last in the row, that one does nothing worth copying, and while
 * somebody copies the best, that is never magic. Whoever has lost their name
 * is helped, a lamp that has gone out is lit, and whoever is getting too hot is cooled.
 */
export function ordersFor(content: Content, state: GameState): readonly Order[] {
  const { battle, party, bag } = state;
  if (battle === null) {
    throw new Error('There is no battle to give orders in');
  }
  const due = dueIn(content, battle)?.due;
  if (due !== undefined && due !== 'flee') {
    return [asTold(content, state, due)];
  }
  const isWarned = battle.foes.some(({ hp, prepared }) => hp > 0 && prepared !== null);
  const orders: Order[] = [];
  const planned = (itemId: string): number =>
    orders.filter((order) => order.type === 'item' && order.itemId === itemId).length;
  const { gone } = battle.words;
  const isLeft = (itemId: string): boolean => gone !== 'items' && countOf(bag, itemId) > planned(itemId);
  const isHelped = (index: number): boolean =>
    orders.some(
      (order) =>
        order.type !== 'guard' &&
        (order.target === index || isForAll(content, order)) &&
        isHelp(content, order),
    );
  const isThawed = (index: number): boolean =>
    orders.some(
      (order) =>
        order.type !== 'guard' &&
        (order.target === index || isForAll(content, order)) &&
        effectsOf(content, order).some(thaws),
    );
  const isBig = battle.foes.some(({ enemyId }) => lookup(content.enemies, enemyId, 'enemy').isBoss);
  const isSheltered = (): boolean =>
    battle.conditions.some(({ shielded }) => shielded !== undefined) ||
    orders.some((order) => isShelter(content, order));

  const canAct = party.map(
    ({ hp }, index) => hp > 0 && !suffersFrom(battle.conditions[index] as Conditions, 'skipsTurn'),
  );
  const isCopied = battle.foes.some(
    ({ hp, enemyId }) => hp > 0 && lookup(content.enemies, enemyId, 'enemy').mirrors === 'last',
  );
  /** Who has to be careful, or -1 if nobody is, or if there is nobody else to do any harm. */
  const example = isCopied && canAct.filter(Boolean).length > 1 ? canAct.lastIndexOf(true) : -1;

  /** Whether somebody already brings fire in this round, or another element. */
  const isTouched = (wanted: Element): boolean =>
    orders.some(
      (order, at) =>
        order.type === 'skill' &&
        touches(content, party[at] as Hero, lookup(content.skills, order.skillId, 'skill'), wanted),
    );
  /** Who has to be touched with an element now, or -1. */
  const inNeedOf = (wanted: Element): number =>
    isTouched(wanted)
      ? -1
      : battle.foes.findIndex(({ hp, heat, phase, enemyId }) => {
          const { phases } = lookup(content.enemies, enemyId, 'enemy');
          return hp > 0 && (wanted === 'frost' ? heat >= TOO_HOT : phases?.list[phase]?.until === wanted);
        });

  party.forEach((hero, index) => {
    const conditions = battle.conditions[index] as Conditions;
    if (canAct[index] !== true) {
      orders.push({ type: 'guard' });
      return;
    }
    const canCast = gone !== 'skills' && !suffersFrom(conditions, 'mutes');
    const say = (order: Order): void => {
      orders.push(wordOf(order) === gone ? instead(content, hero, battle, order, canCast) : order);
    };
    if (isWarned) {
      say(breakingOrder(content, hero, battle, canCast) ?? { type: 'guard' });
      return;
    }
    const fallen = party.findIndex((one, at) => one.hp === 0 && !isHelped(at));
    const wakeUp = canCast ? skillsWith(content, hero).find(({ effects }) => wakes(effects)) : undefined;
    const waker = potionsIn(content, state).find(({ id, effects }) => wakes(effects) && isLeft(id));
    if (fallen >= 0 && wakeUp !== undefined) {
      orders.push({ type: 'skill', skillId: wakeUp.id, target: fallen });
      return;
    }
    if (fallen >= 0 && waker !== undefined) {
      orders.push({ type: 'item', itemId: waker.id, target: fallen });
      return;
    }
    if (index === example) {
      orders.push({ type: 'guard' });
      return;
    }
    const wounded = (below: number): readonly { readonly at: number; readonly missing: number }[] =>
      party
        .map((one, at) => ({ at, hp: one.hp, ...healthOf(content, one) }))
        .filter(({ at, hp, share }) => hp > 0 && share < below && !isHelped(at))
        .sort((a, b) => a.share - b.share);
    const helpBelow = (share: number): Order | undefined => {
      const [worst] = wounded(share);
      if (worst === undefined) {
        return undefined;
      }
      const forAll =
        canCast && wounded(TEND_BELOW).length >= WOUNDED
          ? forEveryone(content, hero, heals)
          : undefined;
      return (
        forAll ??
        bestHelp(helpsFor(content, state, hero, worst.at, isLeft, canCast), worst.missing)?.order
      );
    };
    // Whoever thaws in this round anyway needs no help.
    const frozen = party.flatMap((one, at) =>
      one.hp > 0 && (battle.conditions[at]?.frozen ?? 0) > 1 && !isThawed(at) ? [at] : [],
    );
    const lost = party.findIndex((_one, at) => battle.conditions[at]?.unnamed !== undefined && !isHelped(at));
    // Any help will do, so it is the smallest.
    const [call] = helpsFor(content, state, hero, lost, isLeft, canCast)
      .filter(({ amount }) => amount > 0)
      .sort((a, b) => a.amount - b.amount);
    const touching = (wanted: Element): Order | undefined => {
      const target = inNeedOf(wanted);
      return target < 0 ? undefined : touchingOrder(content, hero, target, canCast, wanted);
    };
    const shelter =
      isBig && canCast && !isSheltered() ? forEveryone(content, hero, shields) : undefined;
    const urgent =
      helpBelow(HELP_BELOW) ??
      (lost < 0 ? undefined : call?.order) ??
      touching('fire') ??
      touching('frost') ??
      thawingOrder(content, state, hero, frozen, isLeft, canCast) ??
      breakingOrder(content, hero, battle, canCast) ??
      shelter ??
      platingOrder(content, hero, battle, canCast) ??
      skyOrder(content, hero, battle, canCast);
    if (urgent !== undefined) {
      say(urgent);
      return;
    }
    const tonic = isBig && hero.mp < powerOf(content, hero).maxMp * DRY ? potionsIn(content, state).find(({ id, effects }) => effects.some(({ type }) => type === 'restore') && isLeft(id)) : undefined;
    if (tonic !== undefined) {
      say({ type: 'item', itemId: tonic.id, target: index });
      return;
    }
    const { order, isInVain } = attackWith(
      content,
      hero,
      battle,
      canCast,
      isTouched('fire'),
      party.some(({ hp, gear }) => hp > 0 && traitsOf(content.items, gear).pierces),
      mostToShow(content, state, battle, orders),
    );
    say((isInVain ? helpBelow(TEND_BELOW) : undefined) ?? order);
  });
  return orders;
}

/**
 * What comes next in a battle: orders, or the answer to a riddle.
 *
 * @param isGuessing Whether it has not read what is written on the walls.
 * @param difficulty How hard the enemies hit, if that is not as hard as ever.
 */
export function replyTo(
  content: Content,
  state: GameState,
  isGuessing = false,
  difficulty?: Difficulty,
): Command {
  const { battle } = state;
  if (battle !== null && dueIn(content, battle)?.due === 'flee') {
    return { type: 'flee' };
  }
  const open = battle?.riddle ?? null;
  if (battle === null || open === null) {
    return { type: 'fight', orders: ordersFor(content, state), ...(difficulty && { difficulty }) };
  }
  const { enemyId, hp } = battle.foes[open.foe] as Foe;
  const { answers, right } = lookup(content.enemies, enemyId, 'enemy').riddles?.list[open.index] as Riddle;
  // The health that somebody has left is as good as a throw of the dice.
  return { type: 'answer', option: isGuessing ? (right + hp) % answers.length : right };
}

/** Whether everybody who can do anything just strikes, so that "All attack" would do. */
export function isPlain({ party }: GameState, orders: readonly Order[]): boolean {
  const given = orders.filter((_order, index) => (party[index] as Hero).hp > 0);
  return given.length > 0 && given.every((order) => order.type === 'skill' && order.skillId === ATTACK);
}

const heals = ({ type }: Skill['effects'][number]): boolean => type === 'heal';

const wakes = (effects: Skill['effects']): boolean => effects.some(({ type }) => type === 'revive');

const shields = (effect: Skill['effects'][number]): boolean =>
  effect.type === 'afflict' && effect.status === 'shielded';

const isShelter = (content: Content, order: Order): boolean =>
  order.type === 'skill' && lookup(content.skills, order.skillId, 'skill').effects.some(shields);

const isForAll = (content: Content, order: Help['order']): boolean =>
  order.type === 'skill' && !isForOne(lookup(content.skills, order.skillId, 'skill'));

const effectsOf = (content: Content, order: Help['order']): Skill['effects'] =>
  order.type === 'item'
    ? (lookup(content.items, order.itemId, 'item') as Potion).effects
    : lookup(content.skills, order.skillId, 'skill').effects;

/** Whether an order gives health to a hero, or wakes one. */
const isHelp = (content: Content, order: Help['order']): boolean => {
  const effects = effectsOf(content, order);
  return wakes(effects) || effects.some(({ type }) => type === 'heal');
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
        (one) => isForOne(one) && worksIn(one, 'field') && healing(one, powerOf(content, healer)) > 0,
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

/** What a piece adds up to for a hero. Whoever lives by magic does not care how hard a blow is. */
const worth = (content: Content, { id }: Hero, piece: GearPiece): number => {
  const { growth } = lookup(content.heroes, id, 'hero');
  const { attack, ...rest } = { attack: 0, ...bonusOf(content.items, piece) };
  return Object.values(rest).reduce(
    (sum, value) => sum + value,
    growth.wisdom > growth.strength ? 0 : attack,
  );
};

/** How much better a piece is than what a hero wears there now. */
const gainFrom = (content: Content, hero: Hero, piece: GearPiece): number => {
  const gear = gearOf(content.items, piece);
  const worn = hero.gear[gear.slot];
  return canWear(hero, gear)
    ? worth(content, hero, piece) - (worn === null ? 0 : worth(content, hero, worn))
    : 0;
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
  const potions = goods.filter((item): item is Potion => item.kind === 'potion');
  const waker = potions.find(({ effects }) => wakes(effects));
  // One for every two heroes, so that there is none for somebody who is alone.
  if (waker !== undefined && countOf(state.bag, waker.id) < Math.floor(state.party.length / 2)) {
    return { type: 'buy', itemId: waker.id, count: 1 };
  }
  // And one for everybody against frost, which takes three turns from whoever is caught in it.
  const warmth = potions.find(({ effects }) => effects.some(thaws) && !effects.some(({ type }) => type === 'heal'));
  if (warmth !== undefined && countOf(state.bag, warmth.id) < state.party.length) {
    return { type: 'buy', itemId: warmth.id, count: 1 };
  }
  const healers = potions.filter(({ effects }) => effects.some(({ type }) => type === 'heal'));
  const power = powerOf(content, state.party[0] as Hero);
  const potion =
    healers.find((item) => healing(item, power) >= power.maxHp * WORTHWHILE) ?? healers.at(-1);
  if (potion !== undefined && countOf(state.bag, potion.id) < SUPPLY) {
    return { type: 'buy', itemId: potion.id, count: 1 };
  }
  // What is in the bag already is set aside for one piece after the other, and so is the gold.
  let { bag, gold } = state;
  for (const { price } of upgradesFor(content, state)) {
    gold -= price.gold;
    const missing = missingFor({ ...state, bag, gold }, price).materials;
    const material = goods.find(
      (item): item is Material =>
        item.kind === 'material' && item.id in missing && gold - (item.price as number) >= PURSE,
    );
    if (material !== undefined) {
      return { type: 'buy', itemId: material.id, count: 1 };
    }
    bag = Object.fromEntries(
      Object.entries(bag).map(([id, count]) => [id, Math.max(0, count - (price.materials[id] ?? 0))]),
    );
  }
  return null;
}
