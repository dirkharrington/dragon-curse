import { describe, expect, it } from 'vitest';

import type { Battle, Conditions, Enemy } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { fight } from '../../../src/core/battle/fight';
import type { TemperId } from '../../../src/core/forge/tempers';
import type { Gear, Potion } from '../../../src/core/items/bag';
import { newPiece, powerOf, type GearSlot } from '../../../src/core/party/hero';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, battleWith, cast, drink, eventsOf, GUARD_UP, hero } from '../../helpers/battle';
import { makeContent } from '../../helpers/world';

const plain = makeContent();
const [rat, attack, sword, antidote] = [
  plain.enemies['Rat'],
  plain.skills['attack'],
  plain.items['sword'] as Gear,
  plain.items['antidote'] as Potion,
];
const [rowan, wren] = [plain.heroes['rowan'], plain.heroes['wren']];
if (!rat || !attack || !rowan || !wren) throw new Error('the test world is incomplete');

const blast = (id: string, element: 'fire' | 'frost' | 'storm' | null): Skill => ({
  ...attack,
  id,
  effects: [{ type: 'blast', amount: 40, perWisdom: 0, element }],
});
const skills: Record<string, Skill> = {
  ...plain.skills,
  flame: blast('flame', 'fire'),
  bolt: blast('bolt', 'storm'),
  wave: blast('wave', null),
  throw: { ...attack, id: 'throw', effects: [{ type: 'strike', power: 1, element: null, reaches: true }] },
  'storm-blow': { ...attack, id: 'storm-blow', effects: [{ type: 'strike', power: 1, element: 'storm' }] },
  stunner: {
    ...attack,
    id: 'stunner',
    effects: [
      { type: 'strike', power: 1, element: null },
      { type: 'afflict', status: 'stun', chance: 1 },
    ],
  },
  freeze: { ...attack, id: 'freeze', effects: [{ type: 'afflict', status: 'frozen', chance: 1 }] },
  curse: { ...attack, id: 'curse', effects: [{ type: 'afflict', status: 'poison', chance: 1 }] },
};
const way = { background: 'cellar', steel: 1, magic: 1, nears: 'Soon.', begins: 'Now.' };
const dragon: Enemy = {
  ...rat,
  id: 'Dragon',
  hp: 5000,
  agility: 1,
  isBoss: true,
  scales: 0.1,
  phases: {
    rounds: 3,
    list: [
      { ...way, moves: [{ skillId: 'attack', weight: 1 }] },
      { ...way, magic: 0.5, high: 4, moves: [{ skillId: 'frost-breath', weight: 1 }] },
    ],
  },
};
const { scales: _scales, ...bird } = dragon;
const world = makeContent({
  skills,
  items: {
    ...plain.items,
    blade: { ...sword, id: 'blade', pierces: true },
    'hot-stone': { ...antidote, id: 'hot-stone', effects: [{ type: 'cure', statuses: ['frozen'] }] },
  },
  enemies: {
    ...plain.enemies,
    Dragon: dragon,
    Bird: { ...bird, id: 'Bird' },
    Queen: { ...rat, id: 'Queen', hp: 5000, agility: 1, moves: [{ skillId: 'freeze', weight: 1 }] },
    Witch: { ...rat, id: 'Witch', hp: 5000, agility: 1, moves: [{ skillId: 'curse', weight: 1 }] },
    Fire: { ...rat, id: 'Fire', hp: 5000, agility: 1, moves: [{ skillId: 'flame', weight: 1 }] },
  },
  heroes: {
    rowan: {
      ...rowan,
      skills: ['smash', 'flame', 'bolt', 'wave', 'throw', 'storm-blow', 'stunner'].map((skillId) => ({ level: 1, skillId })),
    },
    wren: { ...wren, skills: [] },
  },
});

const wielding = (itemId: string, temper: TemperId | null = null) => {
  const bare = hero(world, 'rowan', 20, { hp: 130, mp: 30 });
  return { ...bare, gear: { ...bare.gear, weapon: { ...newPiece(itemId), temper } } };
};
const smith = wielding('sword');
const archer = (() => {
  const bare = hero(world, 'wren', 20, { hp: 100 });
  return { ...bare, gear: { ...bare.gear, weapon: newPiece('bow') } };
})();

const seeded = (battle: number) => ({ battle: battle * 7919, loot: 0, encounter: 0 });
const against = (foe: string, party: GameState['party'], seed = 1): GameState =>
  battleWith(world, [foe], { party, rng: seeded(seed), bag: { 'hot-stone': 2 } });
