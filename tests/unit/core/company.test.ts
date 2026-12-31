import { describe, expect, it } from 'vitest';

import { movesOf, stanceIn, type Battle, type Conditions, type Enemy } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { fight } from '../../../src/core/battle/fight';
import type { TemperId } from '../../../src/core/forge/tempers';
import { levelAt, newPiece, powerOf, type GearSlot } from '../../../src/core/party/hero';
import { continueScript, startScript } from '../../../src/core/script/run';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, battleWith, cast, eventsOf, GUARD_UP, hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, attack, rowan, wren] = [
  plain.enemies['Rat'],
  plain.skills['attack'],
  plain.heroes['rowan'],
  plain.heroes['wren'],
];
if (!rat || !attack || !rowan || !wren) throw new Error('the test world is incomplete');

const skills: Record<string, Skill> = {
  ...plain.skills,
  'stand-fast': { ...attack, id: 'stand-fast', target: 'self', cost: 2, effects: [{ type: 'standBefore' }] },
  shelter: {
    ...attack,
    id: 'shelter',
    target: 'all-allies',
    effects: [{ type: 'afflict', status: 'shielded', chance: 1 }],
  },
  thorns: { ...attack, id: 'thorns', effects: [{ type: 'afflict', status: 'weakened', chance: 1 }] },
  spark: {
    ...attack,
    id: 'spark',
    effects: [{ type: 'blast', amount: 20, perWisdom: 0, element: 'fire' }],
  },
  'cold-spark': {
    ...attack,
    id: 'cold-spark',
    effects: [{ type: 'blast', amount: 20, perWisdom: 0, element: 'frost' }],
  },
  torch: { ...attack, id: 'torch', effects: [{ type: 'afflict', status: 'burn', chance: 1 }] },
  sweep: { ...attack, id: 'sweep', target: 'all-foes' },
  'wake-up': { ...attack, id: 'wake-up', target: 'all-allies', effects: [{ type: 'revive', share: 0.5 }] },
};
const bramble: Enemy = { ...rat, id: 'Bramble', hp: 1000, regrowth: 0.1 };
const phase = { background: 'cellar', steel: 1, magic: 1, nears: 'Soon.', begins: 'Now.' };
const keeper: Enemy = {
  ...rat,
  id: 'Keeper',
  hp: 1000,
  phases: {
    rounds: 3,
    list: [
      { ...phase, magic: 0.5, moves: [{ skillId: 'attack', weight: 1 }] },
      { ...phase, steel: 0.25, moves: [{ skillId: 'frost-breath', weight: 1 }] },
    ],
  },
};
const learns = (ids: readonly string[]) => ids.map((skillId) => ({ level: 1, skillId }));
const content = makeContent({
  skills,
  enemies: { ...plain.enemies, Bramble: bramble, Keeper: keeper },
  heroes: {
    rowan: { ...rowan, skills: learns(['stand-fast', 'spark', 'cold-spark', 'torch', 'smash']) },
    wren: { ...wren, joinsAt: 12, skills: learns(['shelter', 'thorns', 'sweep', 'wake-up']) },
  },
});

const party = [hero(content, 'rowan', 10, { hp: 80 }), hero(content, 'wren', 10, { hp: 60 })];
const [leader, friend] = party as [GameState['party'][number], GameState['party'][number]];

const inBattle = (state: GameState): Battle => {
  if (state.battle === null) throw new Error('the battle is over');
  return state.battle;
};
const changed = (state: GameState, changes: Partial<Battle>): GameState => ({
  ...state,
  battle: { ...inBattle(state), ...changes },
});
const suffering = (state: GameState, ...conditions: Conditions[]) => changed(state, { conditions });
const seeded = (battle: number) => ({ battle: battle * 7919, loot: 0, encounter: 0 });
/** The first foe with only so much health left. */
const wounded = (state: GameState, hp: number) =>
  changed(state, { foes: inBattle(state).foes.map((foe) => ({ ...foe, hp })) });
const hurts = (events: readonly GameEvent[], side: 'party' | 'foes') =>
  eventsOf(events, 'hurt').filter(({ who }) => who.side === side);
const mean = (amounts: readonly number[]) => amounts.reduce((sum, one) => sum + one, 0) / amounts.length;

