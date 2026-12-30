import {
  getsUp,
  LAST_WORD,
  lentTraits,
  NEARLY_BEATEN,
  NO_TRAITS,
  traitsOf,
  type TemperId,
  type Traits,
} from '../forge/tempers';
import { GEAR_SLOTS, type GearPiece, type GearSlot, type HeroContent, type Outfit, type Power } from '../party/hero';
import type { Dice } from '../rng/rng';
import {
  stanceIn,
  type BattleEvent,
  type Loan,
  type Phase,
  type Phases,
  type Plates,
  type Resistance,
  type Who,
} from './battle';
import { HARM, type Difficulty } from './difficulty';
import { STATUS_RULES, STATUSES, type Effect, type Element, type Status } from './effects';

/** Damage lies this far above or below its middle. */
export const SPREAD = 0.125;
/** The share of the damage that gets past a raised shield. */
export const COVER = 0.2;

/** Someone who takes part, with everything about them that a round can change. */
export interface Fighter {
  readonly who: Who;
  readonly power: Power;
  /** The least health that harm can leave. More than 0 when this one may not fall. */
  readonly leastHp: 0 | 1;
  readonly elements: Resistance;
  readonly immune: readonly Status[];
  /** The gear of a hero, without any temper that somebody has borrowed, and what it does. */
  outfit: Outfit;
  traits: Traits;
  /** What this one has borrowed. */
  loan: Loan | null;
  hp: number;
  mp: number;
  conditions: Partial<Record<Status, number>>;
  prepared: string | null;
  isGuarding: boolean;
  /** How many more blows a raised shield can take, or 0 without one. */
  cover: number;
  /** The armour it was built with, if that comes off piece by piece, and what is left of it. */
  readonly armour: Plates | null;
  plates: number;
  wear: number;
  /** What its gear has already done in this battle. */
  hasStruck: boolean;
  wasSaved: boolean;
  /** Whether this one stands in front of the others in this round. */
  isInFront: boolean;
  /** Its ways of fighting, if there are several, and how it stands at the moment. */
  readonly phases: Phases | undefined;
  phase: number;
  left: number;
  lift: number;
  /** The share of all harm that closed scales let through, or 1 without any. */
  readonly scales: number;
  /** The share of all health that grows back every round. */
  readonly regrowth: number;
  /** Whether fire has touched this one in this round. */
  isScorched: boolean;
}

/** The way of fighting that somebody has at the moment, if there are several. */
export const phaseOf = ({ phases, phase }: Pick<Fighter, 'phases' | 'phase'>): Phase | undefined =>
  phases?.list[phase];

/** Begins the next way of fighting. */
export function changePhase(fighter: Fighter, { list }: Phases): void {
  Object.assign(fighter, stanceIn(fighter.phases, (fighter.phase + 1) % list.length));
}

/**
 * Where effects happen. Holds the fighters while one command is carried out,
 * changes them, and writes down everything it does.
 */
export class Arena {
  readonly events: BattleEvent[] = [];

  constructor(
    readonly dice: Dice,
    readonly party: readonly Fighter[],
    readonly foes: readonly Fighter[],
    private readonly items: HeroContent['items'],
    private readonly difficulty: Difficulty = 'normal',
  ) {}

  /** Everyone on a side who still stands. */
  living(side: Who['side']): readonly Fighter[] {
    return this[side].filter(({ hp }) => hp > 0);
  }

  /** Whether one side has nobody left. */
  get isOver(): boolean {
    return this.living('foes').length === 0 || this.living('party').length === 0;
  }

  /**
   * Lets a skill or an item work on its targets. Returns whether it did anything at
   * all. One without effects is only something to see.
   */
  use(user: Fighter, effects: readonly Effect[], targets: readonly Fighter[]): boolean {
    let didAnything = false;
    for (const target of targets) {
      if (target.lift > 0 && !getsUp(effects, user.traits)) {
        this.events.push({ type: 'outOfReach', who: target.who });
        didAnything = true;
        continue;
      }
      let worked = false;
      for (const effect of effects) {
        // Whoever has fallen, even to the first part of this, can only be revived.
        if (target.hp > 0 || effect.type === 'revive') {
          worked = this.#apply(user, effect, target) || worked;
        }
      }
      if (!worked && effects.length > 0) {
        this.events.push({ type: 'unaffected', who: target.who });
      }
      didAnything ||= worked;
    }
    return didAnything;
  }