const inBattle = ({ battle }: GameState): Battle => {
  if (battle === null) throw new Error('the battle is over');
  return battle;
};
const foeOf = (state: GameState) => inBattle(state).foes[0] as Battle['foes'][number];
const withFoe = (state: GameState, changes: Partial<Battle['foes'][number]>): GameState => ({
  ...state,
  battle: { ...inBattle(state), foes: inBattle(state).foes.map((foe) => ({ ...foe, ...changes })) },
});
const suffering = (state: GameState, ...conditions: Conditions[]): GameState => ({
  ...state,
  battle: { ...inBattle(state), conditions },
});
const hurts = (events: readonly GameEvent[], side: 'party' | 'foes') =>
  eventsOf(events, 'hurt').filter(({ who }) => who.side === side);
const mean = (amounts: readonly number[]) => amounts.reduce((sum, one) => sum + one, 0) / amounts.length;
const news = (events: readonly GameEvent[], ...types: GameEvent['type'][]) =>
  events.flatMap(({ type }) => (types.includes(type) ? [type] : []));

describe('frost', () => {
  it('costs three turns, and then lets go by itself', () => {
    let { state, events } = fight(world, against('Queen', [smith]), [ATTACK_FIRST]);
    expect(eventsOf(events, 'afflicted')).toEqual([
      { type: 'afflicted', who: { side: 'party', index: 0 }, status: 'frozen' },
    ]);
    expect(inBattle(state).conditions).toEqual([{ frozen: 3 }]);
    const lost: number[] = [];
    for (let turn = 0; turn < 3; turn += 1) {
      ({ state, events } = fight(world, withFoe(state, { conditions: { stun: 1 } }), [ATTACK_FIRST]));
      lost.push(eventsOf(events, 'turnLost').filter(({ status }) => status === 'frozen').length);
    }
    expect(lost).toEqual([1, 1, 1]);
    expect(eventsOf(events, 'cured').map(({ status }) => status)).toContain('frozen');
    expect(inBattle(state).conditions).toEqual([{}]);
  });

  it('cannot get at somebody who defends, or who stands behind one', () => {
    const { state, events } = fight(world, against('Queen', [smith]), [GUARD_UP]);
    expect(eventsOf(events, 'withstood')).toEqual([
      { type: 'withstood', who: { side: 'party', index: 0 }, status: 'frozen' },
    ]);
    expect(news(events, 'unaffected', 'afflicted')).toEqual([]);
    expect(inBattle(state).conditions).toEqual([{}]);
    // Poison does not care.
    const poisoned = fight(world, against('Witch', [smith]), [GUARD_UP]);
    expect(eventsOf(poisoned.events, 'withstood')).toEqual([]);
    expect(eventsOf(poisoned.events, 'afflicted')).toHaveLength(1);
  });

  it('keeps out half of all harm', () => {
    const taken = (conditions: Conditions) =>
      mean(
        Array.from({ length: 200 }, (_none, seed) =>
          hurts(fight(world, suffering(against('Icicle', [smith], seed), conditions), [ATTACK_FIRST]).events, 'party'),
        )
          .flat()
          .map(({ amount }) => amount),
      );
    expect(taken({ frozen: 3 }) / taken({})).toBeCloseTo(0.5, 1);
  });

  it('gives way to fire, but not to other harm', () => {
    const after = (foe: string) =>
      eventsOf(fight(world, suffering(against(foe, [smith]), { frozen: 3 }), [ATTACK_FIRST]).events, 'cured');
    expect(after('Fire')).toEqual([{ type: 'cured', who: { side: 'party', index: 0 }, status: 'frozen' }]);
    expect(after('Icicle')).toEqual([]);
    expect(after('Rat')).toEqual([]);
  });

  it('gives way to warmth from a friend, who can act at once if it is quick enough', () => {
    const start = suffering(against('Knight', [smith, archer]), { frozen: 3 }, {});
    const { state, events } = fight(world, start, [ATTACK_FIRST, drink('hot-stone')]);
    expect(eventsOf(events, 'cured')).toHaveLength(1);
    expect(state.bag['hot-stone']).toBe(1);
    expect(eventsOf(events, 'turnLost')).toEqual([]);
    expect(eventsOf(events, 'skillUsed').some(({ who }) => who.side === 'party' && who.index === 0)).toBe(true);
  });
});