describe('a call for everybody', () => {
  const trio = [{ ...leader, hp: 0 }, friend, { ...leader, hp: 0 }];

  it('wakes everybody who has fallen, and leaves the others alone', () => {
    const start = battleWith(content, ['Bramble'], { party: trio });
    const { state, events } = fight(content, start, [GUARD_UP, cast('wake-up'), GUARD_UP]);
    expect(eventsOf(events, 'revived').map(({ who }) => who.index)).toEqual([0, 2]);
    expect(eventsOf(events, 'unaffected')).toEqual([]);
    expect(state.party.every(({ hp }) => hp > 0)).toBe(true);
  });

  it('does nothing for a party that is up already', () => {
    const { events } = fight(content, battleWith(content, ['Bramble'], { party }), [GUARD_UP, cast('wake-up')]);
    expect(eventsOf(events, 'revived')).toEqual([]);
    expect(eventsOf(events, 'unaffected')).toHaveLength(2);
  });
});

describe('somebody who joins', () => {
  const joinScript = (heroId: string) => ({
    ...content,
    scripts: { ...content.scripts, joins: [{ op: 'join', heroId }, { op: 'say', speaker: null, text: 'Hello.' }] as const },
  });

  it('comes with the experience of the leader, rested and in gear of their own', () => {
    const world = joinScript('wren');
    const start = makeState(world, { party: [hero(world, 'rowan', 15)] });
    const { state, events } = startScript(world, start, 'joins');
    expect(events.at(-1)).toEqual({ type: 'joined', heroId: 'wren' });
    expect(state.party.map(({ id }) => id)).toEqual(['rowan', 'wren']);
    const [first, joined] = state.party as [typeof leader, typeof friend];
    expect(joined.xp).toBe(first.xp);
    expect(joined).toMatchObject({ hp: powerOf(world, joined).maxHp, mp: powerOf(world, joined).maxMp });
    // The script waits for the news to be read, and then goes on.
    expect(eventsOf(continueScript(world, state).events, 'said')[0]?.text).toBe('Hello.');
  });

  it('is never far behind what lies ahead', () => {
    const world = joinScript('wren');
    const { state } = startScript(world, makeState(world), 'joins');
    expect(levelAt(state.party[1]?.xp ?? 0)).toBe(12);
  });

  it('starts from the beginning if nothing else is said', () => {
    const world = joinScript('rowan');
    const alone = makeState(world, { party: [{ ...hero(world, 'wren') }] });
    expect(levelAt(startScript(world, alone, 'joins').state.party[1]?.xp ?? 0)).toBe(1);
  });

  it('only joins once', () => {
    const world = joinScript('wren');
    const { state, events } = startScript(world, makeState(world, { party }), 'joins');
    expect(state.party).toEqual(party);
    expect(eventsOf(events, 'joined')).toEqual([]);
    expect(eventsOf(events, 'said')).toHaveLength(1);
  });
});

describe('Stand Fast', () => {
  const boss = (seed: number) => battleWith(content, ['Boss', 'Boss'], { party, rng: seeded(seed) });

  it('draws every blow, at half strength, however quick it comes', () => {
    const softened: number[] = [];
    const open: number[] = [];
    for (let seed = 0; seed < 60; seed += 1) {
      const { events } = fight(content, boss(seed), [cast('stand-fast'), cast('thorns')]);
      expect(eventsOf(events, 'skillUsed')[0]?.skillId).toBe('stand-fast');
      expect(hurts(events, 'party').every(({ who }) => who.index === 0)).toBe(true);
      softened.push(...hurts(events, 'party').map(({ amount }) => amount));
      const unguarded = fight(content, battleWith(content, ['Boss'], { party: [leader], rng: seeded(seed) }), [
        cast('cold-spark'),
      ]);
      open.push(...hurts(unguarded.events, 'party').map(({ amount }) => amount));
    }
    expect(mean(softened) / mean(open)).toBeLessThan(0.65);
  });

  it('lasts for a round, and does not move the blows of the party', () => {
    const { state, events } = fight(content, boss(1), [cast('stand-fast'), cast('attack', 1)]);
    expect(hurts(events, 'foes')[0]?.who).toEqual({ side: 'foes', index: 1 });
    const victims = new Set<number>();
    for (let seed = 0; seed < 30; seed += 1) {
      const next = fight(content, { ...state, rng: seeded(seed) }, [ATTACK_FIRST, ATTACK_FIRST]);
      hurts(next.events, 'party').forEach(({ who }) => victims.add(who.index));
    }
    expect(victims).toEqual(new Set([0, 1]));
  });

  it('protects nobody any more when the one in front falls', () => {
    const frail = [{ ...leader, hp: 1 }, friend];
    const { events } = fight(content, battleWith(content, ['Boss', 'Boss'], { party: frail }), [
      cast('stand-fast'),
      cast('thorns'),
    ]);
    expect(hurts(events, 'party').map(({ who }) => who.index)).toEqual([0, 1]);
  });

  it('needs somebody who is awake and can speak', () => {
    const asleep = fight(content, suffering(boss(1), { sleep: 3 }, {}), [cast('stand-fast'), GUARD_UP]);
    expect(eventsOf(asleep.events, 'skillUsed').some(({ skillId }) => skillId === 'stand-fast')).toBe(false);
    const hushed = fight(content, suffering(boss(1), { silence: 3 }, {}), [cast('stand-fast'), GUARD_UP]);
    expect(eventsOf(hushed.events, 'orderFailed')).toMatchObject([{ why: 'silence' }]);
  });
});

