import { describe, expect, it } from 'vitest';

import type { Battle, Conditions, Foe, Order } from '../../../src/core/battle/battle';
import type { Status } from '../../../src/core/battle/effects';
import type { GameState } from '../../../src/core/state/state';
import { sameAgain, type Orders } from '../../../src/game/presenters/orders';
import { ATTACK_FIRST, battleWith, cast, drink, GUARD_UP, hero } from '../../helpers/battle';
import { makeContent } from '../../helpers/world';

const content = makeContent();
const [rowan, wren] = [hero(content, 'rowan', 3), hero(content, 'wren', 3)];

const again = (state: GameState, last: Orders, changes: Partial<Battle> = {}): Orders =>
  sameAgain(content, state, { ...(state.battle as Battle), ...changes }, last);

const suffering = (...statuses: readonly (Status | null)[]): Partial<Battle> => ({
  conditions: statuses.map((status): Conditions => (status === null ? {} : { [status]: 2 })),
});

describe('doing the same again', () => {
  const start = (changes: Partial<GameState> = {}, foes = ['Rat', 'Rat']): GameState =>
    battleWith(content, foes, { party: [rowan, wren], ...changes });

  it('gives everybody the order of the last time', () => {
    const orders = [cast('sparks', 0), GUARD_UP];
    expect(again(start(), orders)).toEqual(orders);
    expect(again(start(), [ATTACK_FIRST, cast('attack', 1)])).toEqual([ATTACK_FIRST, cast('attack', 1)]);
  });

  it('asks whoever has not done anything yet, and lets the others sleep', () => {
    expect(again(start(), [])).toEqual([null, null]);
    expect(again(start(), [GUARD_UP, null])).toEqual([GUARD_UP, null]);
    expect(again(start(), [GUARD_UP, GUARD_UP], suffering(null, 'sleep'))).toEqual([GUARD_UP, null]);
    expect(again(start({ party: [rowan, { ...wren, hp: 0 }] }), [GUARD_UP, GUARD_UP])).toEqual([GUARD_UP, null]);
  });

  it('asks whoever has no magic left, no voice or no word for it', () => {
    const poor = start({ party: [{ ...rowan, mp: 0 }, wren] });
    expect(again(poor, [cast('sparks'), GUARD_UP])).toEqual([null, GUARD_UP]);
    expect(again(start(), [cast('sparks'), GUARD_UP], suffering('silence', null))).toEqual([null, GUARD_UP]);
    expect(again(start(), [ATTACK_FIRST, GUARD_UP], suffering('silence', null))).toEqual([ATTACK_FIRST, GUARD_UP]);
    const { words } = start().battle as Battle;
    expect(again(start(), [ATTACK_FIRST, GUARD_UP], { words: { ...words, gone: 'guard', left: 1 } })).toEqual([
      ATTACK_FIRST,
      null,
    ]);
  });

  it('uses nothing that is not there any more', () => {
    const hurt = [rowan, wren].map((one) => ({ ...one, hp: 5 }));
    const orders = [drink('minor-potion', 0), drink('minor-potion', 1)];
    const after = (count: number): Orders => again(start({ party: hurt, bag: { 'minor-potion': count } }), orders);
    expect(after(2)).toEqual(orders);
    expect(after(1)).toEqual([orders[0], null]);
    expect(after(0)).toEqual([null, null]);
  });

  it('goes on with the next enemy when one has fallen', () => {
    const state = start({}, ['Rat', 'Rat', 'Moth']);
    const { foes } = state.battle as Battle;
    const left = (...standing: number[]): Partial<Battle> => ({
      foes: foes.map((foe, index): Foe => (standing.includes(index) ? foe : { ...foe, hp: 0 })),
    });
    expect(again(state, [cast('attack', 1), GUARD_UP], left(0, 1, 2))[0]).toEqual(cast('attack', 1));
    expect(again(state, [cast('attack', 1), GUARD_UP], left(0, 2))[0]).toEqual(ATTACK_FIRST);
    expect(again(state, [cast('attack', 1), GUARD_UP], left(2))[0]).toEqual(cast('attack', 2));
  });

  it('strikes at nobody who cannot be reached', () => {
    const state = start();
    const { foes } = state.battle as Battle;
    const high = (...aloft: number[]): Partial<Battle> => ({
      foes: foes.map((foe, index): Foe => (aloft.includes(index) ? { ...foe, lift: 2 } : foe)),
    });
    expect(again(state, [ATTACK_FIRST, GUARD_UP], high(0))[0]).toEqual(cast('attack', 1));
    expect(again(state, [ATTACK_FIRST, GUARD_UP], high(0, 1))[0]).toBeNull();
    // The same for a blow at all of them at once.
    const { skills } = content;
    const sweep = { ...skills['sparks'], effects: skills['attack']?.effects } as never;
    const own = makeContent({ skills: { ...skills, sparks: sweep } });
    const swept = (changes: Partial<Battle>): Order | null | undefined =>
      sameAgain(own, state, { ...(state.battle as Battle), ...changes }, [cast('sparks')])[0];
    expect(swept(high(0))).toEqual(cast('sparks'));
    expect(swept(high(0, 1))).toBeNull();
  });

  /** What Rowan is told if the last order was this one, at this health. */
  const tell = (order: Order, party: GameState['party'], changes: Partial<Battle> = {}, over = content): Order | null => {
    const bag = { 'minor-potion': 1, tonic: 1, antidote: 1, ember: 1, broth: 1 };
    const state = battleWith(over, ['Rat'], { party, bag });
    return sameAgain(over, state, { ...(state.battle as Battle), ...changes }, [order])[0] ?? null;
  };

  it('looks after nobody else with what is only for oneself', () => {
    const [well, hurt] = [{ ...rowan, hp: 999 }, { ...rowan, hp: 3 }];
    expect(tell(cast('breather'), [hurt, wren])).toEqual(cast('breather'));
    expect(tell(cast('breather'), [well, { ...wren, hp: 3 }])).toBeNull();
  });

  it('wastes nothing', () => {
    const { items } = content;
    const potion = items['minor-potion'];
    const own = makeContent({
      items: {
        ...items,
        ember: { ...potion, id: 'ember', effects: [{ type: 'revive', share: 0.5 }] } as never,
        broth: { ...potion, id: 'broth', target: 'all-allies' } as never,
        antidote: { ...potion, id: 'antidote', effects: [{ type: 'cure', statuses: ['poison'] }] } as never,
        tonic: { ...potion, id: 'tonic', effects: [{ type: 'restore', amount: 5 }] } as never,
      },
    });
    const fresh = [hero(own, 'rowan', 3, { hp: 999, mp: 999 }), hero(own, 'wren', 3, { hp: 999 })];
    const [first, second] = fresh as [GameState['party'][number], GameState['party'][number]];
    const [tired, down] = [
      { ...second, hp: 3 },
      { ...second, hp: 0 },
    ];
    const isTold = (order: Order, party: GameState['party'], changes?: Partial<Battle>): boolean =>
      tell(order, party, changes, own) !== null;
    expect(isTold(drink('minor-potion', 1), fresh)).toBe(false);
    expect(isTold(drink('minor-potion', 1), [first, tired])).toBe(true);
    expect(isTold(drink('minor-potion', 1), [first, down])).toBe(false);
    expect(isTold(drink('minor-potion', 0), [first, tired])).toBe(false);
    expect(isTold(drink('broth', 0), [first, tired])).toBe(true);
    expect(isTold(drink('broth', 0), fresh)).toBe(false);
    expect(isTold(drink('ember', 1), [first, down])).toBe(true);
    expect(isTold(drink('ember', 1), fresh)).toBe(false);
    expect(isTold(drink('tonic', 0), fresh)).toBe(false);
    expect(isTold(drink('tonic', 0), [{ ...first, mp: 0 }, second])).toBe(true);
    expect(isTold(drink('tonic', 1), [first, down])).toBe(false);
    expect(isTold(drink('antidote', 1), fresh)).toBe(false);
    expect(isTold(drink('antidote', 1), fresh, suffering(null, 'poison'))).toBe(true);
    expect(isTold(drink('antidote', 1), [first, down], suffering(null, 'poison'))).toBe(false);
  });
});
