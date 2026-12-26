import { describe, expect, it } from 'vitest';

import type { Battle, Enemy } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { answer, fight, flee } from '../../../src/core/battle/fight';
import { perform } from '../../../src/core/engine';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, battleWith, cast, eventsOf, GUARD_UP, hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, attack, rowan] = [plain.enemies['Rat'], plain.skills['attack'], plain.heroes['rowan']];
if (!rat || !attack || !rowan) throw new Error('the test world is incomplete');

const skills: Record<string, Skill> = {
  ...plain.skills,
  bolt: { ...attack, id: 'bolt', effects: [{ type: 'blast', amount: 40, perWisdom: 0, element: 'storm' }] },
  flame: { ...attack, id: 'flame', effects: [{ type: 'blast', amount: 40, perWisdom: 0, element: 'fire' }] },
};
const engine: Enemy = {
  ...rat,
  id: 'Engine',
  hp: 5000,
  agility: 1,
  isBoss: true,
  plates: { count: 4, blows: 3, blocks: 0.2, hastens: 0.5 },
  moves: [
    { skillId: 'attack', weight: 1 },
    { skillId: 'rear-up', weight: 0, every: 2 },
  ],
};
const asker: Enemy = {
  ...rat,
  id: 'Asker',
  hp: 5000,
  agility: 1,
  isBoss: true,
  riddles: {
    every: 3,
    list: [
      { question: 'What?', answers: ['This', 'That', 'Neither'], right: 1 },
      { question: 'Who?', answers: ['You', 'Me', 'Nobody'], right: 2 },
    ],
    right: { says: 'Yes.', gives: ['stun', 'exposed'] },
    wrong: { says: 'No.', gives: ['roused'] },
  },
};
const content = makeContent({
  skills,
  enemies: { ...plain.enemies, Engine: engine, Asker: asker },
  heroes: {
    ...plain.heroes,
    rowan: { ...rowan, skills: ['breaker', 'bolt', 'flame'].map((skillId) => ({ level: 1, skillId })) },
  },
});

const party = [hero(content, 'rowan', 30, { hp: 180 })];
const seeded = (battle: number) => ({ battle: battle * 7919, loot: 0, encounter: 0 });
const inBattle = ({ battle }: GameState): Battle => {
  if (battle === null) throw new Error('the battle is over');
  return battle;
};
const changed = (state: GameState, changes: Partial<Battle>): GameState => ({
  ...state,
  battle: { ...inBattle(state), ...changes },
});
const foeOf = (state: GameState) => inBattle(state).foes[0] as Battle['foes'][number];
const mean = (amounts: readonly number[]) => amounts.reduce((sum, one) => sum + one, 0) / amounts.length;
const skillsOfFoe = (events: readonly GameEvent[]) =>
  eventsOf(events, 'skillUsed').flatMap(({ who, skillId }) => (who.side === 'foes' ? [skillId] : []));