describe('strength and shelter', () => {
  const taken = (conditions: Conditions, foe: Conditions = {}) =>
    mean(
      Array.from({ length: 150 }, (_none, seed) => {
        const start = battleWith(content, ['Icicle'], { party: [leader], rng: seeded(seed) });
        const [first] = inBattle(start).foes;
        if (first === undefined) throw new Error('no foe');
        const ready = changed(suffering(start, conditions), { foes: [{ ...first, conditions: foe }] });
        return hurts(fight(content, ready, [cast('cold-spark')]).events, 'party').map(({ amount }) => amount);
      }).flat(),
    );

  it('takes a quarter off what a shielded hero suffers, and off what a weakened foe does', () => {
    const open = taken({});
    expect(taken({ shielded: 3 }) / open).toBeCloseTo(0.75, 1);
    expect(taken({}, { weakened: 3 }) / open).toBeCloseTo(0.75, 1);
    expect(taken({ shielded: 3 }, { weakened: 3 }) / open).toBeCloseTo(0.5625, 1);
    // Being weak oneself, or an enemy with a shield, does not help.
    expect(taken({ weakened: 3 }, { shielded: 3 })).toBeCloseTo(open, 5);
  });

  it('is given by skills and wears off', () => {
    const start = battleWith(content, ['Boss'], { party });
    const { state, events } = fight(content, start, [GUARD_UP, cast('shelter')]);
    expect(eventsOf(events, 'afflicted').map(({ who, status }) => [who.index, status])).toEqual([
      [0, 'shielded'],
      [1, 'shielded'],
    ]);
    expect(inBattle(state).conditions).toEqual([{ shielded: 4 }, { shielded: 4 }]);
    // It can be put up again before it ends. What is bad cannot be made to last longer.
    const again = fight(content, suffering(start, { shielded: 2 }, {}), [GUARD_UP, cast('shelter')]);
    expect(eventsOf(again.events, 'afflicted').map(({ who }) => who.index)).toEqual([0, 1]);
    expect(inBattle(again.state).conditions).toEqual([{ shielded: 4 }, { shielded: 4 }]);
    const weak = changed(start, { foes: inBattle(start).foes.map((foe) => ({ ...foe, conditions: { weakened: 3 } })) });
    expect(eventsOf(fight(content, weak, [GUARD_UP, cast('thorns')]).events, 'afflicted')).toEqual([]);
    const last = fight(content, suffering(start, { shielded: 1 }, { weakened: 1 }), [GUARD_UP, GUARD_UP]);
    expect(eventsOf(last.events, 'cured').map(({ status }) => status)).toEqual(['shielded', 'weakened']);
  });
});

