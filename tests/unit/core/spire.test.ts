import { describe, expect, it } from 'vitest';

import {
  ORDER_WORDS,
  wordOf,
  type Battle,
  type Enemy,
  type Helper,
  type OrderWord,
} from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { fight, startBattle } from '../../../src/core/battle/fight';
import { lentTraits, NO_TRAITS, traitsOf, type TemperId } from '../../../src/core/forge/tempers';
import { newPiece } from '../../../src/core/party/hero';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, battleWith, cast, drink, eventsOf, GUARD_UP, hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, attack] = [plain.enemies['Rat'], plain.skills['attack']];
const [rowan, wren] = [plain.heroes['rowan'], plain.heroes['wren']];
if (!rat || !attack || !rowan || !wren) throw new Error('the test world is incomplete');

const skills: Record<string, Skill> = {
  ...plain.skills,
  flame: { ...attack, id: 'flame', target: 'all-foes', effects: [{ type: 'blast', amount: 40, perWisdom: 0, element: 'fire' }] },
  blow: { ...attack, id: 'blow', effects: [{ type: 'strike', power: 1, element: null }] },
  borrow: { ...attack, id: 'borrow', effects: [{ type: 'borrow' }] },
  sing: { ...attack, id: 'sing', target: 'all-allies', effects: [{ type: 'heal', amount: 30, perWisdom: 0 }] },
};
const words = Object.fromEntries(
  ORDER_WORDS.map((word) => [word, { nears: `${word} next.`, goes: `No ${word}.` }]),
) as Record<OrderWord, { nears: string; goes: string }>;

const big = { ...rat, hp: 5000, agility: 1, isBoss: true };
const lender: Enemy = { ...big, id: 'Smith', moves: [{ skillId: 'borrow', weight: 1 }] };
const world = makeContent({
  skills,
  enemies: {
    ...plain.enemies,
    Copycat: { ...big, id: 'Copycat', agility: 99, mirrors: 'last' },
    Planner: {
      ...big,
      id: 'Planner',
      mirrors: 'last',
      moves: [
        { skillId: 'attack', weight: 1 },
        { skillId: 'shield-up', weight: 0, every: 2 },
      ],
    },
    Thief: { ...big, id: 'Thief', thief: { every: 3, lasts: 2, words, returns: 'There it is.' } },
    Smith: lender,
    'Quick Smith': { ...lender, id: 'Quick Smith', agility: 99, elements: { fire: 1.5 } },
    Hoarder: { ...big, id: 'Hoarder', thief: { every: 2, lasts: 2, words, returns: 'There it is.' } },
    Hare: { ...big, id: 'Hare', agility: 99 },
    Dragon: { ...big, id: 'Dragon', moves: [{ skillId: 'flame', weight: 1 }] },
    Bard: { ...big, id: 'Bard', moves: [{ skillId: 'sing', weight: 1 }] },
    Brute: { ...big, id: 'Brute', moves: [{ skillId: 'blow', weight: 1 }] },
  } satisfies Record<string, Enemy>,
  heroes: {
    rowan: { ...rowan, skills: ['mend', 'breaker', 'smash'].map((skillId) => ({ level: 1, skillId })) },
    wren: { ...wren, skills: [] },
  },
});

const seeded = (battle: number) => ({ battle: battle * 7919, loot: 0, encounter: 0 });
const smith = (temper: TemperId | null = null, vest: TemperId | null = null) => {
  const bare = hero(world, 'rowan', 20, { hp: 100, mp: 30 });
  const gear = {
    ...bare.gear,
    weapon: { ...newPiece('sword'), temper },
    armour: vest === null ? null : { ...newPiece('vest'), temper: vest },
  };
  return { ...bare, gear };
};
const archer = () => hero(world, 'wren', 20, { hp: 80 });
const against = (foe: string, party: GameState['party'] = [smith()], seed = 1): GameState =>
  battleWith(world, [foe], { party, rng: seeded(seed), bag: { 'minor-potion': 2 } });
