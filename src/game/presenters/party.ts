import type { GameContent } from '../../content/types';
import type { Status } from '../../core/battle/effects';
import { levelAt, powerOf, type Hero, type Power } from '../../core/party/hero';
import { lookup } from '../../core/state/lookup';
import type { GameState } from '../../core/state/state';

/** What the screens show about a hero at a glance. */
export interface HeroCard {
  readonly name: string;
  readonly level: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly mp: number;
  readonly maxMp: number;
  /** Words for everything that ails the hero. */
  readonly ailments: readonly string[];
  /** Whether something takes the edge off every blow. */
  readonly isShielded: boolean;
  /** Whether the hero is stuck in ice. */
  readonly isFrozen: boolean;
}

/** One word for each status, because a colour alone does not reach everyone. */
export const STATUS_WORDS: Readonly<Record<Status, string>> = {
  poison: 'Poisoned',
  burn: 'Burning',
  sleep: 'Asleep',
  silence: 'Silenced',
  stun: 'Stunned',
  frozen: 'Frozen',
  weakened: 'Weaker',
  exposed: 'Exposed',
  bared: 'Scales open',
  shielded: 'Shielded',
  roused: 'Stronger',
};

/** What stands next to a hero without health. */
export const FALLEN = 'Fallen';

/** What a stat is called on the screen. */
export const STAT_WORDS: Readonly<Record<keyof Power, string>> = {
  attack: 'Attack',
  defence: 'Defence',
  agility: 'Agility',
  wisdom: 'Wisdom',
  maxHp: 'Max HP',
  maxMp: 'Max MP',
};

/** The card of one hero. */
export function cardOf(
  content: GameContent,
  hero: Hero,
  ailments: readonly string[] = [],
  isShielded = false,
): HeroCard {
  const { maxHp, maxMp } = powerOf(content, hero);
  return {
    name: lookup(content.heroes, hero.id, 'hero').name,
    level: levelAt(hero.xp),
    hp: hero.hp,
    maxHp,
    mp: hero.mp,
    maxMp,
    ailments,
    isShielded,
    isFrozen: false,
  };
}

/** Whether there are so many heroes that they have to stand closer together. */
export const isCrowded = (count: number): boolean => count > 3;

/** The cards of the whole party, outside a battle. */
export function partyCards(content: GameContent, { party }: GameState): readonly HeroCard[] {
  return party.map((hero) => cardOf(content, hero));
}

/** The card in words, for people who cannot see it. The level is left out unless it is asked for. */
export function cardWords(card: HeroCard, hasLevel = false): string {
  const { name, level, hp, maxHp, mp, maxMp, ailments, isShielded } = card;
  return [
    name,
    ...(hasLevel ? [`level ${level}`] : []),
    `${hp} of ${maxHp} HP`,
    `${mp} of ${maxMp} MP`,
    ...(hp === 0 ? [FALLEN] : ailments),
    ...(isShielded ? [STATUS_WORDS.shielded] : []),
  ].join(', ');
}
