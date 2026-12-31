import { describe, expect, it } from 'vitest';

import type { Battle, Enemy, Formation, Phase } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { answer, fight, flee, startBattle } from '../../../src/core/battle/fight';
import { newPiece, powerOf } from '../../../src/core/party/hero';
import { continueScript, startScript } from '../../../src/core/script/run';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { parseScripts } from '../../../tools/content/scripts';
import { ATTACK_FIRST, cast, drink, eventsOf, GUARD_UP, hero, withLuck } from '../../helpers/battle';
import { makeContent, makeState, SCRIPTS } from '../../helpers/world';

const plain = makeContent();
const [rat, attack, rowan, wren] = [
  plain.enemies['Rat'],
  plain.skills['attack'],
  plain.heroes['rowan'],
  plain.heroes['wren'],
];
if (!rat || !attack || !rowan || !wren) throw new Error('the test world is incomplete');

const skill = (id: string, changes: Partial<Skill>): Skill => ({ ...attack, id, ...changes });
const blast = (id: string, element: 'fire' | 'frost' | null, amount = 40): Skill =>
  skill(id, { effects: [{ type: 'blast', amount, perWisdom: 0, element }] });
const skills: Record<string, Skill> = {
  ...plain.skills,
  flame: blast('flame', 'fire'),
  chill: blast('chill', 'frost'),
  arrow: skill('arrow', { effects: [{ type: 'strike', power: 1, element: null, reaches: true }] }),
  poke: blast('poke', null, 1),
  storm: blast('storm', null, 400),
  rest: skill('rest', { target: 'self', effects: [] }),
  eat: skill('eat', { target: 'self', effects: [{ type: 'eat', times: 5 }] }),
  mend: skill('mend', { target: 'one-ally', effects: [{ type: 'heal', amount: 20, perWisdom: 0 }] }),
  rivet: skill('rivet', { target: 'self', effects: [{ type: 'mend' }] }),
  snatch: skill('snatch', { target: 'one-foe', effects: [{ type: 'afflict', status: 'carried', chance: 1 }] }),
  forget: skill('forget', { target: 'one-foe', effects: [{ type: 'afflict', status: 'unnamed', chance: 1 }] }),
  sprout: skill('sprout', {
    target: 'all-allies',
    effects: [
      { type: 'revive', share: 0.5 },
      { type: 'heal', amount: 5, perWisdom: 0 },
    ],
  }),
};
const does = (...ids: readonly string[]) => ids.map((skillId) => ({ skillId, weight: 1 }));
const big: Enemy = { ...rat, hp: 5000, agility: 1, xp: 100, gold: 0, moves: does('poke') };
const phase: Phase = {
  background: 'cellar', steel: 1, magic: 1, nears: 'Soon.', begins: 'Now.', moves: does('poke'),
};
const phases = (rounds: number, ...list: Partial<Phase>[]) => ({
  rounds,
  list: list.map((one) => ({ ...phase, ...one })),
});
const learns = (ids: readonly string[]) => ids.map((skillId) => ({ level: 1, skillId }));

