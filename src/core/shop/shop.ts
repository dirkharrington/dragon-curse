import { countOf, takeFromBag, type Item } from '../items/bag';
import { gainItem } from '../items/gain';
import { gearOf } from '../party/hero';
import { lookup } from '../state/lookup';
import type { Outcome } from '../state/events';
import { MOST_GOLD, type Content, type GameState } from '../state/state';

/** Someone who sells things. */
export interface Shop {
  readonly id: string;
  readonly name: string;
  readonly stock: readonly string[];
}

/** The most pieces of gear that can be bought at once. */
export const GEAR_AT_ONCE = 9;

/** What a shop pays for something, or null if it is never traded. */
export function sellingPrice({ price }: Item): number | null {
  return price === null ? null : Math.floor(price / 2);
}

/** The shop that is open, if a script has opened one. */
export function openShop(content: Content, { battle, script }: GameState): Shop | null {
  if (battle !== null || script === null) {
    return null;
  }
  const line = lookup(content.scripts, script.scriptId, 'script')[script.line];
  return line?.op === 'shop' ? lookup(content.shops, line.shopId, 'shop') : null;
}

/** How many of an item can be bought, and what stands in the way of more. */
export function mostToBuy(
  content: Content,
  { bag, gold }: GameState,
  itemId: string,
): { readonly count: number; readonly limit: 'gold' | 'room' } {
  const item = lookup(content.items, itemId, 'item');
  const room = item.kind === 'gear' ? GEAR_AT_ONCE : item.limit - countOf(bag, itemId);
  const affordable = item.price === null ? 0 : Math.floor(gold / item.price);
  return affordable < room ? { count: affordable, limit: 'gold' } : { count: room, limit: 'room' };
}

const isCount = (count: number, most: number): boolean =>
  Number.isInteger(count) && count >= 1 && count <= most;

/** Buys something from the shop that is open. */
export function buy(content: Content, state: GameState, itemId: string, count: number): Outcome {
  const shop = openShop(content, state);
  if (shop?.stock.includes(itemId) !== true || !isCount(count, mostToBuy(content, state, itemId).count)) {
    return { state, events: [] };
  }
  const { price } = lookup(content.items, itemId, 'item');
  const bought = gainItem(content, state, itemId, count) as GameState;
  return {
    state: { ...bought, gold: state.gold - (price as number) * count },
    events: [{ type: 'bought', itemId, count }],
  };
}

const paid = (state: GameState, item: Item, count: number): Outcome => ({
  state: {
    ...state,
    gold: Math.min(MOST_GOLD, state.gold + (sellingPrice(item) as number) * count),
  },
  events: [{ type: 'sold', itemId: item.id, count }],
});

/** Sells items from the bag to the shop that is open. */
export function sell(content: Content, state: GameState, itemId: string, count: number): Outcome {
  const item = content.items[itemId];
  if (
    openShop(content, state) === null ||
    item === undefined ||
    item.price === null ||
    !isCount(count, countOf(state.bag, itemId))
  ) {
    return { state, events: [] };
  }
  return paid({ ...state, bag: takeFromBag(state.bag, itemId, count) as GameState['bag'] }, item, count);
}

/** Sells one piece of gear from the armoury to the shop that is open. */
export function sellGear(content: Content, state: GameState, piece: number): Outcome {
  const chosen = state.armoury[piece];
  const item = chosen === undefined ? null : gearOf(content.items, chosen);
  if (openShop(content, state) === null || item === null || item.price === null) {
    return { state, events: [] };
  }
  return paid({ ...state, armoury: state.armoury.filter((_one, index) => index !== piece) }, item, 1);
}
