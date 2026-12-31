import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { Enemy, Formation, Order } from '../../../src/core/battle/battle';
import { DIFFICULTIES, HARM, type Difficulty } from '../../../src/core/battle/difficulty';
import { startBattle } from '../../../src/core/battle/fight';
import { perform } from '../../../src/core/engine';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, cast, eventsOf, GUARD_UP, hero, withLuck } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const rat = plain.enemies['Rat'];
if (rat === undefined) throw new Error('no rat');

// Everybody lasts for ever, and harm is large enough for a tenth of it to show.
const giant = { ...rat, hp: 90_000, attack: 2000, defence: 0, agility: 1, isBoss: true };
const world = makeContent({
  skills: {
    ...plain.skills,
    'frost-breath': {
      ...(plain.skills['frost-breath'] as (typeof plain.skills)[string]),
      effects: [{ type: 'blast', amount: 1000, perWisdom: 0, element: 'frost' }],
    },
  },
  enemies: {
    ...plain.enemies,
    Giant: { ...giant, id: 'Giant' },
    Wizard: { ...giant, id: 'Wizard', moves: [{ skillId: 'frost-breath', weight: 1 }] },
    Snake: { ...giant, id: 'Snake', attack: 1, moves: [{ skillId: 'venom', weight: 1 }] },
    Copycat: { ...giant, id: 'Copycat', mirrors: 'last' },
    Hare: { ...giant, id: 'Hare', agility: 500 },
    Gnat: { ...giant, id: 'Gnat', attack: 1 },
  } satisfies Record<string, Enemy>,
});

const luck = (battle: number): GameState['rng'] => ({ battle, loot: 0, encounter: 0 });
const party = [{ ...hero(world, 'rowan', 30), hp: 90_000 }];
const against = (foe: string, seed = 1, changes: Partial<Formation> = {}): GameState =>
  startBattle(world, makeState(world, { party, rng: luck(seed) }), {
    foes: [foe],
    background: 'cellar',
    canFlee: true,
    ...changes,
  }).state;

/** What one side loses to blows and spells in a round with the same luck, on some level or without any. */
const harmTo = (
  side: 'party' | 'foes',
  state: GameState,
  difficulty?: Difficulty,
  order: Order = ATTACK_FIRST,
): number[] => {
  const { events } = perform(world, state, { type: 'fight', orders: [order], ...(difficulty && { difficulty }) });
  return eventsOf(events, 'hurt')
    .filter(({ who, by }) => who.side === side && by === null)
    .map(({ amount }) => amount);
};

/** What is left of a kind of harm on a level, compared with the usual. */
const shareOf = (state: GameState, difficulty: Difficulty, order?: Order): number => {
  const [usual, seen] = [harmTo('party', state, undefined, order), harmTo('party', state, difficulty, order)];
  expect(usual).toHaveLength(1);
  return (seen[0] as number) / (usual[0] as number);
};

describe('how hard the enemies hit', () => {
  it('is less on Easy, more on Hard, and as ever on Normal', () => {
    expect(DIFFICULTIES).toEqual(['easy', 'normal', 'hard']);
    expect(HARM.easy).toBeLessThan(1);
    expect(HARM.normal).toBe(1);
    expect(HARM.hard).toBeGreaterThan(1);
  });

  it.each([
    ['blows', 'Giant', undefined],
    ['spells', 'Wizard', undefined],
    ['what they copy from a hero', 'Copycat', cast('smash')],
  ] as const)('goes for %s', (_what, foe, order) => {
    for (const difficulty of DIFFICULTIES) {
      expect(shareOf(against(foe), difficulty, order)).toBeCloseTo(HARM[difficulty], 2);
    }
  });

  it('goes for whoever helps them, and not for whoever helps the heroes', () => {
    const helper = { enemyId: 'Wizard', every: 1, nears: 'Soon.' } as const;
    // The rat falls asleep over it: all harm to the heroes comes from the helper.
    const theirs = against('Rat', 1, { helper: { ...helper, side: 'foes' } });
    const spell = (difficulty: Difficulty): number => harmTo('party', theirs, difficulty, GUARD_UP).at(-1) as number;
    expect(spell('hard') / spell('normal')).toBeCloseTo(HARM.hard, 2);
    const ours = against('Giant', 1, { helper: { ...helper, side: 'party' } });
    expect(harmTo('foes', ours, 'hard', GUARD_UP)).toEqual(harmTo('foes', ours, 'normal', GUARD_UP));
    expect(harmTo('foes', ours, 'hard', GUARD_UP)).toHaveLength(1);
  });

  it('goes for the round that a failed escape costs', () => {
    const blowAfter = (difficulty?: Difficulty): number => {
      const isCaught = (events: readonly GameEvent[]): boolean => events[0]?.type === 'fleeFailed';
      const events = withLuck(
        (rng) => perform(world, { ...against('Hare'), rng }, { type: 'flee', ...(difficulty && { difficulty }) }).events,
        isCaught,
      );
      return (eventsOf(events, 'hurt')[0] as { amount: number }).amount;
    };
    expect(blowAfter('normal')).toBe(blowAfter());
    expect(blowAfter('easy') / blowAfter()).toBeCloseTo(HARM.easy, 2);
    expect(blowAfter('hard') / blowAfter()).toBeCloseTo(HARM.hard, 2);
  });

  it('changes neither the blows of the heroes, nor poison', () => {
    const poisonOn = (difficulty: Difficulty): number[] => {
      const { events } = perform(world, against('Snake'), { type: 'fight', orders: [ATTACK_FIRST], difficulty });
      return eventsOf(events, 'hurt').flatMap(({ by, amount }) => (by === 'poison' ? [amount] : []));
    };
    expect(poisonOn('normal')).toHaveLength(1);
    for (const difficulty of DIFFICULTIES) {
      expect(harmTo('foes', against('Giant'), difficulty)).toEqual(harmTo('foes', against('Giant')));
      expect(poisonOn(difficulty)).toEqual(poisonOn('normal'));
    }
  });

  it('never goes below a single point', () => {
    expect(harmTo('party', against('Gnat'), 'easy')).toEqual([1]);
  });

  it('never makes a blow stronger on an easier level, whatever the luck', async () => {
    const foe = fc.constantFrom('Rat', 'Moth', 'Boss', 'Giant', 'Wizard', 'Copycat', 'Gnat');
    await fc.assert(
      fc.property(fc.nat(), foe, (seed, id) => {
        const [easy, normal, hard] = DIFFICULTIES.map((difficulty) => harmTo('party', against(id, seed), difficulty));
        expect(easy).toHaveLength((normal as number[]).length);
        expect(hard).toHaveLength((normal as number[]).length);
        (normal as number[]).forEach((amount, index) => {
          expect((easy as number[])[index]).toBeLessThanOrEqual(amount);
          expect((hard as number[])[index]).toBeGreaterThanOrEqual(amount);
        });
      }),
    );
  });
});