const inBattle = ({ battle }: GameState): Battle => {
  if (battle === null) throw new Error('the battle is over');
  return battle;
};
const foeOf = (state: GameState) => inBattle(state).foes[0] as Battle['foes'][number];
const them = { side: 'foes', index: 0 } as const;
const us = (index: number) => ({ side: 'party', index }) as const;
const types = (events: readonly GameEvent[]) => events.map(({ type }) => type);

describe('somebody who copies', () => {
  it.each([
    ['archer, who is quick', [smith(), archer()], [cast('smash'), ATTACK_FIRST], 'attack'],
    ['smith, who is slow', [archer(), smith()], [ATTACK_FIRST, cast('smash')], 'smash'],
  ] as const)('waits for everybody, and then does what the last in the row did: the %s', (_who, party, orders, skillId) => {
    const { events } = fight(world, against('Copycat', party), orders);
    const acts = events.filter(({ type }) => type === 'skillUsed' || type === 'copied');
    expect(acts).toHaveLength(3);
    expect(acts.at(-1)).toEqual({ type: 'copied', who: them, of: us(1), deed: { type: 'skill', skillId } });
    expect(eventsOf(events, 'hurt').at(-1)?.who.side).toBe('party');
  });

  it('looks at somebody else once the last in the row has fallen', () => {
    const { events } = fight(world, against('Copycat', [smith(), { ...archer(), hp: 0 }]), [cast('smash'), GUARD_UP]);
    expect(eventsOf(events, 'copied').map(({ of }) => of)).toEqual([us(0)]);
  });

  it('gives back the health that somebody gave', () => {
    const wounded = against('Copycat');
    const battle = inBattle(wounded);
    const state = { ...wounded, battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, hp: 100 })) } };
    const { state: after, events } = fight(world, state, [cast('mend', 0)]);
    expect(eventsOf(events, 'copied').map(({ deed }) => deed)).toEqual([{ type: 'skill', skillId: 'mend' }]);
    expect(foeOf(after).hp).toBeGreaterThan(100);
    // It costs him nothing, because creatures have no magic.
    expect(eventsOf(events, 'magicSpent').map(({ who }) => who)).toEqual([us(0)]);
  });

  it('drinks what somebody drank, out of a bottle of his own', () => {
    const { state, events } = fight(world, against('Copycat'), [drink('minor-potion')]);
    expect(eventsOf(events, 'copied').map(({ deed }) => deed)).toEqual([{ type: 'item', itemId: 'minor-potion' }]);
    expect(state.bag).toEqual({ 'minor-potion': 1 });
  });

  it('feels better for it', () => {
    const start = against('Copycat');
    const wounded = { ...start, battle: { ...inBattle(start), foes: [{ ...foeOf(start), hp: 100 }] } };
    const { events } = fight(world, wounded, [drink('minor-potion', 0)]);
    expect(eventsOf(events, 'healed').map(({ who }) => who)).toContainEqual(them);
  });

  it('wastes his turn when everybody defends', () => {
    const { events } = fight(world, against('Copycat', [smith(), archer()]), [GUARD_UP, GUARD_UP]);
    expect(eventsOf(events, 'copied')).toEqual([{ type: 'copied', who: them, of: us(1), deed: { type: 'guard' } }]);
    expect(eventsOf(events, 'hurt')).toEqual([]);
  });

  it('does something of his own when nobody did anything', () => {
    const start = against('Copycat');
    const asleep = { ...start, battle: { ...inBattle(start), conditions: [{ stun: 1 }] } };
    const { events } = fight(world, asleep, [GUARD_UP]);
    expect(eventsOf(events, 'copied')).toEqual([]);
    expect(eventsOf(events, 'skillUsed')).toEqual([{ type: 'skillUsed', who: them, skillId: 'attack' }]);
  });

  it('does not copy what failed', () => {
    const start = against('Copycat');
    const mute = { ...start, battle: { ...inBattle(start), conditions: [{ silence: 3 }] } };
    expect(eventsOf(fight(world, mute, [cast('mend')]).events, 'copied')).toEqual([]);
  });

  it('has no words for spells either while he is silenced', () => {
    const start = against('Copycat');
    const mute = { ...start, battle: { ...inBattle(start), foes: [{ ...foeOf(start), conditions: { silence: 3 } }] } };
    const { events } = fight(world, mute, [cast('smash')]);
    expect(eventsOf(events, 'copied')).toEqual([]);
    // Then he thinks of something himself.
    expect(eventsOf(events, 'skillUsed').map(({ who }) => who)).toEqual([us(0), them]);
    expect(eventsOf(fight(world, mute, [ATTACK_FIRST]).events, 'copied')).toHaveLength(1);
    expect(eventsOf(fight(world, mute, [drink('minor-potion')]).events, 'copied')).toHaveLength(1);
  });

  it('keeps to his plans, and copies in between', () => {
    const first = fight(world, against('Planner'), [ATTACK_FIRST]);
    expect(eventsOf(first.events, 'copied')).toHaveLength(1);
    const second = fight(world, first.state, [ATTACK_FIRST]);
    expect(eventsOf(second.events, 'copied')).toEqual([]);
    expect(foeOf(second.state)).toMatchObject({ cover: 3, prepared: 'big-bite' });
    const third = fight(world, second.state, [ATTACK_FIRST]);
    expect(eventsOf(third.events, 'skillUsed').at(-1)?.skillId).toBe('big-bite');
  });
});