  /** What poison and fire do at the end of a round, and what grows back in spite of them. */
  endRound(): void {
    for (const foe of this.living('foes')) {
      foe.isScorched ||= foe.conditions.burn !== undefined;
    }
    for (const fighter of [...this.foes, ...this.party]) {
      for (const status of STATUSES) {
        const left = fighter.conditions[status];
        if (left === undefined || this.isOver) {
          continue;
        }
        const rule = STATUS_RULES[status];
        if (rule.hurts > 0) {
          const amount = Math.max(1, Math.floor(fighter.power.maxHp * rule.hurts));
          this.#hurt(fighter, amount, { isCritical: false, match: null, by: status });
        }
        if (!rule.skipsTurn && fighter.hp > 0) {
          this.wearOff(fighter, status, left);
        }
      }
    }
    for (const foe of this.living('foes')) {
      this.#regrow(foe);
    }
    for (const hero of this.isOver ? [] : this.living('party')) {
      const { traits, power } = hero;
      if (traits.hearth > 0) {
        this.#heal(hero, Math.max(1, Math.round(power.maxHp * traits.hearth)), { by: 'hearth' });
      }
      if (traits.spring > 0) {
        this.#restore(hero, Math.max(1, Math.round(power.maxMp * traits.spring)), { by: 'spring' });
      }
    }
  }

