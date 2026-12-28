import { describe, expect, it } from 'vitest';

import type { Battle } from '../../../src/core/battle/battle';
import { fight } from '../../../src/core/battle/fight';
import type { TemperId } from '../../../src/core/forge/tempers';
import { newPiece, type GearSlot } from '../../../src/core/party/hero';
import { startScript } from '../../../src/core/script/run';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, battleWith, cast, eventsOf, GUARD_UP, hero, withLuck } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [plan] = Object.values(plain.heroes);
if (plan === undefined) throw new Error('no hero');
const content = makeContent({
  heroes: {
    ...plain.heroes,
    rowan: { ...plan, skills: [...plan.skills, { level: 5, skillId: 'breaker' }] },
  },
});

const inBattle = (state: GameState): Battle => {
  if (state.battle === null) throw new Error('the battle is over');
  return state.battle;
};

/** Rowan with a tempered piece in one place. */
const wearing = (slot: GearSlot, itemId: string, temper: TemperId | null) => {
  const plain = hero(content, 'rowan', 5, { hp: 60 });
  return { ...plain, gear: { ...plain.gear, [slot]: { ...newPiece(itemId), level: 3, temper } } };
};

/** What a side of the battle took on average over many rounds of the same kind. */
const averageHurt = (
  foe: string,
  party: GameState['party'],
  order: Parameters<typeof fight>[2][number],
  side: 'party' | 'foes',
): number => {
  const amounts = Array.from({ length: 200 }, (_none, seed) => {
    const start = battleWith(content, [foe], { party, rng: { battle: seed * 7919, loot: 0, encounter: 0 } });
    return eventsOf(fight(content, start, [order]).events, 'hurt')
      .filter(({ who, isCritical }) => who.side === side && !isCritical)
      .map(({ amount }) => amount);
  }).flat();
  return amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
};

describe('a tempered weapon', () => {
  const blow = (temper: TemperId | null, foe: string) =>
    averageHurt(foe, [wearing('weapon', 'sword', temper)], ATTACK_FIRST, 'foes');

  it('strikes with its element', () => {
    // Moths burn easily and mind the frost only half as much.
    expect(blow('ember', 'Moth') / blow(null, 'Moth')).toBeCloseTo(1.5, 1);
    expect(blow('frost', 'Moth') / blow(null, 'Moth')).toBeCloseTo(0.5, 1);
    expect(blow('ember', 'Boss')).toBeCloseTo(blow(null, 'Boss'), 0);
  });

  it('says so, for the ears', () => {
    const used = (order: Parameters<typeof fight>[2][number], temper: TemperId | null) => {
      const start = battleWith(content, ['Boss'], { party: [wearing('weapon', 'sword', temper)] });
      return eventsOf(fight(content, start, [order]).events, 'skillUsed').find(({ who }) => who.side === 'party');
    };
    expect(used(ATTACK_FIRST, 'ember')).toMatchObject({ skillId: 'attack', blade: 'fire' });
    expect(used(ATTACK_FIRST, null)).not.toHaveProperty('blade');
    // No weapon is in it.
    expect(used(cast('sparks'), 'ember')).not.toHaveProperty('blade');
  });

  it('does not change what a skill is made of', () => {
    const sparks = (temper: TemperId | null) =>
      averageHurt('Moth', [wearing('weapon', 'sword', temper)], cast('sparks'), 'foes');
    expect(sparks('frost')).toBe(sparks(null));
  });

  it('lands four times as many critical hits when it is keen', () => {
    const share = (temper: TemperId | null): number => {
      let count = 0;
      for (let seed = 0; seed < 2000; seed += 1) {
        const start = battleWith(content, ['Boss'], {
          party: [wearing('weapon', 'sword', temper)],
          rng: { battle: seed * 7919, loot: 0, encounter: 0 },
        });
        const { events } = fight(content, start, [ATTACK_FIRST]);
        count += eventsOf(events, 'hurt').some(({ isCritical }) => isCritical) ? 1 : 0;
      }
      return count / 2000;
    };
    expect(share('keen')).toBeCloseTo(1 / 8, 1);
    expect(share('keen')).toBeGreaterThan(share(null) * 2.5);
  });
});

describe('tempered armour', () => {
  const taken = (temper: TemperId | null, foe: string, order = cast('breather')) =>
    averageHurt(foe, [wearing('armour', 'vest', temper)], order, 'party');

  it('wards off a quarter of the elements, and nothing else', () => {
    expect(taken('ward', 'Icicle') / taken(null, 'Icicle')).toBeCloseTo(0.75, 1);
    expect(taken('ward', 'Rat')).toBe(taken(null, 'Rat'));
  });

  it('makes a guard hold better when it is steadfast', () => {
    expect(taken('steadfast', 'Icicle', GUARD_UP) / taken(null, 'Icicle')).toBeCloseTo(0.3, 1);
    expect(taken(null, 'Icicle', GUARD_UP) / taken(null, 'Icicle')).toBeCloseTo(0.5, 1);
    expect(taken('steadfast', 'Icicle')).toBe(taken(null, 'Icicle'));
  });
});

