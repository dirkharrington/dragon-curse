import type { Traits } from '../forge/tempers';
import type { Power } from '../party/hero';
import type { Dice } from '../rng/rng';
import type { BattleEvent, Resistance, Who } from './battle';
import { STATUS_RULES, STATUSES, type Effect, type Element, type Status } from './effects';

/** Damage lies this far above or below its middle. */
export const SPREAD = 0.125;
/** The share of the damage that gets past a raised shield. */
export const COVER = 0.2;

/** Someone who takes part, with everything about them that a round can change. */
export interface Fighter {
  readonly who: Who;
  readonly power: Power;
  readonly elements: Resistance;
  readonly immune: readonly Status[];
  readonly traits: Traits;
  hp: number;
  mp: number;
  conditions: Partial<Record<Status, number>>;
  prepared: string | null;
  isGuarding: boolean;
  /** How many more blows a raised shield can take, or 0 without one. */
  cover: number;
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
    /** The least health a blow can leave. More than 0 when nobody may fall. */
    private readonly leastHp = 0,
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

  /** What poison and fire do at the end of a round. */
  endRound(): void {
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
        const { critical, element } = user.traits;
        const isCritical = critical > 0 && this.dice.chance('battle', critical);
        const force = isCritical
          ? user.power.attack
          : user.power.attack / 2 - target.power.defence / 4;
        return this.#hit(target, force * effect.power, effect.element ?? element, {
          isCritical,
          doesBreak: effect.breaks === true,
        });
      }
      case 'blast':
        return this.#hit(
          target,
          effect.amount + effect.perWisdom * user.power.wisdom,
          effect.element,
          { isCritical: false, doesBreak: false },
        );
      case 'heal': {
        const most = Math.round(effect.amount + effect.perWisdom * user.power.wisdom);
        const amount = Math.min(target.power.maxHp - target.hp, most);
        if (amount === 0) {
          return false;
        }
        target.hp += amount;
        this.events.push({ type: 'healed', who: target.who, amount, hp: target.hp });
        return true;
      }
      case 'restore': {
        const amount = Math.min(target.power.maxMp - target.mp, effect.amount);
        if (amount === 0) {
          return false;
        }
        target.mp += amount;
        this.events.push({ type: 'magicRestored', who: target.who, amount, mp: target.mp });
        return true;
      }
      case 'revive':
        if (target.hp > 0) {
          return false;
        }
        target.hp = Math.max(1, Math.floor(target.power.maxHp * effect.share));
        this.events.push({ type: 'revived', who: target.who, hp: target.hp });
        return true;
      case 'afflict': {
        const { status, chance } = effect;
        const isSafe =
          target.immune.includes(status) || target.conditions[status] !== undefined;
        if (isSafe || !this.dice.chance('battle', chance)) {
          return false;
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
      case 'windUp':
        target.prepared = effect.next;
        return true;
      case 'repel':
        return false;
    }
  }

  #hit(
    target: Fighter,
    force: number,
    element: Element | null,
    { isCritical, doesBreak }: { readonly isCritical: boolean; readonly doesBreak: boolean },
  ): boolean {
    const factor = (element === null ? undefined : target.elements[element]) ?? 1;
    const spread = 1 - SPREAD + this.dice.fraction('battle') * SPREAD * 2;
    const { traits } = target;
    const guard = (target.isGuarding ? traits.guard : 1) * (target.cover > 0 ? COVER : 1);
    const ward = element === null ? 1 : traits.ward;
    this.#hurt(target, Math.max(1, Math.round(force * factor * spread * guard * ward)), {
      isCritical,
      match: factor > 1 ? 'weak' : factor < 1 ? 'strong' : null,
      by: null,
    });
    for (const status of STATUSES) {
      if (target.conditions[status] !== undefined && STATUS_RULES[status].endsWhenHit) {
        this.#cure(target, status);
      }
    }
    if (target.cover > 0) {
      this.#wearCover(target, doesBreak);
    }
    return true;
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

  #hurt(
    target: Fighter,
    amount: number,
    how: Pick<Extract<BattleEvent, { type: 'hurt' }>, 'isCritical' | 'match' | 'by'>,
  ): void {
    target.hp = Math.max(this.leastHp, target.hp - amount);
    this.events.push({ type: 'hurt', who: target.who, amount, hp: target.hp, ...how });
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
