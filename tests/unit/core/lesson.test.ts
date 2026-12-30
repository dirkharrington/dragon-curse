import { describe, expect, it } from 'vitest';

import { movesOf, type Enemy, type Lesson, type Order } from '../../../src/core/battle/battle';
import { lessonFor } from '../../../src/core/battle/fight';
import { perform } from '../../../src/core/engine';
import { powerOf } from '../../../src/core/party/hero';
import { createRng } from '../../../src/core/rng/rng';
import { startScript } from '../../../src/core/script/run';
import { everybody, type GameState } from '../../../src/core/state/state';
import { parseScripts } from '../../../tools/content/scripts';
import { ATTACK_FIRST, cast, drink, eventsOf, GUARD_UP, hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const rat = plain.enemies['Rat'] as Enemy;

const round = (due: Lesson['rounds'][number]['due'], skillId: string) => ({
  due,
  skillId,
  says: `Now ${due}.`,
  how: `Choose ${due}.`,
});
const LESSON: Lesson = {
  begins: 'It swings.',
  level: 1,
  bag: { 'minor-potion': 1 },
  rounds: [round('attack', 'rear-up'), round('guard', 'big-bite'), round('items', 'attack'), round('attack', 'attack')],
};
const dummy = { ...rat, id: 'Dummy', name: 'Dummy', hp: 3, attack: 90, agility: 1, isListed: false, moves: [] };
const content = makeContent({
  enemies: {
    ...plain.enemies,
    Dummy: { ...dummy, lesson: LESSON },
    Runner: {
      ...dummy,
      id: 'Runner',
      lesson: { begins: 'It waits.', level: 2, bag: {}, rounds: [round('skills', 'attack'), round('flee', 'attack')] },
    },
  },
  scripts: parseScripts(
    'test.yaml',
    `
school:
  - battle: [Dummy]
    background: cellar
  - That was it.
door:
  - battle: [Runner]
    background: cellar
  - You are outside.
grow:
  - learn: 8
  - Well done.
grow-a-lot:
  - learn: 60
`,
  ),
});

const potion = drink('minor-potion');
const start = (scriptId: string, changes: Partial<GameState> = {}) =>
  startScript(content, makeState(content, changes), scriptId).state;
const fight = (state: GameState, ...orders: Order[]) => perform(content, state, { type: 'fight', orders });

/** Goes through the whole lesson, and returns everything that happened. */
const attend = (state: GameState, orders: readonly Order[]) =>
  orders.reduce(
    (last, order) => {
      const next = fight(last.state, order);
      return { state: next.state, events: [...last.events, ...next.events] };
    },
    { state, events: [] as ReturnType<typeof fight>['events'] },
  );

describe('a lesson', () => {
  it('is taken by whoever leads the party, on the level it is meant for', () => {
    const party = [hero(content, 'rowan', 30, { hp: 3 }), hero(content, 'wren', 30)];
    const bag = { tonic: 4 };
    const state = start('school', { party, bag });
    expect(state.party).toEqual([hero(content, 'rowan', 1)]);
    expect(state.bag).toEqual({ 'minor-potion': 1 });
    expect(state.battle?.conditions).toHaveLength(1);
    expect(everybody(state)).toBe(party);
    expect(everybody(makeState(content))).toEqual([hero(content, 'rowan', 1)]);
    // On a higher level there is more health to begin with.
    const [runner] = start('door').party;
    expect(runner?.hp).toBe(powerOf(content, hero(content, 'rowan', 2)).maxHp);
  });

  it('says how long it is, so that nobody plays the music of a battle', () => {
    const { events } = startScript(content, makeState(content), 'school');
    expect(events.at(-1)).toMatchObject({ type: 'battleStarted', formation: { rounds: 4, canFlee: false } });
  });

  it('takes one order in every round, and no other', () => {
    const state = start('school');
    for (const order of [GUARD_UP, potion, cast('smash')]) {
      expect(fight(state, order)).toEqual({ state, events: [] });
    }
    expect(perform(content, state, { type: 'flee' })).toEqual({ state, events: [] });
    const second = fight(state, ATTACK_FIRST).state;
    expect(second.battle?.round).toBe(2);
    expect(fight(second, ATTACK_FIRST).events).toEqual([]);
    expect(fight(second, GUARD_UP).events).not.toEqual([]);
  });

  it('lets the enemy do what the round is about', () => {
    const { events } = attend(start('school'), [ATTACK_FIRST, GUARD_UP]);
    const moves = eventsOf(events, 'skillUsed').filter(({ who }) => who.side === 'foes');
    expect(moves.map(({ skillId }) => skillId)).toEqual(['rear-up', 'big-bite']);
    expect(lessonFor(content, start('school').battle)).toBe(LESSON);
    expect(lessonFor(content, start('door').battle)?.level).toBe(2);
    expect(lessonFor(content, null)).toBeUndefined();
    expect(movesOf(content.enemies['Dummy'] as Enemy).map(({ skillId }) => skillId)).toEqual(
      LESSON.rounds.map(({ skillId }) => skillId),
    );
  });

  it('cannot be lost, and the enemy only falls at the end', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const state = start('school', { rng: createRng(seed) });
      const early = attend(state, [ATTACK_FIRST, GUARD_UP, potion]);
      expect(eventsOf(early.events, 'fell')).toEqual([]);
      expect(early.state.party[0]?.hp).toBeGreaterThan(0);
      const { events } = fight(early.state, ATTACK_FIRST);
      expect(eventsOf(events, 'fell')).toMatchObject([{ who: { side: 'foes' } }]);
    }
  });

  it('leaves everything as it was', () => {
    const party = [hero(content, 'rowan', 5, { hp: 7, mp: 1 }), hero(content, 'wren', 5)];
    const before = start('school', { party, bag: { tonic: 2 }, gold: 9 });
    const { state, events } = attend(before, [ATTACK_FIRST, GUARD_UP, potion, ATTACK_FIRST]);
    expect(events.at(-1)).toEqual({ type: 'battleEnded', result: 'scene' });
    expect(eventsOf(events, 'battleWon')).toEqual([]);
    expect(state).toMatchObject({ battle: null, party, bag: { tonic: 2 }, gold: 9, beaten: {} });
    expect(perform(content, state, { type: 'continue' }).events[0]).toMatchObject({ text: 'That was it.' });
  });

  it('can end with a way out that always works', () => {
    const party = [hero(content, 'rowan', 5, { hp: 7 })];
    const state = fight(start('door', { party }), cast('smash')).state;
    expect(fight(state, ATTACK_FIRST).events).toEqual([]);
    const away = perform(content, state, { type: 'flee' });
    expect(away.events).toEqual([{ type: 'battleEnded', result: 'fled' }]);
    expect(away.state).toMatchObject({ battle: null, party });
    expect(perform(content, away.state, { type: 'continue' }).events[0]).toMatchObject({ text: 'You are outside.' });
  });
});

describe('experience that a script gives', () => {
  it('is for everybody, and may bring levels', () => {
    const party = [hero(content, 'rowan'), hero(content, 'wren', 1, { hp: 1 })];
    const { state, events } = startScript(content, makeState(content, { party }), 'grow');
    expect(state.party.map(({ xp }) => xp)).toEqual([8, 8]);
    expect(state.party[1]?.hp).toBe(5);
    expect(events.slice(1)).toMatchObject([
      { type: 'xpGained', xp: 8 },
      { type: 'levelGained', index: 0, gain: { level: 2, skillIds: ['sparks'] } },
      { type: 'levelGained', index: 1, gain: { level: 2, skillIds: [] } },
    ]);
    expect(perform(content, state, { type: 'continue' }).events[0]).toMatchObject({ text: 'Well done.' });
  });

  it('may be worth more than one level', () => {
    const { events } = startScript(content, makeState(content), 'grow-a-lot');
    expect(eventsOf(events, 'levelGained').map(({ gain }) => gain.level)).toEqual([2, 3]);
  });
});
