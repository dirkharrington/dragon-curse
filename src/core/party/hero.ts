import type { TemperId } from '../forge/tempers';
import type { Gear, Item } from '../items/bag';
import { lookup } from '../state/lookup';

/** The places on the body where gear goes. */
export const GEAR_SLOTS = ['weapon', 'armour', 'shield', 'charm'] as const;

/** One of the places for gear. */
export type GearSlot = (typeof GEAR_SLOTS)[number];

/** What someone is born with and grows by. */
export interface Stats {
  readonly hp: number;
  readonly mp: number;
  readonly strength: number;
  readonly toughness: number;
  readonly agility: number;
  readonly wisdom: number;
}

/** What counts in a battle, with gear included. */
export interface Power {
  readonly maxHp: number;
  readonly maxMp: number;
  readonly attack: number;
  readonly defence: number;
  readonly agility: number;
  readonly wisdom: number;
}

/** One piece of gear. Two swords of the same kind are two pieces. */
export interface GearPiece {
  readonly itemId: string;
  /** How often it was improved at a forge. */
  readonly level: number;
  readonly temper: TemperId | null;
}

/** A piece as it comes from the shop. */
export function newPiece(itemId: string): GearPiece {
  return { itemId, level: 0, temper: null };
}

/** What everyone wears. */
export type Outfit = Readonly<Record<GearSlot, GearPiece | null>>;

/** How a hero starts and grows. Written in advance. */
export interface HeroPlan {
  readonly id: string;
  readonly name: string;
  readonly sprite: string;
  /** The least level somebody has who joins later. */
  readonly joinsAt?: number;
  /** The stats on level 1. */
  readonly base: Stats;
  /** What every level adds. Fractions add up over several levels. */
  readonly growth: Stats;
  readonly skills: readonly { readonly level: number; readonly skillId: string }[];
  readonly gear: Partial<Record<GearSlot, string>>;
}

/** A hero in the party. Everything else follows from the experience and the gear. */
export interface Hero {
  readonly id: string;
  readonly xp: number;
  readonly hp: number;
  readonly mp: number;
  readonly gear: Outfit;
}

/** The written content that heroes depend on. */
export interface HeroContent {
  readonly heroes: Readonly<Record<string, HeroPlan>>;
  readonly items: Readonly<Record<string, Item>>;
}

/** The highest level there is. */
export const MAX_LEVEL = 50;

/** All the experience it takes to reach a level. */
export function xpForLevel(level: number): number {
  return Math.round(8 * (level - 1) ** 2.3);
}

/** What every level needs, from the first to the last, because battles ask for levels all the time. */
const XP_FOR_LEVELS = Array.from({ length: MAX_LEVEL }, (_none, index) => xpForLevel(index + 1));

/** The level that goes with an amount of experience. */
export function levelAt(xp: number): number {
  return XP_FOR_LEVELS.findLastIndex((needed) => xp >= needed) + 1;
}

/** The stats of a hero on a level, without gear. */
export function statsAt({ base, growth }: HeroPlan, level: number): Stats {
  const grown = (name: keyof Stats): number => base[name] + Math.floor(growth[name] * (level - 1));
  return {
    hp: grown('hp'),
    mp: grown('mp'),
    strength: grown('strength'),
    toughness: grown('toughness'),
    agility: grown('agility'),
    wisdom: grown('wisdom'),
  };
}

/** The entry of a piece of gear. */
export function gearOf(items: HeroContent['items'], { itemId }: GearPiece): Gear {
  const item = lookup(items, itemId, 'item');
  if (item.kind !== 'gear') {
    throw new Error(`"${itemId}" is nothing to wear`);
  }
  return item;
}

/** The share of a stat that every level of a piece adds. */
const PER_LEVEL = 0.08;
/** What every level adds at least, so that it can be felt early on. */
const LEAST_PER_LEVEL = 2;

/** What a piece adds to the stats, with everything that was done to it at the forge. */
export function bonusOf(items: HeroContent['items'], piece: GearPiece): Partial<Power> {
  const { bonus } = gearOf(items, piece);
  return Object.fromEntries(
    Object.entries(bonus).map(([stat, amount]) => [
      stat,
      // What a piece costs its wearer stays the same.
      amount < 0
        ? amount
        : amount + Math.max(LEAST_PER_LEVEL * piece.level, Math.round(amount * PER_LEVEL * piece.level)),
    ]),
  );
}