describe('somebody who takes words away', () => {
  it('knows the word for every order', () => {
    expect([ATTACK_FIRST, cast('mend'), drink('minor-potion'), GUARD_UP].map(wordOf)).toEqual(ORDER_WORDS);
  });

  /** What is said of words after each of the first rounds, and which one is gone then. */
  const watch = (rounds: number, seed = 1) => {
    let state = against('Thief', [smith()], seed);
    return Array.from({ length: rounds }, () => {
      const { gone } = inBattle(state).words;
      const next = fight(world, state, [gone === 'attack' ? GUARD_UP : ATTACK_FIRST]);
      ({ state } = next);
      const said = next.events.filter(({ type }) => type.startsWith('word'));
      return { said, words: inBattle(state).words };
    });
  };

  it('says so a round before, keeps it for two rounds, and gives it back', () => {
    const rounds = watch(5);
    expect(rounds.map(({ said }) => types(said))).toEqual([
      [],
      ['wordNears'],
      ['wordTaken'],
      [],
      ['wordReturned', 'wordNears'],
    ]);
    const [near] = rounds[1]?.said as [Extract<GameEvent, { type: 'wordNears' }>];
    expect(near).toEqual({ type: 'wordNears', enemyId: 'Thief', word: near.word });
    expect(rounds.map(({ words: { nears, gone, left } }) => [nears, gone, left])).toEqual([
      [null, null, 0],
      [near.word, null, 0],
      [null, near.word, 2],
      [null, near.word, 1],
      [expect.any(String), null, 0],
    ]);
  });

  it('has room for one word at a time', () => {
    // It would be time for the next word while the first is still gone.
    let state = against('Hoarder', [smith()]);
    const said = Array.from({ length: 4 }, () => {
      const next = fight(world, state, [GUARD_UP]);
      state = { ...next.state, party: [smith()] };
      return types(next.events.filter(({ type }) => type.startsWith('word')));
    });
    expect(said).toEqual([['wordNears'], ['wordTaken'], [], ['wordReturned']]);
  });

  it('takes nothing more from those who have lost', () => {
    const { events } = fight(world, against('Hoarder', [{ ...smith(), hp: 1 }]), [ATTACK_FIRST]);
    expect(events).toContainEqual({ type: 'battleEnded', result: 'lost' });
    expect(eventsOf(events, 'wordNears')).toEqual([]);
  });

  it('never takes the same word twice in a row, and leaves none out', () => {
    const taken = Array.from({ length: 30 }, (_none, seed) =>
      watch(5, seed + 1).flatMap(({ said }) => eventsOf(said, 'wordNears').map(({ word }) => word)),
    );
    expect(taken.every(([first, second]) => first !== second)).toBe(true);
    expect(new Set(taken.flat())).toEqual(new Set(ORDER_WORDS));
  });

  const without = (gone: OrderWord, foes = ['Thief']): GameState => {
    const state = battleWith(world, foes, { party: [smith()], rng: seeded(1), bag: { 'minor-potion': 2 } });
    return { ...state, battle: { ...inBattle(state), words: { nears: null, gone, left: 2, last: gone } } };
  };

  it('leaves nobody the chance to say it', () => {
    const orders = [ATTACK_FIRST, cast('mend'), drink('minor-potion'), GUARD_UP];
    for (const [index, word] of ORDER_WORDS.entries()) {
      const works = orders.map((order) => fight(world, without(word), [order]).events.length > 0);
      expect(works, word).toEqual(orders.map((_order, at) => at !== index));
    }
  });

  it('does not hold up a round because of somebody who is asleep', () => {
    const state = without('guard');
    const asleep = { ...state, battle: { ...inBattle(state), conditions: [{ sleep: 3 }] } };
    const { events } = fight(world, asleep, [GUARD_UP]);
    expect(eventsOf(events, 'turnLost')).toHaveLength(1);
    expect(eventsOf(events, 'guarded')).toEqual([]);
  });

  it('leaves somebody who wakes up in between without the word', () => {
    const state = without('guard', ['Thief', 'Hare']);
    const asleep = { ...state, battle: { ...inBattle(state), conditions: [{ sleep: 3 }] } };
    const { events } = fight(world, asleep, [GUARD_UP]);
    expect(eventsOf(events, 'cured').map(({ status }) => status)).toEqual(['sleep']);
    expect(eventsOf(events, 'orderFailed')).toEqual([{ type: 'orderFailed', who: us(0), why: 'word' }]);
    expect(eventsOf(events, 'guarded')).toEqual([]);
  });

  it('has every word back when the thief is gone', () => {
    const state = without('attack', ['Thief', 'Hare']);
    const { foes } = inBattle(state);
    const alone = { ...state, battle: { ...inBattle(state), foes: foes.map((foe, index) => (index === 0 ? { ...foe, hp: 0 } : foe)) } };
    expect(inBattle(fight(world, alone, [GUARD_UP]).state).words).toEqual({ nears: null, gone: null, left: 0, last: null });
  });
});