describe('a raised shield', () => {
  const party = [hero(content, 'rowan', 5, { hp: 60 })];

  /** The knight behind a shield, with the big blow prepared. */
  const covered = (cover = 3): GameState => {
    const start = battleWith(content, ['Knight'], { party });
    const battle = inBattle(start);
    return {
      ...start,
      battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, cover, prepared: 'big-bite' })) },
    };
  };
  const knight = (state: GameState) => inBattle(state).foes[0];

  it('goes up together with a warning', () => {
    const start = battleWith(content, ['Knight'], { party });
    const second = { ...start, battle: { ...inBattle(start), round: 2 } };
    const { state, events } = fight(content, second, [ATTACK_FIRST]);
    expect(eventsOf(events, 'coverRaised')).toEqual([
      { type: 'coverRaised', who: { side: 'foes', index: 0 }, left: 3 },
    ]);
    expect(knight(state)).toMatchObject({ cover: 3, prepared: 'big-bite' });
  });

  it('lets a fifth through and wears down with every blow', () => {
    const { state, events } = fight(content, covered(), [ATTACK_FIRST]);
    const blow = eventsOf(events, 'hurt').find(({ who }) => who.side === 'foes');
    expect(blow?.amount).toBeLessThanOrEqual(5);
    expect(eventsOf(events, 'coverHeld')).toMatchObject([{ left: 2 }]);
    expect(knight(state)?.cover).toBe(2);
    // The prepared attack comes all the same.
    expect(eventsOf(events, 'skillUsed').map(({ skillId }) => skillId)).toEqual(['attack', 'big-bite']);
  });

  it.each([
    ['the last blow', covered(1), ATTACK_FIRST],
    ['a blow that breaks it', covered(3), cast('breaker')],
  ])('gives way to %s, which costs its owner a turn', (_what, start, order) => {
    const { state, events } = fight(content, start, [order]);
    expect(eventsOf(events, 'coverBroken')).toHaveLength(1);
    expect(eventsOf(events, 'turnLost')).toMatchObject([{ status: 'stun' }]);
    expect(eventsOf(events, 'skillUsed')).toHaveLength(1);
    expect(knight(state)).toMatchObject({ cover: 0, prepared: null, conditions: {} });
  });

  it('is of no use to the fallen', () => {
    const start = covered(1);
    const battle = inBattle(start);
    const weak = { ...start, battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, hp: 1 })) } };
    const { events } = fight(content, weak, [ATTACK_FIRST]);
    expect(eventsOf(events, 'coverBroken')).toEqual([]);
    expect(events.at(-1)).toEqual({ type: 'battleEnded', result: 'won' });
  });

  it('means nothing to a blow that breaks shields when there is none', () => {
    const { events } = fight(content, battleWith(content, ['Knight'], { party }), [cast('breaker')]);
    expect(eventsOf(events, 'coverBroken')).toEqual([]);
    const blow = eventsOf(events, 'hurt').find(({ who }) => who.side === 'foes');
    expect(blow?.amount).toBeGreaterThan(5);
  });
});

describe('a battle that is a scene of the story', () => {
  it('ends after its rounds, and nobody falls, wins or loses', () => {
    const start = startScript(content, makeState(content, { gold: 5 }), 'scene');
    expect(start.events.at(-1)).toMatchObject({
      type: 'battleStarted',
      formation: { foes: ['Boss'], background: 'cellar', canFlee: false, rounds: 3 },
    });
    const frail = {
      ...start.state,
      party: start.state.party.map((one) => ({ ...one, hp: 2 })),
      battle: {
        ...inBattle(start.state),
        foes: inBattle(start.state).foes.map((foe) => ({ ...foe, hp: 3 })),
      },
    };
    const first = fight(content, frail, [ATTACK_FIRST]);
    const second = fight(content, first.state, [ATTACK_FIRST]);
    expect(inBattle(second.state).foes[0]?.hp).toBe(1);
    expect(second.state.party[0]?.hp).toBe(1);
    const last = fight(content, second.state, [ATTACK_FIRST]);
    expect(last.events.at(-1)).toEqual({ type: 'battleEnded', result: 'scene' });
    expect(last.state).toMatchObject({ battle: null, gold: 5, beaten: {} });
    expect(last.state.party[0]).toMatchObject({ xp: 0, hp: 1 });
    const all = [first, second, last].flatMap(({ events }) => events);
    expect(eventsOf(all, 'fell')).toEqual([]);
    expect(eventsOf(all, 'battleWon')).toEqual([]);
    // The script is still there and goes on.
    expect(last.state.script?.scriptId).toBe('scene');
  });
});

describe('the count of beaten creatures', () => {
  it('grows with every victory', () => {
    const party = [hero(content, 'rowan', 20)];
    const { state } = withLuck(
      (rng) => fight(content, battleWith(content, ['Rat', 'Rat'], { party, rng, beaten: { Rat: 4, Moth: 1 } }), [cast('sparks')]),
      (outcome) => outcome.state.battle === null,
    );
    expect(state.beaten).toEqual({ Rat: 6, Moth: 1 });
  });
});