describe('an enemy in the air', () => {
  const inTheAir = (party: GameState['party'], foe = 'Bird', changes = {}, seed = 1) =>
    withFoe(against(foe, party, seed), { phase: 1, left: 3, lift: 4, ...changes });

  it('takes off when its time comes, and lands again', () => {
    let state = against('Bird', [smith]);
    const heights: number[] = [];
    const said: string[] = [];
    for (let round = 1; round <= 7; round += 1) {
      heights.push(foeOf(state).lift);
      const next = fight(world, state, [GUARD_UP]);
      said.push(...news(next.events, 'phaseBegan', 'phaseNears'));
      state = { ...next.state, party: [smith] };
    }
    expect(heights).toEqual([0, 0, 0, 4, 4, 4, 0]);
    expect(said).toEqual(['phaseNears', 'phaseBegan', 'phaseNears', 'phaseBegan']);
  });

  it.each([
    ['a plain blow', ATTACK_FIRST, 4],
    ['a blow with fire in it', cast('smash'), 4],
    ['something thrown', cast('throw'), 3],
    ['a spell', cast('wave'), 3],
    ['lightning in a blow', cast('storm-blow'), 2],
    ['lightning', cast('bolt'), 2],
  ])('is only reached by some things: %s', (_what, order, lift) => {
    const { state, events } = fight(world, inTheAir([smith]), [order]);
    expect(foeOf(state).lift).toBe(lift);
    expect(eventsOf(events, 'outOfReach')).toHaveLength(lift === 4 ? 1 : 0);
    expect(hurts(events, 'foes')).toHaveLength(lift === 4 ? 0 : 1);
    expect(news(events, 'unaffected')).toEqual([]);
  });

  it('is reached by arrows, and by a blade with a storm in it', () => {
    expect(foeOf(fight(world, inTheAir([archer]), [ATTACK_FIRST]).state).lift).toBe(3);
    expect(foeOf(fight(world, inTheAir([wielding('sword', 'storm')]), [ATTACK_FIRST]).state).lift).toBe(2);
    expect(foeOf(fight(world, inTheAir([wielding('sword', 'ember')]), [ATTACK_FIRST]).state).lift).toBe(4);
  });

  it('is spared everything else that comes with a blow it is out of reach of', () => {
    const { state, events } = fight(world, inTheAir([smith]), [cast('stunner')]);
    expect(eventsOf(events, 'outOfReach')).toHaveLength(1);
    expect(eventsOf(events, 'afflicted')).toEqual([]);
    expect(foeOf(state).conditions).toEqual({});
  });

  it.each([
    ['one blow', ATTACK_FIRST, 1],
    ['lightning, which counts double', cast('bolt'), 2],
    ['lightning, if one would do', cast('bolt'), 1],
  ])('is brought down by %s', (_what, order, lift) => {
    const party = order === ATTACK_FIRST ? [archer] : [smith];
    const start = inTheAir(party, 'Bird', { lift, left: 2, prepared: 'big-bite' });
    const { state, events } = fight(world, start, [order]);
    const who = { side: 'foes', index: 0 };
    expect(eventsOf(events, 'broughtDown')).toEqual([{ type: 'broughtDown', who }]);
    // It loses its turn, and what it had planned.
    expect(eventsOf(events, 'turnLost')).toEqual([{ type: 'turnLost', who, status: 'stun' }]);
    expect(foeOf(state)).toMatchObject({ phase: 0, left: 2, lift: 0, prepared: null });
    expect(news(events, 'phaseBegan', 'phaseNears')).toEqual([]);
  });

  it('stays up there when it is beaten', () => {
    const { events } = fight(world, inTheAir([smith], 'Bird', { lift: 1, hp: 1 }), [cast('bolt')]);
    expect(news(events, 'broughtDown', 'battleWon')).toEqual(['battleWon']);
  });

  it('is as open to blows and spells as its way of fighting says', () => {
    const dealt = (phase: number) =>
      mean(
        Array.from({ length: 200 }, (_none, seed) =>
          hurts(fight(world, inTheAir([smith], 'Bird', { phase, lift: 4 * phase }, seed), [cast('wave')]).events, 'foes'),
        )
          .flat()
          .map(({ amount }) => amount),
      );
    expect(dealt(1) / dealt(0)).toBeCloseTo(0.5, 1);
  });
});