describe('armour that comes off plate by plate', () => {
  const start = (plates = 4, wear = 3, seed = 1): GameState => {
    const state = battleWith(content, ['Engine'], { party, rng: seeded(seed) });
    return changed(state, { foes: inBattle(state).foes.map((foe) => ({ ...foe, plates, wear })) });
  };
  const after = (order: typeof ATTACK_FIRST, plates = 4, wear = 3) => {
    const { state, events } = fight(content, start(plates, wear), [order]);
    const { plates: left, wear: worn } = foeOf(state);
    return { left, worn, news: eventsOf(events, 'plateLost').map((event) => event.left) };
  };

  it('is complete at the beginning, and nobody else has any', () => {
    expect(foeOf(battleWith(content, ['Engine'], { party }))).toMatchObject({ plates: 4, wear: 3 });
    expect(foeOf(battleWith(content, ['Rat'], { party }))).toMatchObject({ plates: 0, wear: 0 });
  });

  it.each([
    ['a blow wears a plate down', ATTACK_FIRST, 3, { left: 4, worn: 2, news: [] }],
    ['the last blow takes it off', ATTACK_FIRST, 1, { left: 3, worn: 3, news: [3] }],
    ['lightning counts double', cast('bolt'), 3, { left: 4, worn: 1, news: [] }],
    ['lightning takes a worn plate off', cast('bolt'), 2, { left: 3, worn: 3, news: [3] }],
    ['lightning never takes two', cast('bolt'), 1, { left: 3, worn: 3, news: [3] }],
    ['fire counts once', cast('flame'), 3, { left: 4, worn: 2, news: [] }],
    ['a blow that breaks takes it off at once', cast('breaker'), 3, { left: 3, worn: 3, news: [3] }],
  ])('%s', (_what, order, wear, expected) => {
    expect(after(order, 4, wear)).toEqual(expected);
  });

  it('is gone after the last one', () => {
    expect(after(cast('breaker'), 1)).toEqual({ left: 0, worn: 3, news: [0] });
    expect(after(cast('breaker'), 0)).toEqual({ left: 0, worn: 3, news: [] });
  });

  it('keeps a fifth of all harm out for every plate that is left', () => {
    const dealt = (plates: number, order: typeof ATTACK_FIRST) => {
      const blows = Array.from({ length: 200 }, (_none, seed) =>
        eventsOf(fight(content, start(plates, 3, seed), [order]).events, 'hurt').filter(
          ({ who, isCritical }) => who.side === 'foes' && !isCritical,
        ),
      ).flat();
      return { amount: mean(blows.map(({ amount }) => amount)), match: blows[0]?.match };
    };
    for (const order of [ATTACK_FIRST, cast('flame')]) {
      const [full, half, none] = [dealt(4, order), dealt(2, order), dealt(0, order)];
      expect(full.amount / none.amount).toBeCloseTo(0.2, 1);
      expect(half.amount / none.amount).toBeCloseTo(0.6, 1);
      expect([full.match, half.match, none.match]).toEqual(['strong', 'strong', null]);
    }
  });

  it('makes its owner quicker the less of it is left', () => {
    const turns = (plates: number) => skillsOfFoe(fight(content, start(plates), [GUARD_UP]).events).length;
    expect([4, 3, 2, 1, 0].map(turns)).toEqual([1, 1, 2, 2, 3]);
  });

  it('never shortens a warning', () => {
    const second = (prepared: string | null, round: number) => {
      const state = changed(start(2), { round });
      return changed(state, { foes: inBattle(state).foes.map((foe) => ({ ...foe, prepared })) });
    };
    const warned = fight(content, second(null, 2), [GUARD_UP]);
    expect(skillsOfFoe(warned.events)).toEqual(['rear-up', 'attack']);
    expect(foeOf(warned.state).prepared).toBe('big-bite');
    expect(skillsOfFoe(fight(content, second('big-bite', 3), [GUARD_UP]).events)).toEqual(['big-bite', 'attack']);
    // Whoever loses the first turn still has the second one.
    const state = second('big-bite', 3);
    const stunned = changed(state, { foes: inBattle(state).foes.map((foe) => ({ ...foe, conditions: { stun: 1 } })) });
    const { state: next, events } = fight(content, stunned, [GUARD_UP]);
    expect(eventsOf(events, 'turnLost')).toHaveLength(1);
    expect(skillsOfFoe(events)).toEqual(['attack']);
    expect(foeOf(next).prepared).toBe('big-bite');
  });

  it('stays on whoever has fallen', () => {
    const frail = changed(start(4, 1), { foes: inBattle(start(4, 1)).foes.map((foe) => ({ ...foe, hp: 1 })) });
    const { events } = fight(content, frail, [ATTACK_FIRST]);
    expect(eventsOf(events, 'battleWon')).toHaveLength(1);
    expect(eventsOf(events, 'plateLost')).toEqual([]);
  });
});