describe('a helper', () => {
  const helped = (helper: Helper, foe = 'Rat', party: GameState['party'] = [smith()]): GameState =>
    startBattle(world, makeState(world, { party, rng: seeded(1) }), {
      foes: [foe],
      background: 'cellar',
      canFlee: false,
      helper,
    }).state;
  const dragon: Helper = { enemyId: 'Dragon', side: 'foes', every: 2, nears: 'It breathes in.' };

  it('warns, and then does something in every round that a number divides', () => {
    let state = helped(dragon, 'Knight');
    const rounds = Array.from({ length: 4 }, () => {
      const next = fight(world, state, [GUARD_UP]);
      ({ state } = next);
      return next.events.filter(({ type }) => type === 'helped' || type === 'helpNears');
    });
    expect(rounds).toEqual([
      [{ type: 'helpNears', side: 'foes', says: 'It breathes in.' }],
      [{ type: 'helped', enemyId: 'Dragon', side: 'foes', skillId: 'flame' }],
      [{ type: 'helpNears', side: 'foes', says: 'It breathes in.' }],
      [{ type: 'helped', enemyId: 'Dragon', side: 'foes', skillId: 'flame' }],
    ]);
  });

  it('warns in the round right before, however long it waits', () => {
    let state = helped({ ...dragon, every: 3 }, 'Knight');
    const rounds = Array.from({ length: 6 }, () => {
      const next = fight(world, state, [GUARD_UP]);
      ({ state } = next);
      return types(next.events.filter(({ type }) => type === 'helped' || type === 'helpNears'));
    });
    expect(rounds).toEqual([[], ['helpNears'], ['helped'], [], ['helpNears'], ['helped']]);
  });

  it('strikes the side it is not on, and nothing gets back at it', () => {
    const second = (side: Helper['side'], helper = 'Dragon', temper: TemperId | null = null) => {
      const start = helped({ ...dragon, side, every: 1, enemyId: helper }, 'Icicle', [smith(null, temper)]);
      const { events } = fight(world, start, [GUARD_UP]);
      return events.slice(types(events).indexOf('helped') + 1);
    };
    expect(eventsOf(second('foes'), 'hurt').map(({ who }) => who)).toEqual([us(0)]);
    expect(eventsOf(second('party'), 'hurt').map(({ who }) => who)).toEqual([them]);
    // Thorns have nobody to answer.
    expect(eventsOf(second('foes', 'Brute', 'thorn'), 'hurt').map(({ who }) => who)).toEqual([us(0)]);
  });

  it('can help in other ways', () => {
    const start = helped({ ...dragon, side: 'party', every: 1, enemyId: 'Bard' }, 'Icicle');
    expect(eventsOf(fight(world, start, [GUARD_UP]).events, 'healed').map(({ who, amount }) => [who, amount])).toEqual([
      [us(0), 30],
    ]);
  });

  it('has nothing left to do when it is over', () => {
    const start = helped({ ...dragon, side: 'party', every: 1 });
    const { events } = fight(world, start, [cast('smash')]);
    expect(events.at(-1)).toEqual({ type: 'battleEnded', result: 'won' });
    expect(eventsOf(events, 'helped')).toEqual([]);
    const alone = helped({ ...dragon, side: 'party', every: 1 }, 'Rat', [hero(world, 'wren')]);
    const won = fight(world, alone, [ATTACK_FIRST]);
    expect(eventsOf(won.events, 'helpNears')).toEqual([]);
  });
});