describe('scales', () => {
  const dealt = (party: GameState['party'], order: typeof ATTACK_FIRST, conditions: Conditions = {}) => {
    const blows = Array.from({ length: 200 }, (_none, seed) =>
      hurts(fight(world, withFoe(against('Dragon', party, seed), { conditions }), [order]).events, 'foes'),
    )
      .flat()
      .filter(({ isCritical }) => !isCritical);
    return { amount: mean(blows.map(({ amount }) => amount)), match: blows[0]?.match };
  };

  it('let little through, whether it is steel or a spell, until they are open', () => {
    for (const order of [ATTACK_FIRST, cast('wave')]) {
      const [closed, open] = [dealt([smith], order), dealt([smith], order, { bared: 2 })];
      expect(closed.amount / open.amount).toBeCloseTo(0.1, 1);
      expect([closed.match, open.match]).toEqual(['strong', null]);
    }
  });

  it('do not stop a blade that cuts through them, but stop the spells of whoever has one', () => {
    const cutter = wielding('blade');
    expect(dealt([cutter], ATTACK_FIRST).match).toBeNull();
    expect(dealt([cutter], cast('wave')).match).toBe('strong');
  });

  it('stay open until the end of the next round', () => {
    const cutter = wielding('blade');
    const first = fight(world, against('Dragon', [cutter]), [ATTACK_FIRST]);
    const bared = (events: readonly GameEvent[]) =>
      events.flatMap((event) =>
        (event.type === 'afflicted' || event.type === 'cured') && event.status === 'bared' ? [event.type] : [],
      );
    expect(bared(first.events)).toEqual(['afflicted']);
    expect(foeOf(first.state).conditions).toEqual({ bared: 1 });
    // Another blow keeps them open, and that goes without saying.
    const kept = fight(world, first.state, [ATTACK_FIRST]);
    expect(bared(kept.events)).toEqual([]);
    expect(foeOf(kept.state).conditions).toEqual({ bared: 1 });
    const closed = fight(world, kept.state, [GUARD_UP]);
    expect(bared(closed.events)).toEqual(['cured']);
    expect(foeOf(closed.state).conditions).toEqual({});
  });

  it('are nothing that others have', () => {
    const { state, events } = fight(world, against('Knight', [wielding('blade')]), [ATTACK_FIRST]);
    expect(eventsOf(events, 'afflicted')).toEqual([]);
    expect(foeOf(state).conditions).toEqual({});
  });

  it('do not matter any more to somebody who falls', () => {
    const { events } = fight(world, withFoe(against('Dragon', [wielding('blade')]), { hp: 1 }), [ATTACK_FIRST]);
    expect(eventsOf(events, 'afflicted')).toEqual([]);
    expect(eventsOf(events, 'battleWon')).toHaveLength(1);
  });
});

describe('the tempers of the north', () => {
  it('let one blow in six land twice', () => {
    const runs = 1200;
    const twice = (temper: TemperId | null) =>
      Array.from({ length: runs }, (_none, seed) => {
        const { events } = fight(world, against('Knight', [wielding('sword', temper)], seed), [ATTACK_FIRST]);
        const echoes = eventsOf(events, 'echoed');
        expect(hurts(events, 'foes')).toHaveLength(1 + echoes.length);
        return echoes.length;
      }).reduce((sum, one) => sum + one, 0) / runs;
    expect(twice('echo')).toBeGreaterThan(0.13);
    expect(twice('echo')).toBeLessThan(0.2);
    expect(twice(null)).toBe(0);
  });

  it('strike nobody who has fallen, and no spell twice', () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const last = withFoe(against('Knight', [wielding('sword', 'echo')], seed), { hp: 1 });
      expect(eventsOf(fight(world, last, [ATTACK_FIRST]).events, 'echoed')).toEqual([]);
      const spell = fight(world, against('Knight', [wielding('sword', 'echo')], seed), [cast('wave')]);
      expect(eventsOf(spell.events, 'echoed')).toEqual([]);
    }
  });

  it('give back a little health every round', () => {
    const warm = (slot: GearSlot, hp: number) => ({
      ...smith,
      hp,
      gear: { ...smith.gear, [slot]: { ...newPiece('vest'), temper: 'hearth' as const } },
    });
    const start = (hp: number) => withFoe(against('Rat', [warm('charm', hp)]), { conditions: { stun: 1 } });
    const { maxHp } = powerOf(world, warm('charm', 1));
    const amount = Math.round(maxHp * 0.04);
    expect(eventsOf(fight(world, start(50), [GUARD_UP]).events, 'healed')).toEqual([
      { type: 'healed', who: { side: 'party', index: 0 }, amount, hp: 50 + amount, by: 'hearth' },
    ]);
    expect(eventsOf(fight(world, start(maxHp), [GUARD_UP]).events, 'healed')).toEqual([]);
    const cold = withFoe(against('Rat', [{ ...smith, hp: 50 }]), { conditions: { stun: 1 } });
    expect(eventsOf(fight(world, cold, [GUARD_UP]).events, 'healed')).toEqual([]);
  });
});