const world = makeContent({
  skills,
  enemies: {
    ...plain.enemies,
    Glutton: { ...big, id: 'Glutton', moves: does('eat') },
    Knight: { ...big, id: 'Knight', hp: 60, rises: { share: 0.5, says: 'He gets up.' } },
    Mother: { ...big, id: 'Mother', hp: 500, moves: does('sprout') },
    Sapling: { ...big, id: 'Sapling', hp: 20 },
    Lamp: { ...big, id: 'Lamp', phases: phases(2, {}, { until: 'fire' }) },
    Candle: { ...big, id: 'Candle', phases: phases(9, { feeds: 'fire' }) },
    Tin: { ...big, id: 'Tin', plates: { count: 2, blows: 1, blocks: 0.2, hastens: 0 }, moves: does('rivet') },
    Nurse: { ...big, id: 'Nurse', shares: 1.5 },
    Wyrm: { ...big, id: 'Wyrm', phases: phases(3, { high: 2, moves: does('snatch') }, {}) },
    Clerk: { ...big, id: 'Clerk', moves: does('forget') },
    Smith: { ...big, id: 'Smith', heats: { by: 0.5, most: 3, grows: 'Hotter.', cools: 'Colder.' }, moves: does('flame') },
    Critic: { ...big, id: 'Critic', mirrors: 'strongest', agility: 99 },
    Asker: {
      ...big,
      id: 'Asker',
      riddles: {
        every: 2,
        list: [{ question: 'Who?', answers: ['You', 'I'], right: 0 }],
        right: { says: 'Yes.', gives: [] },
        wrong: { says: 'No.', gives: [] },
      },
    },
  } satisfies Record<string, Enemy>,
  heroes: {
    rowan: { ...rowan, skills: learns(['mend', 'flame', 'chill', 'storm', 'smash']) },
    wren: { ...wren, skills: learns(['mend', 'arrow']) },
  },
});

const seeded = (battle: number) => ({ battle: battle * 7919, loot: 0, encounter: 0 });
const duo = () => [hero(world, 'rowan', 20, { hp: 100, mp: 30 }), hero(world, 'wren', 20, { hp: 80 })];
const begin = (foes: readonly string[], changes: Partial<GameState> = {}, plan: Partial<Formation> = {}): GameState =>
  startBattle(world, makeState(world, { party: duo(), rng: seeded(1), ...changes }), {
    foes, background: 'cellar', canFlee: false, ...plan,
  }).state;
const inBattle = ({ battle }: GameState): Battle => {
  if (battle === null) throw new Error('the battle is over');
  return battle;
};
const foeOf = (state: GameState, index = 0) => inBattle(state).foes[index] as Battle['foes'][number];
const wounded = (state: GameState, hp: number): GameState => {
  const battle = inBattle(state);
  return { ...state, battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, hp })) } };
};
const them = { side: 'foes', index: 0 } as const;
const us = (index: number) => ({ side: 'party', index }) as const;
const types = (events: readonly GameEvent[]) => events.map(({ type }) => type);
const WAIT = [GUARD_UP, GUARD_UP];

/** Plays rounds with the same orders and collects what happens. */
const rounds = (state: GameState, count: number, orders = WAIT) => {
  let now = state;
  const events: (readonly GameEvent[])[] = [];
  for (let round = 0; round < count; round += 1) {
    const outcome = fight(world, now, orders);
    now = outcome.state;
    events.push(outcome.events);
  }
  return { state: now, events };
};

describe('somebody who eats out of the bag', () => {
  it('has five times as much of what is good for wounds, and there is one less', () => {
    const start = wounded(begin(['Glutton'], { bag: { 'minor-potion': 2 } }), 1000);
    const { state, events } = fight(world, start, WAIT);
    expect(eventsOf(events, 'ate')).toEqual([{ type: 'ate', who: them, itemId: 'minor-potion' }]);
    expect(eventsOf(events, 'healed')).toEqual([{ type: 'healed', who: them, amount: 200, hp: 1200 }]);
    expect(state.bag).toEqual({ 'minor-potion': 1 });
    expect(types(events)).not.toContain('unaffected');
  });

  it('loses a turn over anything else', () => {
    const { state, events } = fight(world, begin(['Glutton'], { bag: { tonic: 1 } }), WAIT);
    expect(eventsOf(events, 'afflicted')).toEqual([{ type: 'afflicted', who: them, status: 'stun' }]);
    expect(state.bag).toEqual({});
    expect(eventsOf(fight(world, state, WAIT).events, 'turnLost')).toHaveLength(1);
  });

  it('leaves everything that nobody could eat, and says so when there is nothing else', () => {
    const bag = { relic: 1, scrap: 9 };
    const { state, events } = fight(world, begin(['Glutton'], { bag }), WAIT);
    expect(eventsOf(events, 'ate')).toEqual([{ type: 'ate', who: them, itemId: null }]);
    expect(state.bag).toEqual(bag);
  });

  it('finds most easily what is there most often', () => {
    const eaten = Array.from({ length: 60 }, (_one, seed) => {
      const start = begin(['Glutton'], { bag: { tonic: 1, antidote: 9 }, rng: seeded(seed) });
      return eventsOf(fight(world, start, WAIT).events, 'ate')[0]?.itemId;
    });
    const antidotes = eaten.filter((id) => id === 'antidote').length;
    expect(antidotes).toBeGreaterThan(42);
    expect(antidotes).toBeLessThan(60);
  });
});

