import type { Element } from '../battle/effects';
import type { GearSlot, Outfit } from '../party/hero';

/** What a finished piece can be tempered with, once it is good enough. */
export const TEMPERS = [
  'keen',
  'ember',
  'frost',
  'storm',
  'ward',
  'steadfast',
  'thorn',
  'tide',
  'mirage',
  'wellspring',
] as const;

/** One of the tempers. A piece holds a single one. */
export type TemperId = (typeof TEMPERS)[number];

/** How often a hero lands a critical hit. */
export const CRITICAL_CHANCE = 1 / 32;
/** The same with a keen weapon. */
export const KEEN_CHANCE = 1 / 8;
/** The share of the damage that a guard lets through. */
export const GUARD = 0.5;
/** The same in steadfast gear. */
export const STEADFAST_GUARD = 0.3;
/** The share of every element that warded gear lets through. */
export const WARD = 0.75;
/** The share of a blow that thorny gear gives back. */
export const THORNS = 0.25;
/** The share of a blow that comes back as health to a weapon with the tide in it. */
export const TIDE = 0.125;

/** How often a blow hits nothing but the mirage that some gear throws. */
export const MIRAGE = 0.1;
/** The magic that every blow gives back to a weapon with a wellspring in it. */
export const WELLSPRING = 3;

/** The level from which the smith puts a mark on a piece, which then does something of its own. */
export const MARKED_FROM = 5;
/** How often a condition bounces off a marked shield. */
export const SHEDS = 0.5;
/** The share of all magic that a marked charm gives back every round. */
export const SPRING = 0.04;

/** What the gear of a fighter does apart from its numbers. */
export interface Traits {
  /** How often a blow is a critical hit. */
  readonly critical: number;
  /** What the weapon is made of, apart from plain steel. */
  readonly element: Element | null;
  /** The share of every element that gets through. */
  readonly ward: number;
  /** The share of the damage that a guard lets through. */
  readonly guard: number;
  /** The share of every blow that hurts whoever struck it. */
  readonly thorns: number;
  /** The share of every blow that heals whoever struck it. */
  readonly tide: number;
  /** How often a blow misses. */
  readonly mirage: number;
  /** The magic that every blow gives back to whoever struck it. */
  readonly wellspring: number;
  /** Whether the first blow of a battle is always a critical hit. */
  readonly opens: boolean;
  /** Whether what would be the last blow leaves one health, once in a battle. */
  readonly endures: boolean;
  /** How often a condition bounces off. */
  readonly sheds: number;
  /** The share of all magic that comes back every round. */
  readonly spring: number;
}

/** Creatures have no smith, and never land a critical hit. */
export const NO_TRAITS: Traits = {
  critical: 0,
  element: null,
  ward: 1,
  guard: GUARD,
  thorns: 0,
  tide: 0,
  mirage: 0,
  wellspring: 0,
  opens: false,
  endures: false,
  sheds: 0,
  spring: 0,
};

const ELEMENT_OF: Partial<Readonly<Record<TemperId, Element>>> = {
  ember: 'fire',
  frost: 'frost',
  storm: 'storm',
};

/** What an outfit does apart from its numbers. The same temper twice does not count twice. */
export function traitsOf(outfit: Outfit): Traits {
  const inWeapon = outfit.weapon?.temper ?? null;
  const worn = [outfit.armour, outfit.shield, outfit.charm].map((piece) => piece?.temper);
  const isMarked = (slot: GearSlot): boolean => (outfit[slot]?.level ?? 0) >= MARKED_FROM;
  return {
    critical: inWeapon === 'keen' ? KEEN_CHANCE : CRITICAL_CHANCE,
    element: (inWeapon === null ? undefined : ELEMENT_OF[inWeapon]) ?? null,
    ward: worn.includes('ward') ? WARD : 1,
    guard: worn.includes('steadfast') ? STEADFAST_GUARD : GUARD,
    thorns: worn.includes('thorn') ? THORNS : 0,
    tide: inWeapon === 'tide' ? TIDE : 0,
    mirage: worn.includes('mirage') ? MIRAGE : 0,
    wellspring: inWeapon === 'wellspring' ? WELLSPRING : 0,
    opens: isMarked('weapon'),
    endures: isMarked('armour'),
    sheds: isMarked('shield') ? SHEDS : 0,
    spring: isMarked('charm') ? SPRING : 0,
  };
}