describe('what grows back', () => {
  const start = (hp = 500) => wounded(battleWith(content, ['Bramble'], { party }), hp);
  const kinds = (events: readonly GameEvent[]) =>
    events.map(({ type }) => type).filter((type) => type === 'regrew' || type === 'regrowthStopped');

  it('gets back a tenth of its health every round', () => {
    const { state, events } = fight(content, start(), [GUARD_UP, GUARD_UP]);
    expect(eventsOf(events, 'regrew')).toEqual([
      { type: 'regrew', who: { side: 'foes', index: 0 }, amount: 100, hp: 600 },
    ]);
    expect(inBattle(state).foes[0]?.hp).toBe(600);
  });

  it('never has more than it started with', () => {
    expect(eventsOf(fight(content, start(970), [GUARD_UP, GUARD_UP]).events, 'regrew')[0]?.hp).toBe(1000);
    expect(kinds(fight(content, start(1000), [GUARD_UP, GUARD_UP]).events)).toEqual([]);
  });

  it.each([
    ['a spell of fire', cast('spark'), ['regrowthStopped']],
    ['a flame that goes on burning', cast('torch'), ['regrowthStopped']],
    ['frost', cast('cold-spark'), ['regrew']],
    ['plain steel', ATTACK_FIRST, ['regrew']],
  ])('does so unless fire has touched it: %s', (_what, order, expected) => {
    expect(kinds(fight(content, start(), [order, GUARD_UP]).events)).toEqual(expected);
  });

  it('knows the fire in a tempered blade', () => {
    const smith = { ...leader, gear: { ...leader.gear, weapon: { ...newPiece('sword'), temper: 'ember' as const } } };
    const burning = wounded(battleWith(content, ['Bramble'], { party: [smith, friend] }), 500);
    const { state, events } = fight(content, burning, [ATTACK_FIRST, GUARD_UP]);
    expect(kinds(events)).toEqual(['regrowthStopped']);
    // It only counts for this round.
    expect(kinds(fight(content, state, [GUARD_UP, GUARD_UP]).events)).toEqual(['regrew']);
  });

  it('stops burning in the round in which the flame goes out, not before', () => {
    const [foe] = inBattle(start()).foes;
    if (foe === undefined) throw new Error('no foe');
    const last = changed(start(), { foes: [{ ...foe, conditions: { burn: 1 } }] });
    const { state, events } = fight(content, last, [GUARD_UP, GUARD_UP]);
    expect(kinds(events)).toEqual(['regrowthStopped']);
    expect(kinds(fight(content, state, [GUARD_UP, GUARD_UP]).events)).toEqual(['regrew']);
  });

  it('is over with the battle', () => {
    const frail = [{ ...leader, hp: 1 }];
    const lost = fight(content, wounded(battleWith(content, ['Bramble'], { party: frail }), 500), [ATTACK_FIRST]);
    expect(eventsOf(lost.events, 'battleLost')).toHaveLength(1);
    expect(kinds(lost.events)).toEqual([]);
  });
});

describe('ways of fighting that take turns', () => {
  /** The battle as it stands when all rounds before this one are over. */
  const inRound = (round: number, seed = 0) => {
    const start = battleWith(content, ['Keeper'], { party, rng: seeded(seed) });
    const stance = { phase: Math.floor((round - 1) / 3) % 2, left: 3 - ((round - 1) % 3), lift: 0 };
    return changed(start, { round, foes: inBattle(start).foes.map((foe) => ({ ...foe, ...stance })) });
  };

  it('last for their rounds and begin again', () => {
    let state = inRound(1);
    const seen: number[] = [];
    for (let round = 1; round <= 7; round += 1) {
      seen.push(inBattle(state).foes[0]?.phase as number);
      state = { ...fight(content, state, [GUARD_UP, GUARD_UP]).state, party };
    }
    expect(seen).toEqual([0, 0, 0, 1, 1, 1, 0]);
    expect(stanceIn(rat.phases, 0)).toEqual({ phase: -1, left: 0, lift: 0 });
  });

  it('list all their moves for whoever wants to know', () => {
    expect(movesOf(keeper).map(({ skillId }) => skillId)).toEqual(['attack', 'attack', 'frost-breath']);
    expect(movesOf(rat)).toEqual(rat.moves);
  });

  it('are announced a round before, and when they begin', () => {
    const news = (round: number) =>
      fight(content, inRound(round), [GUARD_UP, GUARD_UP]).events.filter(
        ({ type }) => type === 'phaseBegan' || type === 'phaseNears',
      );
    expect(news(1)).toEqual([]);
    expect(news(2)).toEqual([{ type: 'phaseNears', enemyId: 'Keeper', phase: 1 }]);
    expect(news(3)).toEqual([{ type: 'phaseBegan', enemyId: 'Keeper', phase: 1 }]);
    expect(news(5)).toEqual([{ type: 'phaseNears', enemyId: 'Keeper', phase: 0 }]);
    expect(news(6)).toEqual([{ type: 'phaseBegan', enemyId: 'Keeper', phase: 0 }]);
  });

  it('say nothing when the battle is over', () => {
    const frail = { ...inRound(3), party: [{ ...leader, hp: 1 }, { ...friend, hp: 0 }] };
    const { events } = fight(content, frail, [ATTACK_FIRST, ATTACK_FIRST]);
    expect(eventsOf(events, 'battleLost')).toHaveLength(1);
    expect(eventsOf(events, 'phaseBegan')).toEqual([]);
  });

  it('have their own moves', () => {
    const used = (round: number) =>
      eventsOf(fight(content, inRound(round), [GUARD_UP, GUARD_UP]).events, 'skillUsed').map(
        ({ skillId }) => skillId,
      );
    expect(used(1)).toEqual(['attack']);
    expect(used(4)).toEqual(['frost-breath']);
  });

  it('decide what steel and magic can do', () => {
    const dealt = (round: number, order: ReturnType<typeof cast>) => {
      const all = Array.from({ length: 150 }, (_none, seed) =>
        hurts(fight(content, inRound(round, seed), [order, GUARD_UP]).events, 'foes'),
      ).flat();
      const plainBlows = all.filter(({ isCritical }) => !isCritical);
      return { amount: mean(plainBlows.map(({ amount }) => amount)), match: plainBlows[0]?.match };
    };
    const [litSteel, darkSteel] = [dealt(1, cast('smash')), dealt(4, cast('smash'))];
    expect(darkSteel.amount / litSteel.amount).toBeCloseTo(0.25, 1);
    expect([litSteel.match, darkSteel.match]).toEqual([null, 'strong']);
    const [litMagic, darkMagic] = [dealt(1, cast('spark')), dealt(4, cast('spark'))];
    expect(litMagic.amount / darkMagic.amount).toBeCloseTo(0.5, 1);
    expect([litMagic.match, darkMagic.match]).toEqual(['strong', null]);
  });
});