describe('somebody who gets up again', () => {
  it('does so once, with a share of all health, and with nothing wrong any more', () => {
    const start = begin(['Knight']);
    const battle = inBattle(start);
    const ill = { ...battle, foes: battle.foes.map((foe) => ({ ...foe, conditions: { weakened: 3 }, prepared: 'smash' })) };
    const first = fight(world, { ...start, battle: ill }, [cast('storm'), GUARD_UP]);
    expect(eventsOf(first.events, 'rose')).toEqual([{ type: 'rose', who: them, hp: 30 }]);
    expect(types(first.events)).not.toContain('fell');
    expect(foeOf(first.state)).toMatchObject({ hp: 30, conditions: {}, prepared: null, hasRisen: true });
    const second = fight(world, first.state, [cast('storm'), GUARD_UP]);
    expect(types(second.events)).not.toContain('rose');
    expect(second.events.at(-1)).toEqual({ type: 'battleEnded', result: 'won' });
  });
});

describe('a call that does more than wake somebody', () => {
  it('is for everybody on that side', () => {
    const start = begin(['Sapling', 'Mother']);
    const battle = inBattle(start);
    const foes = battle.foes.map((foe, index) => ({ ...foe, hp: index === 0 ? 0 : 100 }));
    const { state, events } = fight(world, { ...start, battle: { ...battle, foes } }, WAIT);
    expect(eventsOf(events, 'revived')).toEqual([{ type: 'revived', who: them, hp: 10 }]);
    expect(inBattle(state).foes.map(({ hp }) => hp)).toEqual([15, 105]);
  });
});

describe('a way of fighting that only fire ends', () => {
  it('goes on for as long as nobody has a light, and says so', () => {
    const dark = rounds(begin(['Lamp']), 2);
    expect(eventsOf(dark.events[0] ?? [], 'phaseNears')).toHaveLength(1);
    expect(eventsOf(dark.events[1] ?? [], 'phaseBegan')).toEqual([{ type: 'phaseBegan', enemyId: 'Lamp', phase: 1 }]);
    expect(eventsOf(dark.events[1] ?? [], 'phaseNears')).toEqual([]);
    const later = rounds(dark.state, 5);
    expect(foeOf(later.state).phase).toBe(1);
    expect(later.events.map((events) => eventsOf(events, 'phaseNears').map(({ phase: next }) => next))).toEqual(
      Array.from({ length: 5 }, () => [0]),
    );
    const lit = fight(world, later.state, [cast('flame'), GUARD_UP]);
    expect(eventsOf(lit.events, 'phaseBegan')).toEqual([{ type: 'phaseBegan', enemyId: 'Lamp', phase: 0 }]);
    expect(foeOf(lit.state)).toMatchObject({ phase: 0, left: 2 });
  });

  it('does not care about frost', () => {
    const { state } = rounds(begin(['Lamp']), 2);
    expect(foeOf(fight(world, state, [cast('chill'), GUARD_UP]).state).phase).toBe(1);
  });
});

