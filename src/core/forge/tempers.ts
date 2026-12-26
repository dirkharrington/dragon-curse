import type { Element } from '../battle/effects';
import type { Outfit } from '../party/hero';

/** What a finished piece can be tempered with, once it is good enough. */
export const TEMPERS = ['keen', 'ember', 'frost', 'storm', 'ward', 'steadfast'] as const;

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
}

/** Creatures have no smith, and never land a critical hit. */
export const NO_TRAITS: Traits = { critical: 0, element: null, ward: 1, guard: GUARD };

const ELEMENT_OF: Partial<Readonly<Record<TemperId, Element>>> = {
  ember: 'fire',
  frost: 'frost',
  storm: 'storm',
};

/** What an outfit does apart from its numbers. The same temper twice does not count twice. */
export function traitsOf(outfit: Outfit): Traits {
  const inWeapon = outfit.weapon?.temper ?? null;
  const worn = [outfit.armour, outfit.shield, outfit.charm].map((piece) => piece?.temper);
  return {
    critical: inWeapon === 'keen' ? KEEN_CHANCE : CRITICAL_CHANCE,
    element: (inWeapon === null ? undefined : ELEMENT_OF[inWeapon]) ?? null,
    ward: worn.includes('ward') ? WARD : 1,
    guard: worn.includes('steadfast') ? STEADFAST_GUARD : GUARD,
  };
}