describe('riddles', () => {
  const inRound = (round: number, seed = 1, foes: readonly string[] = ['Asker']) =>
    changed(battleWith(content, foes, { party, rng: seeded(seed) }), { round });
  /** The battle with a question in the air. */
  const asked = (seed = 1, foes?: readonly string[]) => fight(content, inRound(2, seed, foes), [GUARD_UP]);
  const rightOf = (state: GameState) =>
    asker.riddles?.list[inBattle(state).riddle?.index ?? -1]?.right ?? Number.NaN;

  it('are asked before every third round', () => {
    expect(eventsOf(fight(content, inRound(1), [GUARD_UP]).events, 'riddleAsked')).toEqual([]);
    const { state, events } = asked();
    const { riddle } = inBattle(state);
    expect(events.at(-1)).toEqual({ type: 'riddleAsked', who: { side: 'foes', index: 0 }, enemyId: 'Asker', riddle: riddle?.index });
    expect(eventsOf(fight(content, inRound(5), [GUARD_UP]).events, 'riddleAsked')).toHaveLength(1);
  });

  it('come from whoever knows some', () => {
    const { state } = asked(1, ['Knight', 'Asker']);
    expect(inBattle(state).riddle?.foe).toBe(1);
    const quiet = changed(inRound(2), { foes: inBattle(inRound(2)).foes.map((foe) => ({ ...foe, hp: 1 })) });
    const { events } = fight(content, quiet, [ATTACK_FIRST]);
    expect(eventsOf(events, 'battleWon')).toHaveLength(1);
    expect(eventsOf(events, 'riddleAsked')).toEqual([]);
  });

  it('do not repeat until all of them were asked', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      let { state } = asked(seed);
      const order = [inBattle(state).riddle?.index];
      for (let turn = 0; turn < 3; turn += 1) {
        state = answer(content, state, 0).state;
        state = fight(content, changed(state, { round: 2 }), [GUARD_UP]).state;
        state = { ...state, party };
        order.push(inBattle(state).riddle?.index);
      }
      expect(new Set(order.slice(0, 2)).size).toBe(2);
      expect(new Set(order.slice(2, 4)).size).toBe(2);
    }
  });

  it('have to be answered before anything else', () => {
    const { state } = asked();
    expect(fight(content, state, [GUARD_UP])).toEqual({ state, events: [] });
    const open = changed(state, { formation: { ...inBattle(state).formation, canFlee: true } });
    expect(flee(content, open)).toEqual({ state: open, events: [] });
    expect(fight(content, answer(content, state, 0).state, [GUARD_UP]).events).not.toEqual([]);
  });

  it('leave the asker open to blows when the answer is right', () => {
    const { state } = asked();
    const solved = perform(content, state, { type: 'answer', option: rightOf(state) });
    const who = { side: 'foes', index: 0 };
    expect(solved.events).toEqual([
      { type: 'riddleAnswered', who, enemyId: 'Asker', isRight: true },
      { type: 'afflicted', who, status: 'stun' },
      { type: 'afflicted', who, status: 'exposed' },
    ]);
    expect(inBattle(solved.state).riddle).toBeNull();
    const { events } = fight(content, solved.state, [ATTACK_FIRST]);
    expect(eventsOf(events, 'turnLost')).toHaveLength(1);
    expect(skillsOfFoe(events)).toEqual([]);
  });

  it('make the asker stronger when it is wrong', () => {
    const { state } = asked();
    const failed = answer(content, state, (rightOf(state) + 1) % 3);
    expect(failed.events).toMatchObject([
      { type: 'riddleAnswered', isRight: false },
      { type: 'afflicted', status: 'roused' },
    ]);
    expect(foeOf(failed.state).conditions).toEqual({ roused: 3 });
  });

  it('change nothing about anybody but the asker', () => {
    const { state } = asked(1, ['Knight', 'Asker']);
    const { foes } = inBattle(answer(content, state, rightOf(state)).state);
    expect(foes.map(({ conditions }) => Object.keys(conditions))).toEqual([[], ['stun', 'exposed']]);
  });

  it('only take the answers there are, and only when somebody asked', () => {
    const { state } = asked();
    for (const option of [-1, 3, 0.5]) {
      expect(answer(content, state, option)).toEqual({ state, events: [] });
    }
    const silent = inRound(1);
    expect(answer(content, silent, 0)).toEqual({ state: silent, events: [] });
    const walking = makeState(content);
    expect(answer(content, walking, 0)).toEqual({ state: walking, events: [] });
  });
});

describe('being open to blows, and being roused', () => {
  const dealt = (conditions: Battle['foes'][number]['conditions'], side: 'party' | 'foes') =>
    mean(
      Array.from({ length: 200 }, (_none, seed) => {
        const start = battleWith(content, ['Icicle'], { party, rng: seeded(seed) });
        const ready = changed(start, { foes: inBattle(start).foes.map((foe) => ({ ...foe, conditions })) });
        return eventsOf(fight(content, ready, [cast('flame')]).events, 'hurt')
          .filter(({ who }) => who.side === side)
          .map(({ amount }) => amount);
      }).flat(),
    );

  it('adds half to what gets through, or a third to what is dealt', () => {
    expect(dealt({ exposed: 2 }, 'foes') / dealt({}, 'foes')).toBeCloseTo(1.5, 1);
    expect(dealt({ exposed: 2 }, 'party')).toBeCloseTo(dealt({}, 'party'), 5);
    expect(dealt({ roused: 2 }, 'party') / dealt({}, 'party')).toBeCloseTo(1.3, 1);
    expect(dealt({ roused: 2 }, 'foes')).toBeCloseTo(dealt({}, 'foes'), 5);
  });
});
