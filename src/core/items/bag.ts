import type { Effect } from '../battle/effects';
import type { GearSlot, Power } from '../party/hero';

/** The items the party carries, counted by kind. Gear is kept in the armoury instead. */
export type Bag = Readonly<Record<string, number>>;

interface ItemBase {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** What it costs in a shop, or null for things that are never traded. */
  readonly price: number | null;
}

/** Something to drink or to use up, in battle and outside. */
export interface Potion extends ItemBase {
  readonly kind: 'potion';
  /** The most the party can carry. */
  readonly limit: number;
  readonly target: 'one-ally' | 'all-allies';
  readonly effects: readonly Effect[];
}

/** Something that matters to the story. */
export interface KeyItem extends ItemBase {
  readonly kind: 'key';
  readonly limit: number;
}

/** Something to work with at a forge. */
export interface Material extends ItemBase {
  readonly kind: 'material';
  readonly limit: number;
  /** What several of them are called, if that is not simply its name. */
  readonly plural?: string;
  /** Where it comes from, if only one place has it. */
  readonly foundIn?: string;
}

/** Something to wear or to wield. */
export interface Gear extends ItemBase {
  readonly kind: 'gear';
  readonly slot: GearSlot;
  readonly bonus: Partial<Power>;
  /** The heroes who can use it, or null for everyone. */
  readonly wearers: readonly string[] | null;
  /** Whether its blows get to somebody in the air, as arrows do. */
  readonly reaches?: true;
  /** Whether it cuts through scales, and leaves them open for the others. */
  readonly pierces?: true;
  /** What whoever wears it looks like on a map, if one can see it from there. */
  readonly look?: string;
}

/** One kind of item. */
export type Item = Potion | Material | KeyItem | Gear;

/** How many of an item the party carries. */
export function countOf(bag: Bag, itemId: string): number {
  return bag[itemId] ?? 0;
}

/** The bag with more of an item in it, or null when they would not all fit. */
export function addToBag(bag: Bag, item: Exclude<Item, Gear>, count: number): Bag | null {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`Cannot add ${count} of ${item.id}`);
  }
  const total = countOf(bag, item.id) + count;
  return total > item.limit ? null : { ...bag, [item.id]: total };
}

/** The bag with fewer of an item in it, or null when there are not enough. */
export function takeFromBag(bag: Bag, itemId: string, count: number): Bag | null {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`Cannot take ${count} of ${itemId}`);
  }
  const left = countOf(bag, itemId) - count;
  if (left < 0) {
    return null;
  }
  const { [itemId]: _previous, ...rest } = bag;
  return left === 0 ? rest : { ...rest, [itemId]: left };
}