describe('hidden tempers', () => {
  const wearing = (slot: GearSlot, itemId: string, temper: TemperId) => ({
    ...leader,
    gear: { ...leader.gear, [slot]: { ...newPiece(itemId), level: 3, temper } },
  });

  it('give back a quarter of a blow with thorns, but not of a spell', () => {
    const thorny = [wearing('armour', 'vest', 'thorn')];
    const { events } = fight(content, battleWith(content, ['Rat'], { party: thorny }), [GUARD_UP]);
    const [blow] = hurts(events, 'party');
    const [answer] = hurts(events, 'foes');
    expect(answer).toMatchObject({ amount: Math.max(1, Math.round((blow?.amount ?? 0) / 4)), by: 'thorn' });
    expect(blow?.by).toBeNull();
    const breath = fight(content, battleWith(content, ['Icicle'], { party: thorny }), [GUARD_UP]);
    expect(hurts(breath.events, 'foes')).toEqual([]);
  });

  it('are no use to somebody who has fallen', () => {
    const frail = [{ ...wearing('armour', 'vest', 'thorn'), hp: 1 }, friend];
    const { events } = fight(content, battleWith(content, ['Rat'], { party: frail }), [cast('stand-fast'), GUARD_UP]);
    expect(eventsOf(events, 'fell')).toHaveLength(1);
    expect(hurts(events, 'foes')).toEqual([]);
  });

  it('strike down the same creature only once', () => {
    const sweeper = { ...rat, moves: [{ skillId: 'sweep', weight: 1 }] };
    const world = { ...content, enemies: { ...content.enemies, Rat: sweeper } };
    const thorny = [wearing('armour', 'vest', 'thorn'), { ...friend, gear: wearing('armour', 'vest', 'thorn').gear }];
    const { events } = fight(world, wounded(battleWith(world, ['Rat'], { party: thorny }), 1), [GUARD_UP, GUARD_UP]);
    expect(eventsOf(events, 'fell')).toHaveLength(1);
    expect(events.at(-1)).toEqual({ type: 'battleEnded', result: 'won' });
  });

  it('bring back an eighth of a blow with the tide in the blade', () => {
    const tidal = [{ ...wearing('weapon', 'sword', 'tide'), hp: 40 }, friend];
    const { events } = fight(content, battleWith(content, ['Knight'], { party: tidal }), [cast('smash'), GUARD_UP]);
    const [blow] = hurts(events, 'foes');
    expect(eventsOf(events, 'healed')).toMatchObject([
      { who: { side: 'party', index: 0 }, amount: Math.round((blow?.amount ?? 0) / 8), by: 'tide' },
    ]);
    // A spell does not go through the blade.
    const spell = fight(content, battleWith(content, ['Knight'], { party: tidal }), [cast('spark'), GUARD_UP]);
    expect(eventsOf(spell.events, 'healed')).toEqual([]);
  });
});
