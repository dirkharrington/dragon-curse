import type { GameContent } from '../../content/types';
import type { Status } from '../../core/battle/effects';
import { GEAR_SLOTS, levelAt, powerOf, type Hero, type LevelGain, type Power, type Stats } from '../../core/party/hero';
import { lookup } from '../../core/state/lookup';
import type { Content, GameState } from '../../core/state/state';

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
  silence: 'Silent',
  stun: 'Stunned',
  frozen: 'Frozen',
  weakened: 'Weaker',
  exposed: 'Exposed',
  bared: 'Scales open',
  carried: 'Carried',
  unnamed: 'Nameless',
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

/** What each stat of a hero adds to. The screens only ever name that. */
const ADDS_TO: Readonly<Record<keyof Stats, keyof Power>> = {
  hp: 'maxHp',
  mp: 'maxMp',
  strength: 'attack',
  toughness: 'defence',
  agility: 'agility',
  wisdom: 'wisdom',
};

/** What a new level brings, line by line. */
export function levelLines({ skills }: GameContent, name: string, gain: LevelGain): readonly string[] {
  const gains = (Object.keys(ADDS_TO) as (keyof Stats)[])
    .filter((stat) => gain.stats[stat] > 0)
    .map((stat) => `${STAT_WORDS[ADDS_TO[stat]]} +${gain.stats[stat]}`);
  return [
    `${name} reaches level ${gain.level}!`,
    `${gains.join(', ')}.`,
    ...gain.skillIds.map((id) => `New skill: ${lookup(skills, id, 'skill').name}!`),
  ];
}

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

/** The sprite of a hero on a map. Some clothes change what somebody looks like from far away. */
export function spriteOf({ heroes, items }: Content, { id, gear }: Hero): string {
  const looks = GEAR_SLOTS.flatMap((slot) => {
    const piece = gear[slot];
    const item = piece === null ? null : lookup(items, piece.itemId, 'item');
    return item?.kind === 'gear' && item.look !== undefined ? [item.look] : [];
  });
  return looks[0] ?? lookup(heroes, id, 'hero').sprite;
}