describe('somebody who lives on fire', () => {
  it('is better after a flame', () => {
    const { events } = fight(world, wounded(begin(['Candle']), 1000), [cast('flame'), GUARD_UP]);
    const [healed] = eventsOf(events, 'healed');
    expect(healed).toMatchObject({ who: them, by: 'fed' });
    expect(healed?.amount).toBeGreaterThanOrEqual(35);
    expect(eventsOf(events, 'hurt').filter(({ who }) => who.side === 'foes')).toEqual([]);
  });

  it('has enough when nothing is missing', () => {
    const { events } = fight(world, begin(['Candle']), [cast('flame'), GUARD_UP]);
    expect(eventsOf(events, 'unaffected')).toEqual([{ type: 'unaffected', who: them }]);
  });

  it('suffers from everything else as ever', () => {
    const { state } = fight(world, begin(['Candle']), [cast('chill'), ATTACK_FIRST]);
    expect(foeOf(state).hp).toBeLessThan(5000 - 35);
  });
});

describe('armour that is mended', () => {
  it('gets a plate back that is as good as new, and never one too many', () => {
    const start = begin(['Tin']);
    expect(eventsOf(fight(world, start, WAIT).events, 'unaffected')).toHaveLength(1);
    const { state, events } = fight(world, start, [ATTACK_FIRST, GUARD_UP]);
    expect(eventsOf(events, 'plateLost').map(({ left }) => left)).toEqual([1]);
    expect(eventsOf(events, 'plateMended')).toEqual([{ type: 'plateMended', who: them, left: 2 }]);
    expect(foeOf(state)).toMatchObject({ plates: 2, wear: 1 });
  });

  it('is nothing for somebody without armour', () => {
    const bare = { ...world, enemies: { ...world.enemies, Tin: { ...big, id: 'Tin', moves: does('rivet') } } };
    const start = startBattle(bare, makeState(bare, { party: duo() }), { foes: ['Tin'], background: 'cellar', canFlee: false });
    expect(eventsOf(fight(bare, start.state, WAIT).events, 'unaffected')).toHaveLength(1);
  });
});

describe('somebody who has a part of all healing', () => {
  const hurt = () => [hero(world, 'rowan', 20, { hp: 10, mp: 30 }), hero(world, 'wren', 20, { hp: 10, mp: 30 })];

  it('gets half as much again as the heroes give each other, by hand or out of a bottle', () => {
    const start = wounded(begin(['Nurse'], { party: hurt(), bag: { 'minor-potion': 1 } }), 1000);
    const { events } = fight(world, start, [cast('mend', 1), drink('minor-potion', 0)]);
    const shared = eventsOf(events, 'healed').filter(({ who }) => who.side === 'foes');
    expect(shared.every(({ by }) => by === 'shared')).toBe(true);
    expect(shared.map(({ amount }) => amount).sort()).toEqual([30, 60]);
  });

  it('has nothing from a hearth in the armour, or from its own magic', () => {
    const vest = { ...newPiece('vest'), temper: 'hearth' } as const;
    const party = hurt().map((one) => ({ ...one, gear: { ...one.gear, armour: vest } }));
    const { events } = fight(world, wounded(begin(['Nurse'], { party }), 1000), WAIT);
    expect(eventsOf(events, 'healed').map(({ by }) => by)).toEqual(['hearth', 'hearth']);
  });
});

