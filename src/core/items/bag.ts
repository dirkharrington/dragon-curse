/** The items the party carries, counted by kind. */
export type Bag = Readonly<Record<string, number>>;

/** One kind of item. */
export interface Item {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** The most the party can carry. */
  readonly limit: number;
}

/** How many of an item the party carries. */
export function countOf(bag: Bag, itemId: string): number {
  return bag[itemId] ?? 0;
}

/** The bag with more of an item in it, or null when they would not all fit. */
export function addToBag(bag: Bag, item: Item, count: number): Bag | null {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError(`Cannot add ${count} of ${item.id}`);
  }
  const total = countOf(bag, item.id) + count;
  return total > item.limit ? null : { ...bag, [item.id]: total };
}