  #regrow(foe: Fighter): void {
    const { who, power, regrowth } = foe;
    const amount = Math.min(power.maxHp - foe.hp, Math.round(power.maxHp * regrowth));
    if (amount === 0 || this.isOver) {
      return;
    }
    if (foe.isScorched) {
      this.events.push({ type: 'regrowthStopped', who });
      return;
    }
    foe.hp += amount;
    this.events.push({ type: 'regrew', who, amount, hp: foe.hp });
  }

  /** Takes a round off a status, and ends it when none are left. */
  wearOff(fighter: Fighter, status: Status, left: number): void {
    if (left > 1) {
      fighter.conditions[status] = left - 1;
    } else {
      this.#cure(fighter, status);
    }
  }

  #apply(user: Fighter, effect: Effect, target: Fighter): boolean {
    switch (effect.type) {
      case 'strike': {
        this.#strike(user, effect, target);
        const { echo } = user.traits;
        if (echo > 0 && user.hp > 0 && target.hp > 0 && this.dice.chance('battle', echo)) {
          this.events.push({ type: 'echoed', who: user.who });
          this.#strike(user, effect, target);
        }
        return true;
      }
      case 'blast': {
        const force = effect.amount + effect.perWisdom * user.power.wisdom;
        this.#hit(user, target, force, effect.element, {
          passes: phaseOf(target)?.magic ?? 1,
          isCritical: false,
          doesBreak: false,
          pierces: false,
        });
        return true;
      }
      case 'heal': {
        const most = Math.round(effect.amount + effect.perWisdom * user.power.wisdom);
        return this.#heal(target, most);
      }
      case 'restore':
        return this.#restore(target, effect.amount);
      case 'revive':
        if (target.hp > 0) {
          return false;
        }
        target.hp = Math.max(1, Math.floor(target.power.maxHp * effect.share));
        this.events.push({ type: 'revived', who: target.who, hp: target.hp });
        return true;
      case 'afflict': {
        const { status, chance } = effect;
        if (target.isGuarding && STATUS_RULES[status].isWarded) {
          this.events.push({ type: 'withstood', who: target.who, status });
          return true;
        }
        const isLasting = target.conditions[status] !== undefined && !STATUS_RULES[status].renews;
        const isSafe = target.immune.includes(status) || isLasting;
        if (isSafe || !this.dice.chance('battle', chance)) {
          return false;
        }
        const { sheds } = target.traits;
        if (sheds > 0 && user.who.side !== target.who.side && this.dice.chance('battle', sheds)) {
          this.events.push({ type: 'shrugged', who: target.who, status });
          return true;
        }
        target.conditions[status] = this.dice.int('battle', ...STATUS_RULES[status].rounds);
        this.events.push({ type: 'afflicted', who: target.who, status });
        return true;
      }
      case 'cure': {
        const present = effect.statuses.filter((status) => target.conditions[status] !== undefined);
        for (const status of present) {
          this.#cure(target, status);
        }
        return present.length > 0;
      }
      case 'cover':
        target.cover = effect.blows;
        this.events.push({ type: 'coverRaised', who: target.who, left: effect.blows });
        return true;
      case 'standBefore':
        target.isInFront = true;
        target.isGuarding = true;
        return true;
      case 'borrow':
        return this.#borrow(user, target);
      case 'windUp':
        user.prepared = effect.next;
        return true;
      case 'repel':
        return false;
    }
  }

  /** Takes a temper off the gear of somebody, and gives back the one before. Returns whether there was one. */
  #borrow(user: Fighter, target: Fighter): boolean {
    const { who, outfit } = target;
    const loans = GEAR_SLOTS.flatMap((slot): Loan[] => {
      const temper = outfit[slot]?.temper ?? null;
      return temper === null ? [] : [{ hero: who.index, slot, temper }];
    });
    if (loans.length === 0) {
      return false;
    }
    const loan = this.dice.pick('battle', loans);
    this.#giveBack(user);
    this.#retemper(target, loan.slot, null);
    user.loan = loan;
    user.traits = lentTraits(loan.slot, loan.temper);
    this.events.push({ type: 'borrowed', who: user.who, from: who, slot: loan.slot, temper: loan.temper });
    return true;
  }

  #giveBack(user: Fighter): void {
    if (user.loan === null) {
      return;
    }
    const { hero, slot, temper } = user.loan;
    const owner = this.party[hero] as Fighter;
    this.#retemper(owner, slot, temper);
    user.loan = null;
    user.traits = NO_TRAITS;
    this.events.push({ type: 'gaveBack', who: user.who, to: owner.who, slot, temper });
  }

  #retemper(hero: Fighter, slot: GearSlot, temper: TemperId | null): void {
    hero.outfit = { ...hero.outfit, [slot]: { ...(hero.outfit[slot] as GearPiece), temper } };
    hero.traits = traitsOf(this.items, hero.outfit);
  }

  /** One blow with a weapon. */
  #strike(user: Fighter, effect: Extract<Effect, { type: 'strike' }>, target: Fighter): void {
    const { critical, finishes, opens, pierces } = user.traits;
    const element = effect.element ?? user.traits.element;
    if (target.traits.mirage > 0 && this.dice.chance('battle', target.traits.mirage)) {
      this.events.push({ type: 'missed', who: target.who });
      return;
    }
    const isCritical =
      (opens && !user.hasStruck) || (critical > 0 && this.dice.chance('battle', critical));
    user.hasStruck = true;
    const force = isCritical
      ? user.power.attack
      : user.power.attack / 2 - target.power.defence / 4;
    const last = finishes && target.hp < target.power.maxHp * NEARLY_BEATEN ? LAST_WORD : 1;
    const dealt = this.#hit(user, target, force * effect.power * last, element, {
      passes: phaseOf(target)?.steel ?? 1,
      isCritical,
      doesBreak: effect.breaks === true,
      pierces,
    });
    this.#answer(user, target, dealt);
  }

  /** Gives back health. Returns whether any was missing. */
  #heal(target: Fighter, most: number, why: { readonly by?: 'tide' | 'hearth' } = {}): boolean {
    const amount = Math.min(target.power.maxHp - target.hp, most);
    if (amount === 0) {
      return false;
    }
    target.hp += amount;
    this.events.push({ type: 'healed', who: target.who, amount, hp: target.hp, ...why });
    return true;
  }

  /** Gives back magic. Returns whether any was missing. */
  #restore(target: Fighter, most: number, why: { readonly by?: 'spring' | 'well' } = {}): boolean {
    const amount = Math.min(target.power.maxMp - target.mp, most);
    if (amount === 0) {
      return false;
    }
    target.mp += amount;
    this.events.push({ type: 'magicRestored', who: target.who, amount, mp: target.mp, ...why });
    return true;
  }

  /** What thorns on the armour, and the tide or a wellspring in the blade, do after a blow. */
  #answer(user: Fighter, target: Fighter, dealt: number): void {
    const { tide, wellspring } = user.traits;
    const { thorns } = target.traits;
    if (tide > 0) {
      this.#heal(user, Math.max(1, Math.round(dealt * tide)), { by: 'tide' });
    }
    if (wellspring > 0) {
      this.#restore(user, wellspring, { by: 'well' });
    }
    if (thorns > 0 && target.hp > 0 && user.hp > 0) {
      const amount = Math.max(1, Math.round(dealt * thorns));
      this.#hurt(user, amount, { isCritical: false, match: null, by: 'thorn' });
    }
  }

  /** Lands something on a fighter. Returns how much harm it did. */
  #hit(
    user: Fighter,
    target: Fighter,
    force: number,
    element: Element | null,
    {
      passes,
      isCritical,
      doesBreak,
      pierces,
    }: {
      readonly passes: number;
      readonly isCritical: boolean;
      readonly doesBreak: boolean;
      readonly pierces: boolean;
    },
  ): number {
    const share = (fighter: Fighter, what: 'deals' | 'takes'): number =>
      STATUSES.reduce(
        (all, status) =>
          fighter.conditions[status] === undefined ? all : all * STATUS_RULES[status][what],
        1,
      );
    const plating = 1 - target.plates * (target.armour?.blocks ?? 0);
    const scales = pierces || target.conditions.bared !== undefined ? 1 : target.scales;
    const factor =
      passes * plating * scales * ((element === null ? undefined : target.elements[element]) ?? 1);
    const spread = 1 - SPREAD + this.dice.fraction('battle') * SPREAD * 2;
    const { traits } = target;
    const guard = (target.isGuarding ? traits.guard : 1) * (target.cover > 0 ? COVER : 1);
    const ward = element === null ? 1 : traits.ward;
    const level = user.who.side === 'foes' ? HARM[this.difficulty] : 1;
    const strength = share(user, 'deals') * share(target, 'takes') * level;
    const amount = Math.max(1, Math.round(force * factor * spread * guard * ward * strength));
    target.isScorched ||= element === 'fire';
    this.#hurt(target, amount, {
      isCritical,
      match: factor > 1 ? 'weak' : factor < 1 ? 'strong' : null,
      by: null,
    });
    for (const status of STATUSES) {
      const { endsWhenHit, thaws } = STATUS_RULES[status];
      if (target.conditions[status] !== undefined && (endsWhenHit || (thaws && element === 'fire'))) {
        this.#cure(target, status);
      }
    }
    if (doesBreak) {
      this.#giveBack(target);
    }
    if (target.cover > 0) {
      this.#wearCover(target, doesBreak);
    }
    if (target.plates > 0 && target.hp > 0) {
      this.#wearPlate(target, doesBreak ? target.wear : element === 'storm' ? 2 : 1);
    }
    if (target.scales < 1 && pierces && target.hp > 0) {
      this.#bare(target);
    }
    if (target.lift > 0 && target.hp > 0) {
      this.#wearLift(target, element === 'storm' ? 2 : 1);
    }
    return amount;
  }

  /** Opens scales, or keeps them open for longer. */
  #bare(target: Fighter): void {
    if (target.conditions.bared === undefined) {
      this.events.push({ type: 'afflicted', who: target.who, status: 'bared' });
    }
    target.conditions.bared = STATUS_RULES.bared.rounds[1];
  }

  /** Brings somebody in the air closer to the ground. When they get there, whatever they planned is off. */
  #wearLift(target: Fighter, blows: number): void {
    target.lift = Math.max(0, target.lift - blows);
    if (target.lift === 0) {
      changePhase(target, target.phases as Phases);
      target.prepared = null;
      target.conditions.stun = 1;
      this.events.push({ type: 'broughtDown', who: target.who });
    }
  }

  /** Takes a blow off a raised shield. When it breaks, so does whatever was planned behind it. */
  #wearCover(target: Fighter, doesBreak: boolean): void {
    target.cover = doesBreak ? 0 : target.cover - 1;
    if (target.cover > 0) {
      this.events.push({ type: 'coverHeld', who: target.who, left: target.cover });
      return;
    }
    target.prepared = null;
    target.conditions.stun = 1;
    this.events.push({ type: 'coverBroken', who: target.who });
  }

  /** Wears down the plate that comes off next. The one behind it is as good as new. */
  #wearPlate(target: Fighter, blows: number): void {
    target.wear -= blows;
    if (target.wear <= 0) {
      target.plates -= 1;
      target.wear = (target.armour as Plates).blows;
      this.events.push({ type: 'plateLost', who: target.who, left: target.plates });
    }
  }

  #hurt(
    target: Fighter,
    amount: number,
    how: Pick<Extract<BattleEvent, { type: 'hurt' }>, 'isCritical' | 'match' | 'by'>,
  ): void {
    const { leastHp } = target;
    const isSaved = target.traits.endures && !target.wasSaved && leastHp === 0 && amount >= target.hp;
    target.hp = Math.max(isSaved ? 1 : leastHp, target.hp - amount);
    this.events.push({ type: 'hurt', who: target.who, amount, hp: target.hp, ...how });
    if (isSaved) {
      target.wasSaved = true;
      this.events.push({ type: 'endured', who: target.who });
    }
    if (target.hp === 0) {
      target.conditions = {};
      target.prepared = null;
      target.isGuarding = false;
      target.cover = 0;
      this.events.push({ type: 'fell', who: target.who });
    }
  }

  #cure(target: Fighter, status: Status): void {
    target.conditions = Object.fromEntries(
      Object.entries(target.conditions).filter(([name]) => name !== status),
    );
    this.events.push({ type: 'cured', who: target.who, status });
  }
}