describe('tempers that are borrowed', () => {
  const rob = (party: GameState['party'], rng = seeded(3)) =>
    fight(world, { ...against('Smith', party), rng }, party.map(() => GUARD_UP));

  it('are gone from the gear of a hero, and work for somebody else', () => {
    const { state, events } = rob([smith('ember')]);
    expect(eventsOf(events, 'borrowed')).toEqual([
      { type: 'borrowed', who: them, from: us(0), slot: 'weapon', temper: 'ember' },
    ]);
    expect(foeOf(state).loan).toEqual({ hero: 0, slot: 'weapon', temper: 'ember' });
    // The gear itself is as it was, for when the battle is over.
    expect(state.party[0]?.gear.weapon?.temper).toBe('ember');

    const cold = makeContent({ ...world, enemies: { ...world.enemies, Smith: { ...lender, elements: { fire: 1.5 } } } });
    const match = (at: GameState) => {
      const [first] = eventsOf(fight(cold, at, [ATTACK_FIRST]).events, 'hurt').filter(({ who }) => who.side === 'foes');
      return first?.match;
    };
    expect(match(state)).toBeNull();
    expect(match(against('Smith', [smith('ember')]))).toBe('weak');
  });

  /** How well the blows of the heroes went down, one after the other. */
  const matches = (events: readonly GameEvent[]) =>
    eventsOf(events, 'hurt')
      .filter(({ who }) => who.side === 'foes')
      .map(({ match }) => match);

  it('are gone at once, not only in the next round', () => {
    const { events } = fight(world, against('Quick Smith', [smith('ember')]), [ATTACK_FIRST]);
    expect(types(events).indexOf('borrowed')).toBeLessThan(types(events).indexOf('hurt'));
    expect(matches(events)).toEqual([null]);
  });

  it('are back at once as well', () => {
    // Whoever breaks the shield is much quicker than whoever gets the temper back.
    const owner = { ...smith('ember'), xp: 0 };
    const start = against('Quick Smith', [smith(), owner]);
    const robbed = {
      ...start,
      battle: {
        ...inBattle(start),
        foes: [{ ...foeOf(start), loan: { hero: 1, slot: 'weapon', temper: 'ember' } as const, conditions: { stun: 1 } }],
      },
    };
    const { events } = fight(world, robbed, [cast('breaker'), ATTACK_FIRST]);
    const back = types(events).indexOf('gaveBack');
    expect(matches(events.slice(back)).at(-1)).toBe('weak');
  });

  it('go on working for the borrower until they are given back', () => {
    const { state } = rob([smith(null, 'thorn')]);
    const { events } = fight(world, state, [ATTACK_FIRST]);
    const [blow, answer] = eventsOf(events, 'hurt');
    expect(blow?.who).toEqual(them);
    expect(answer?.who).toEqual(us(0));
  });

  it('come back with a blow that breaks shields, and with no other', () => {
    const { state } = rob([smith('ember')]);
    const quiet = { ...state, battle: { ...inBattle(state), foes: [{ ...foeOf(state), conditions: { stun: 1 } }] } };
    expect(foeOf(fight(world, quiet, [ATTACK_FIRST]).state).loan).not.toBeNull();
    const { state: after, events } = fight(world, quiet, [cast('breaker')]);
    expect(eventsOf(events, 'gaveBack')).toEqual([
      { type: 'gaveBack', who: them, to: us(0), slot: 'weapon', temper: 'ember' },
    ]);
    expect(foeOf(after).loan).toBeNull();
  });

  it('are taken one at a time, and the one before goes back', () => {
    const first = rob([smith('ember', 'thorn')]);
    const second = fight(world, first.state, [GUARD_UP]);
    const [one, two] = [first, second].map(({ events }) => eventsOf(events, 'borrowed')[0]);
    expect(new Set([one?.temper, two?.temper])).toEqual(new Set(['ember', 'thorn']));
    expect(eventsOf(second.events, 'gaveBack')).toEqual([
      { type: 'gaveBack', who: them, to: us(0), slot: one?.slot, temper: one?.temper },
    ]);
    expect(foeOf(second.state).loan).toEqual({ hero: 0, slot: two?.slot, temper: two?.temper });
  });

  it('are not found on plain gear, or on nothing at all', () => {
    const { state, events } = rob([smith()]);
    expect(eventsOf(events, 'unaffected')).toEqual([{ type: 'unaffected', who: us(0) }]);
    expect(foeOf(state).loan).toBeNull();
    const again = fight(world, rob([smith('ember')]).state, [GUARD_UP]);
    expect(eventsOf(again.events, 'borrowed')).toEqual([]);
  });

  it('do for a borrower what they do in the gear, and nothing else', () => {
    expect(lentTraits('weapon', 'ember')).toEqual({ ...NO_TRAITS, element: 'fire' });
    expect(lentTraits('weapon', 'keen')).toEqual({ ...NO_TRAITS, critical: 1 / 8 });
    expect(lentTraits('armour', 'thorn')).toEqual({ ...NO_TRAITS, thorns: 0.25 });
    expect(lentTraits('shield', 'steadfast')).toEqual({ ...NO_TRAITS, guard: 0.3 });
  });
});

describe('a blade that has the last word', () => {
  const blow = (temper: TemperId | null, hp: number) => {
    const start = against('Knight', [smith(temper)]);
    const state = { ...start, battle: { ...inBattle(start), foes: [{ ...foeOf(start), hp }] } };
    return eventsOf(fight(world, state, [ATTACK_FIRST]).events, 'hurt').find(({ who }) => who.side === 'foes')?.amount as number;
  };

  it('does half as much again to somebody who is nearly beaten', () => {
    expect(traitsOf(world.items, smith('last').gear).finishes).toBe(true);
    expect(blow('last', 400)).toBe(blow(null, 400));
    expect(blow('last', 160) / blow(null, 160)).toBeCloseTo(1.5, 1);
    // A third of 500 is where it begins.
    expect(blow('last', 167)).toBe(blow(null, 167));
  });
});
