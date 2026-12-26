import { describe, expect, it } from 'vitest';

import { perform } from '../../../src/core/engine';
import { newPiece } from '../../../src/core/party/hero';
import { startScript } from '../../../src/core/script/run';
import { mostToBuy, openShop, sellingPrice } from '../../../src/core/shop/shop';
import type { Command } from '../../../src/core/state/events';
import { MOST_GOLD, type GameState } from '../../../src/core/state/state';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();

const visit = (changes: Partial<GameState>): GameState =>
  startScript(content, makeState(content, changes), 'trade').state;

const ask = (state: GameState, command: Command) => perform(content, state, command);

describe('a shop', () => {
  it('is open while the script waits for it', () => {
    expect(openShop(content, makeState(content))).toBeNull();
    expect(openShop(content, startScript(content, makeState(content), 'opening').state)).toBeNull();
    expect(openShop(content, visit({}))?.id).toBe('stall');
    expect(openShop(content, { ...visit({}), battle: {} as never })).toBeNull();
  });

  it('sells what the party can pay and carry', () => {
    const { state, events } = ask(visit({ gold: 25 }), { type: 'buy', itemId: 'minor-potion', count: 2 });
    expect(state).toMatchObject({ gold: 5, bag: { 'minor-potion': 2 } });
    expect(events).toEqual([{ type: 'bought', itemId: 'minor-potion', count: 2 }]);
    const armed = ask(visit({ gold: 100 }), { type: 'buy', itemId: 'sword', count: 2 });
    expect(armed.state).toMatchObject({ gold: 0, armoury: [newPiece('sword'), newPiece('sword')] });
  });

  it('knows what stands in the way', () => {
    expect(mostToBuy(content, visit({ gold: 15 }), 'minor-potion')).toEqual({ count: 1, limit: 'gold' });
    expect(mostToBuy(content, visit({ gold: 999 }), 'minor-potion')).toEqual({ count: 2, limit: 'room' });
    const full = visit({ gold: 999, bag: { 'minor-potion': 2 } });
    expect(mostToBuy(content, full, 'minor-potion')).toEqual({ count: 0, limit: 'room' });
    expect(mostToBuy(content, visit({ gold: 9999 }), 'sword')).toEqual({ count: 9, limit: 'room' });
    expect(mostToBuy(content, visit({ gold: 9999 }), 'hammer').count).toBe(0);
  });

  it.each([
    ['more than the gold allows', { itemId: 'sword', count: 3 }],
    ['none', { itemId: 'sword', count: 0 }],
    ['half a sword', { itemId: 'sword', count: 0.5 }],
    ['what it does not have', { itemId: 'feast', count: 1 }],
    ['what has no price', { itemId: 'hammer', count: 1 }],
  ])('refuses to sell %s', (_what, order) => {
    const state = visit({ gold: 100 });
    expect(ask(state, { type: 'buy', ...order })).toEqual({ state, events: [] });
  });

  it('pays half', () => {
    const state = visit({ gold: 0, bag: { 'minor-potion': 2 }, armoury: [newPiece('sword')] });
    const sold = ask(state, { type: 'sell', itemId: 'minor-potion', count: 2 });
    expect(sold.state).toMatchObject({ gold: 10, bag: {} });
    expect(sold.events).toEqual([{ type: 'sold', itemId: 'minor-potion', count: 2 }]);
    const disarmed = ask(state, { type: 'sellGear', piece: 0 });
    expect(disarmed.state).toMatchObject({ gold: 25, armoury: [] });
    expect(ask({ ...state, gold: MOST_GOLD }, { type: 'sellGear', piece: 0 }).state.gold).toBe(MOST_GOLD);
    expect(sellingPrice({ price: null } as never)).toBeNull();
  });

  it('buys nothing that matters to the story, nothing that is not there, and nothing while closed', () => {
    const state = visit({ bag: { relic: 1, 'minor-potion': 1 }, armoury: [newPiece('hammer')] });
    const closed = { ...state, script: null };
    for (const [from, command] of [
      [state, { type: 'sell', itemId: 'relic', count: 1 }],
      [state, { type: 'sell', itemId: 'minor-potion', count: 2 }],
      [state, { type: 'sell', itemId: 'nonsense', count: 1 }],
      [state, { type: 'sellGear', piece: 0 }],
      [state, { type: 'sellGear', piece: 5 }],
      [closed, { type: 'buy', itemId: 'minor-potion', count: 1 }],
      [closed, { type: 'sell', itemId: 'minor-potion', count: 1 }],
      [{ ...closed, armoury: [newPiece('sword')] }, { type: 'sellGear', piece: 0 }],
    ] as const) {
      expect(ask(from, command)).toEqual({ state: from, events: [] });
    }
  });
});