/** What a hero brings to a battle on a level in an outfit. */
export function powerWith(content: HeroContent, heroId: string, xp: number, outfit: Outfit): Power {
  const stats = statsAt(lookup(content.heroes, heroId, 'hero'), levelAt(xp));
  const worn = GEAR_SLOTS.flatMap((slot) => {
    const piece = outfit[slot];
    return piece === null ? [] : [bonusOf(content.items, piece)];
  });
  const plus = (base: number, name: keyof Power): number =>
    worn.reduce((sum, bonus) => sum + (bonus[name] ?? 0), base);
  return {
    maxHp: plus(stats.hp, 'maxHp'),
    maxMp: plus(stats.mp, 'maxMp'),
    attack: plus(stats.strength, 'attack'),
    defence: plus(stats.toughness, 'defence'),
    agility: plus(stats.agility, 'agility'),
    wisdom: plus(stats.wisdom, 'wisdom'),
  };
}

/** What powers were last worked out for, by the gear that somebody wore. */
const powers = new WeakMap<
  Outfit,
  { readonly content: HeroContent; readonly id: string; readonly xp: number; readonly power: Power }
>();

/** What a hero brings to a battle right now. Battles ask many times, and it seldom changes. */
export function powerOf(content: HeroContent, { id, xp, gear }: Hero): Power {
  const last = powers.get(gear);
  if (last?.content === content && last.id === id && last.xp === xp) {
    return last.power;
  }
  const power = powerWith(content, id, xp, gear);
  powers.set(gear, { content, id, xp, power });
  return power;
}

/** The skills a hero has learned, in the order they were learned. */
export function skillsOf(content: HeroContent, { id, xp }: Hero): readonly string[] {
  const level = levelAt(xp);
  return lookup(content.heroes, id, 'hero')
    .skills.filter((skill) => skill.level <= level)
    .map(({ skillId }) => skillId);
}

/** A hero on level 1 in the gear they own. */
export function newHero(content: HeroContent, heroId: string): Hero {
  const plan = lookup(content.heroes, heroId, 'hero');
  const piece = (slot: GearSlot): GearPiece | null => {
    const itemId = plan.gear[slot];
    return itemId === undefined ? null : newPiece(itemId);
  };
  const gear = {
    weapon: piece('weapon'),
    armour: piece('armour'),
    shield: piece('shield'),
    charm: piece('charm'),
  };
  const { maxHp, maxMp } = powerWith(content, heroId, 0, gear);
  return { id: heroId, xp: 0, hp: maxHp, mp: maxMp, gear };
}

/** Somebody who joins the party, with as much experience as whoever leads it. */
export function joining(content: HeroContent, heroId: string, leader: Hero): Hero {
  const { joinsAt = 1 } = lookup(content.heroes, heroId, 'hero');
  return rested(content, {
    ...newHero(content, heroId),
    xp: Math.max(leader.xp, xpForLevel(joinsAt)),
  });
}

/** What a hero gained by reaching another level. */
export interface LevelGain {
  readonly level: number;
  /** How much more of everything the hero has now. */
  readonly stats: Stats;
  readonly skillIds: readonly string[];
}

/** A hero with more experience, and what each new level brought. */
export function gainXp(
  content: HeroContent,
  hero: Hero,
  xp: number,
): { readonly hero: Hero; readonly gains: readonly LevelGain[] } {
  const plan = lookup(content.heroes, hero.id, 'hero');
  const before = levelAt(hero.xp);
  const total = Math.min(hero.xp + xp, xpForLevel(MAX_LEVEL));
  const gains: LevelGain[] = [];
  for (let level = before + 1; level <= levelAt(total); level += 1) {
    const [old, now] = [statsAt(plan, level - 1), statsAt(plan, level)];
    gains.push({
      level,
      stats: {
        hp: now.hp - old.hp,
        mp: now.mp - old.mp,
        strength: now.strength - old.strength,
        toughness: now.toughness - old.toughness,
        agility: now.agility - old.agility,
        wisdom: now.wisdom - old.wisdom,
      },
      skillIds: plan.skills.filter((skill) => skill.level === level).map(({ skillId }) => skillId),
    });
  }
  const more = (name: 'hp' | 'mp'): number => gains.reduce((sum, { stats }) => sum + stats[name], 0);
  return { hero: { ...hero, xp: total, hp: hero.hp + more('hp'), mp: hero.mp + more('mp') }, gains };
}

/** A hero with all health and magic back. */
export function rested(content: HeroContent, hero: Hero): Hero {
  const { maxHp, maxMp } = powerOf(content, hero);
  return { ...hero, hp: maxHp, mp: maxMp };
}