describe('somebody who is carried off', () => {
  const taken = () => {
    const { state, events } = fight(world, begin(['Wyrm']), WAIT);
    const [who] = eventsOf(events, 'afflicted').map((event) => event.who.index);
    return { state, events, who: who as number, other: 1 - (who as number) };
  };

  it('can do nothing, and is the only one', () => {
    const { state, events, who, other } = taken();
    expect(eventsOf(events, 'afflicted')).toEqual([{ type: 'afflicted', who: us(who), status: 'carried' }]);
    const next = fight(world, state, WAIT);
    expect(eventsOf(next.events, 'turnLost')).toEqual([{ type: 'turnLost', who: us(who), status: 'carried' }]);
    expect(inBattle(next.state).conditions[other]).toEqual({});
  });

  it('is back when the way in the air is over', () => {
    const { state, who } = taken();
    const { events } = rounds(state, 2);
    expect(events.map((all) => eventsOf(all, 'cured'))).toEqual([
      [],
      [{ type: 'cured', who: us(who), status: 'carried' }],
    ]);
  });

  it('is back at once when somebody brings the enemy down', () => {
    const start = begin(['Wyrm']);
    const battle = inBattle(start);
    const held = { ...start, battle: { ...battle, conditions: [{ carried: 4 }, {}], foes: battle.foes.map((foe) => ({ ...foe, lift: 1 })) } };
    const { state, events } = fight(world, held, [GUARD_UP, cast('arrow')]);
    const [down, back] = [types(events).indexOf('broughtDown'), types(events).indexOf('cured')];
    expect(back).toBe(down + 1);
    expect(inBattle(state).conditions[0]).toEqual({});
  });

  it('is back when the enemy is beaten, and never somebody who stands alone', () => {
    const { state, who, other } = taken();
    const orders = [who, other].map((_one, index) => (index === 0 ? cast('storm') : cast('arrow')));
    const last = fight(world, wounded(state, 1), orders);
    expect(eventsOf(last.events, 'cured')).toEqual([{ type: 'cured', who: us(who), status: 'carried' }]);
    const alone = begin(['Wyrm'], { party: duo().map((one, index) => ({ ...one, hp: index === 0 ? one.hp : 0 })) });
    expect(eventsOf(fight(world, alone, WAIT).events, 'afflicted')).toEqual([]);
  });
});

describe('somebody without a name', () => {
  const lost = () => {
    const start = begin(['Clerk']);
    return { ...start, battle: { ...inBattle(start), conditions: [{ unnamed: 3 }, {}] } };
  };

  it('waits for three rounds', () => {
    const { events } = rounds(lost(), 3);
    expect(events.map((all) => eventsOf(all, 'turnLost').length)).toEqual([1, 1, 1]);
    expect(eventsOf(events[2] ?? [], 'cured').map(({ status }) => status)).toEqual(['unnamed']);
  });

  it('has it back as soon as a friend does anything for them, needed or not', () => {
    const start = { ...lost(), party: duo().map((one) => ({ ...one, mp: 9, hp: powerOf(world, one).maxHp })) };
    const { events } = fight(world, start, [GUARD_UP, cast('mend', 0)]);
    const back = eventsOf(events, 'cured');
    expect(back).toContainEqual({ type: 'cured', who: us(0), status: 'unnamed' });
    expect(eventsOf(events, 'unaffected').filter(({ who }) => who.side === 'party')).toEqual([]);
  });

  it('is not helped by a friend who helps somebody else', () => {
    const start = { ...lost(), party: duo().map((one) => ({ ...one, mp: 9, hp: 30 })) };
    expect(eventsOf(fight(world, start, [GUARD_UP, cast('mend', 1)]).events, 'cured')).toEqual([]);
  });
});

describe('somebody whose blows get hotter', () => {
  it('hits harder every round up to a point', () => {
    const party = duo().map((one) => ({ ...one, xp: 1e6 }));
    const { events, state } = rounds(begin(['Smith'], { party: party.map((one) => ({ ...one, hp: 400 })) }), 5, [ATTACK_FIRST, ATTACK_FIRST]);
    expect(events.map((all) => eventsOf(all, 'heated').map(({ heat }) => heat))).toEqual([[1], [2], [3], [], []]);
    expect(foeOf(state).heat).toBe(3);
    const [first, , , fourth] = events.map(
      (all) => eventsOf(all, 'hurt').find(({ who }) => who.side === 'party')?.amount as number,
    );
    // 40 and a half as much again for each of three rounds, an eighth more or less.
    expect(first).toBeLessThanOrEqual(45);
    expect(fourth).toBeGreaterThanOrEqual(87);
  });

  it('is as cold as at first after some frost, for one round', () => {
    const { state } = rounds(begin(['Smith']), 1);
    const cooled = fight(world, state, [cast('chill'), GUARD_UP]);
    expect(eventsOf(cooled.events, 'cooled')).toEqual([{ type: 'cooled', who: them }]);
    expect(eventsOf(cooled.events, 'heated')).toEqual([]);
    expect(foeOf(cooled.state).heat).toBe(0);
    // Cold is cold.
    const again = fight(world, cooled.state, [cast('chill'), GUARD_UP]);
    expect(eventsOf(again.events, 'cooled')).toEqual([]);
  });
});

