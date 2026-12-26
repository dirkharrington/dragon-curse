import { describe, expect, it } from 'vitest';

import type { Battle, Conditions } from '../../../src/core/battle/battle';
import { newPiece } from '../../../src/core/party/hero';
import type { GameState } from '../../../src/core/state/state';
import { careFor, dressing, needsRest, ordersFor, shopping } from '../../../tools/play/tactics';
import { battleWith, hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const HIT = { type: 'skill', skillId: 'attack', target: 0 };

/** The battle with something about it changed. */
const changed = (state: GameState, changes: (battle: Battle) => Partial<Battle>): GameState => {
  const battle = state.battle as Battle;
  return { ...state, battle: { ...battle, ...changes(battle) } };
};

const suffering = (state: GameState, ...conditions: Conditions[]): GameState =>
  changed(state, () => ({ conditions }));

describe('ordersFor', () => {
  it('strikes the weakest enemy who still stands', () => {
    const start = battleWith(content, ['Rat', 'Moth', 'Rat']);
    const state = changed(start, ({ foes }) => ({
      foes: foes.map((foe, index) => ({ ...foe, hp: [9, 0, 4][index] as number })),
    }));
    const party = [hero(content, 'wren')];
    expect(ordersFor(content, { ...state, party })).toEqual([{ ...HIT, target: 2 }]);
  });

  it('saves magic for bosses and for crowds', () => {
    const party = [hero(content, 'rowan', 2)];
    const orderAgainst = (...foes: string[]) => ordersFor(content, battleWith(content, foes, { party }))[0];
    expect(orderAgainst('Rat')).toEqual(HIT);
    expect(orderAgainst('Boss')).toMatchObject({ skillId: 'smash' });
    expect(orderAgainst('Rat', 'Rat', 'Rat')).toMatchObject({ skillId: 'sparks' });
  });

  it('guards after a warning, and when nothing else is possible', () => {
    const warned = changed(battleWith(content, ['Boss']), ({ foes }) => ({
      foes: foes.map((foe) => ({ ...foe, prepared: 'big-bite' })),
    }));
    expect(ordersFor(content, warned)).toEqual([{ type: 'guard' }]);
    const asleep = suffering(battleWith(content, ['Rat']), { sleep: 2 });
    expect(ordersFor(content, asleep)).toEqual([{ type: 'guard' }]);
    const fallen = battleWith(content, ['Rat'], {
      party: [hero(content, 'rowan', 1, { hp: 0 }), hero(content, 'wren')],
    });
    expect(ordersFor(content, fallen)).toEqual([{ type: 'guard' }, HIT]);
  });

  it('helps with the smallest thing that is enough', () => {
    const party = [hero(content, 'rowan', 1, { hp: 8 })];
    const bag = { 'minor-potion': 1, tonic: 1 };
    expect(ordersFor(content, battleWith(content, ['Rat'], { party, bag }))).toEqual([
      { type: 'item', itemId: 'minor-potion', target: 0 },
    ]);
    // Without a potion, a little magic is better than nothing.
    expect(ordersFor(content, battleWith(content, ['Rat'], { party }))).toEqual([
      { type: 'skill', skillId: 'mend', target: 0 },
    ]);
    const silenced = suffering(battleWith(content, ['Rat'], { party }), { silence: 2 });
    expect(ordersFor(content, silenced)).toEqual([HIT]);
  });

  it('helps everyone once, and does not drink one potion twice', () => {
    const party = [
      hero(content, 'wren', 1, { hp: 5 }),
      hero(content, 'rowan', 1, { hp: 4 }),
      hero(content, 'wren', 1),
    ];
    const start = battleWith(content, ['Rat'], { party, bag: { 'minor-potion': 1 } });
    expect(ordersFor(content, start)).toEqual([
      { type: 'item', itemId: 'minor-potion', target: 1 },
      { type: 'skill', skillId: 'mend', target: 0 },
      HIT,
    ]);
  });

  it('needs a battle', () => {
    expect(() => ordersFor(content, makeState(content))).toThrow('no battle');
  });
});

describe('careFor', () => {
  const wounded = (hp: number, changes: Partial<GameState> = {}, mp = 10): GameState =>
    makeState(content, { party: [hero(content, 'rowan', 1, { hp, mp })], ...changes });

  it('uses magic first, and potions only for bad wounds', () => {
    const bag = { 'minor-potion': 1 };
    expect(careFor(content, wounded(20, { bag }))).toMatchObject({ type: 'useSkill', skillId: 'mend' });
    expect(careFor(content, wounded(20, { bag }, 0))).toBeNull();
    expect(careFor(content, wounded(10, { bag }, 0))).toEqual({
      type: 'useItem',
      itemId: 'minor-potion',
      target: 0,
    });
    expect(careFor(content, wounded(10, {}, 0))).toBeNull();
  });

  it('leaves the healthy and the fallen alone', () => {
    expect(careFor(content, wounded(40))).toBeNull();
    const party = [hero(content, 'wren', 1, { hp: 0 }), hero(content, 'wren', 1, { hp: 15 })];
    expect(careFor(content, makeState(content, { party }))).toBeNull();
    const fallenHealer = [hero(content, 'rowan', 1, { hp: 0 }), hero(content, 'wren', 1, { hp: 15 })];
    expect(careFor(content, makeState(content, { party: fallenHealer }))).toBeNull();
  });

  it('knows when it is time to rest', () => {
    expect(needsRest(content, wounded(10))).toBe(true);
    expect(needsRest(content, wounded(30))).toBe(false);
  });
});

describe('dressing', () => {
  it('puts on whatever is better', () => {
    const state = makeState(content, {
      armoury: [newPiece('bow'), newPiece('sword'), newPiece('vest')],
    });
    expect(dressing(content, state)).toEqual({ type: 'equip', hero: 0, slot: 'weapon', piece: 1 });
    const party = [hero(content, 'wren')];
    expect(dressing(content, { ...state, party })).toMatchObject({ slot: 'weapon', piece: 0 });
    expect(dressing(content, makeState(content))).toBeNull();
  });
});

describe('shopping', () => {
  const shop = { id: 'stall', name: 'Stall', stock: ['minor-potion', 'sword', 'vest'] };
  const buying = (changes: Partial<GameState>, stock = shop.stock) =>
    shopping(content, makeState(content, changes), { ...shop, stock });

  it('buys gear first, then potions, and keeps enough for a bed', () => {
    expect(buying({ gold: 100 })).toEqual({ type: 'buy', itemId: 'vest', count: 1 });
    expect(buying({ gold: 100, armoury: [newPiece('vest')] })).toMatchObject({ itemId: 'sword' });
    expect(buying({ gold: 55 })).toMatchObject({ itemId: 'minor-potion' });
    expect(buying({ gold: 15 })).toBeNull();
  });

  it('wants nothing it has enough of or cannot use', () => {
    expect(buying({ gold: 55, bag: { 'minor-potion': 2 } })).toBeNull();
    expect(buying({ gold: 100 }, ['bow', 'tonic'])).toBeNull();
    const plenty = makeContent({
      items: {
        ...content.items,
        'minor-potion': { ...content.items['feast'], id: 'minor-potion' } as never,
      },
    });
    const full = makeState(plenty, { gold: 55, bag: { 'minor-potion': 5 } });
    expect(shopping(plenty, full, shop)).toBeNull();
  });
});