describe('somebody who copies the best', () => {
  it('does what hurt most, whoever it was', () => {
    const { events } = fight(world, begin(['Critic']), [cast('storm'), ATTACK_FIRST]);
    expect(eventsOf(events, 'copied')).toEqual([
      { type: 'copied', who: them, of: us(0), deed: { type: 'skill', skillId: 'storm' } },
    ]);
  });

  it('looks at the last in the row while nobody does any harm', () => {
    const { events } = fight(world, begin(['Critic'], { bag: { tonic: 1 } }), [drink('tonic'), GUARD_UP]);
    expect(eventsOf(events, 'copied').map(({ of }) => of)).toEqual([us(1)]);
  });
});

describe('a fight that costs nothing', () => {
  const file = `${SCRIPTS}
once-more:
  - battle: [Sapling]
    background: cellar
    then:
      - set: again
      - Well done.
    else: [Another time.]
  - The page turns.
row:
  - battle: [Sapling]
    more: [[Knight], [Sapling, Sapling]]
    share: { health: 0.5, blows: 0.2 }
    background: cellar
    then: [All of them.]
    else: [Another time.]
`;
  const book = { ...world, scripts: parseScripts('test.yaml', file) };
  const tired = () => [hero(book, 'rowan', 20, { hp: 3, mp: 1 }), hero(book, 'wren', 20, { hp: 0 })];
  const start = (scriptId = 'once-more', changes: Partial<GameState> = {}) =>
    startScript(book, makeState(book, { party: tired(), bag: { tonic: 2 }, gold: 100, rng: seeded(1), ...changes }), scriptId).state;
  const says = (state: GameState) => eventsOf(continueScript(book, state).events, 'said').map(({ text }) => text);

  it('begins with everybody rested', () => {
    const { party } = start();
    expect(party.map(({ hp, mp }) => [hp, mp])).toEqual(
      party.map((one) => [powerOf(book, one).maxHp, powerOf(book, one).maxMp]),
    );
  });

  it('leaves everything as it was for whoever wins, but for what was learned', () => {
    const before = start();
    const { state, events } = fight(book, before, [cast('storm'), drink('tonic', 0)]);
    expect(events.at(-1)).toEqual({ type: 'battleEnded', result: 'won' });
    expect(eventsOf(events, 'battleWon')).toEqual([{ type: 'battleWon', xp: 100, gold: 0 }]);
    expect(state).toMatchObject({ bag: { tonic: 2 }, gold: 100, battle: null, beaten: { Sapling: 1 } });
    expect(state.party.map(({ hp, mp }) => [hp, mp])).toEqual([[3, 1], [1, 0]]);
    expect(state.party.map(({ xp }) => xp)).toEqual(tired().map(({ xp }) => xp + 100));
    expect(says(state)).toEqual(['Well done.']);
  });

  it('costs nobody anything who loses, and the script goes the other way', () => {
    const before = start('once-more', { position: { mapId: 'shed', x: 1, y: 1, facing: 'up' } });
    const weak = { ...before, party: before.party.map((one, index) => ({ ...one, hp: index === 0 ? 1 : 0 })) };
    const { state, events } = fight(book, weak, WAIT);
    expect(eventsOf(events, 'battleLost')).toEqual([{ type: 'battleLost', gold: 0, isTrial: true }]);
    expect(types(events)).not.toContain('mapChanged');
    expect(events.at(-1)).toEqual({ type: 'battleEnded', result: 'lost' });
    expect(state).toMatchObject({ gold: 100, battle: null, party: tired(), bag: { tonic: 2 }, beaten: {} });
    expect(state.position.mapId).toBe('shed');
    expect(says(state)).toEqual(['Another time.']);
    expect(says(continueScript(book, state).state)).toEqual(['The page turns.']);
  });

  it('can be left at any time', () => {
    const { state, events } = flee(book, start());
    expect(events).toEqual([{ type: 'battleEnded', result: 'fled' }]);
    expect(state).toMatchObject({ battle: null, party: tired() });
    expect(says(state)).toEqual(['Another time.']);
  });

  it('is only left once a question has been answered', () => {
    const trial = { otherwise: 3 };
    const { state } = fight(world, begin(['Asker'], {}, { trial }), WAIT);
    expect(flee(world, state)).toEqual({ state, events: [] });
    const { state: free } = answer(world, state, 0);
    const { state: out } = flee(world, free);
    expect(out).toMatchObject({ battle: null, script: null });
  });

  it('goes on with the next as soon as one is beaten, and nobody rests in between', () => {
    const first = start('row');
    expect(foeOf(first).hp).toBe(10);
    const ready = { ...first, party: first.party.map((one) => ({ ...one, hp: 70, mp: 60 })) };
    const second = fight(book, ready, [cast('storm'), GUARD_UP]);
    expect(eventsOf(second.events, 'foesCame')).toEqual([{ type: 'foesCame', foes: ['Knight'], names: ['Rat'] }]);
    expect(types(second.events)).not.toContain('battleEnded');
    expect(inBattle(second.state)).toMatchObject({ round: 1, wave: 1, riddle: null, asked: [] });
    expect(foeOf(second.state)).toMatchObject({ enemyId: 'Knight', hp: 30 });
    expect(second.state.party.map(({ hp, mp }) => [hp, mp])).toEqual([[70, 60], [70, 60]]);
    const third = fight(book, second.state, [cast('storm'), GUARD_UP]);
    // It gets up with a half of what it brought along.
    expect(foeOf(third.state).hp).toBe(15);
    const fourth = fight(book, third.state, [cast('storm'), GUARD_UP]);
    expect(eventsOf(fourth.events, 'foesCame')[0]?.names).toEqual(['Rat A', 'Rat B']);
    const fifth = fight(book, fourth.state, [cast('storm', 0), GUARD_UP]);
    const won = withLuck(
      (rng) => fight(book, { ...fifth.state, rng }, [cast('storm', 1), GUARD_UP]),
      ({ state }) => state.battle === null,
    );
    // A hundred for each of the four, and half of that for half of them.
    expect(eventsOf(won.events, 'battleWon')).toEqual([{ type: 'battleWon', xp: 200, gold: 0 }]);
    expect(won.state.beaten).toEqual({ Sapling: 3, Knight: 1 });
    expect(says(won.state)).toEqual(['All of them.']);
  });

  it('hits less hard in a shorter fight', () => {
    const fierce = { ...book.enemies['Sapling'], attack: 200, moves: [] } as Enemy;
    const wild = { ...book, enemies: { ...book.enemies, Sapling: fierce } };
    const harmIn = (scriptId: string) => {
      const { events } = fight(wild, start(scriptId, { party: [hero(book, 'rowan', 60)] }), [GUARD_UP]);
      return eventsOf(events, 'hurt').find(({ who }) => who.side === 'party')?.amount as number;
    };
    expect(harmIn('row') / harmIn('once-more')).toBeCloseTo(0.2, 1);
  });
});
