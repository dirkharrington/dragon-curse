import { describe, expect, it } from 'vitest';

import type { Battle, Conditions } from '../../../src/core/battle/battle';
import { fight, flee, foeNames, isPossible } from '../../../src/core/battle/fight';
import { perform } from '../../../src/core/engine';
import { newHero, newPiece, xpForLevel } from '../../../src/core/party/hero';
import type { GameEvent } from '../../../src/core/state/events';
import { MOST_GOLD, type GameState } from '../../../src/core/state/state';
import { startScript } from '../../../src/core/script/run';
import {
  ATTACK_FIRST,
  battleWith,
  cast,
  drink,
  eventsOf,
  GUARD_UP,
  hero,
  withLuck,
} from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const rat = content.enemies['Rat'];
if (rat === undefined) throw new Error('no rat');

/** The world with one enemy changed. */
const worldWith = (enemy: Partial<typeof rat>) =>
  makeContent({ enemies: { ...content.enemies, Rat: { ...rat, ...enemy } } });

const inBattle = (state: GameState): Battle => {
  if (state.battle === null) throw new Error('the battle is over');
  return state.battle;
};

/** The battle with statuses on the heroes or on the first foe. */
const suffering = (state: GameState, heroes: readonly Conditions[], foe: Conditions = {}): GameState => {
  const battle = inBattle(state);
  return {
    ...state,
    battle: {
      ...battle,
      conditions: heroes,
      foes: battle.foes.map((one, index) => (index === 0 ? { ...one, conditions: foe } : one)),
    },
  };
};

const types = (events: readonly GameEvent[]): string[] => events.map(({ type }) => type);

describe('the start of a battle', () => {
  it('tells several of a kind apart', () => {
    expect(foeNames(content, ['Rat', 'Moth', 'Rat'])).toEqual(['Rat A', 'Moth', 'Rat B']);
  });

  it('waits for orders while everything else stands still', () => {
    const state = battleWith(content, ['Rat']);
    expect(inBattle(state)).toMatchObject({ round: 1, escapes: 0, conditions: [{}] });
    for (const command of [
      { type: 'move', direction: 'down' },
      { type: 'interact' },
      { type: 'continue' },
      { type: 'choose', option: 0 },
      { type: 'useItem', itemId: 'minor-potion', target: 0 },
      { type: 'equip', hero: 0, slot: 'weapon', piece: null },
    ] as const) {
      expect(perform(content, state, command)).toEqual({ state, events: [] });
    }
  });
});

describe('a blow', () => {
  it('does half the attack less a quarter of the defence, give or take an eighth', () => {
    // Attack 20 against defence 8 makes 8 in the middle.
    const seen = new Set<number>();
    for (let seed = 0; seed < 300; seed += 1) {
      const start = battleWith(content, ['Boss'], { rng: { battle: seed, loot: 0, encounter: 0 } });
      const blow = eventsOf(fight(content, start, [ATTACK_FIRST]).events, 'hurt').find(
        ({ who }) => who.side === 'foes',
      );
      if (blow?.isCritical === false) seen.add(blow.amount);
    }
    expect([...seen].sort()).toEqual([7, 8, 9]);
  });

  it('always does at least one point', () => {
    const { events } = fight(worldWith({ defence: 999 }), battleWith(content, ['Rat']), [ATTACK_FIRST]);
    expect(eventsOf(events, 'hurt').find(({ who }) => who.side === 'foes')?.amount).toBe(1);
  });

  it('is critical now and then, and then ignores defence', () => {
    const world = worldWith({ defence: 999, hp: 100 });
    const events = withLuck(
      (rng) => fight(world, battleWith(world, ['Rat'], { rng }), [ATTACK_FIRST]).events,
      (all) => eventsOf(all, 'hurt').some(({ isCritical }) => isCritical),
    );
    const critical = eventsOf(events, 'hurt').find(({ isCritical }) => isCritical);
    expect(critical?.who.side).toBe('foes');
    expect(critical?.amount).toBeGreaterThanOrEqual(17);
  });

  it('is halved by a guard, which always comes first', () => {
    // A bite of three times (14 / 2 - 8 / 4) makes 15, or 8 behind a guard.
    const ready = battleWith(content, ['Boss']);
    const battle = inBattle(ready);
    const winding = {
      ...ready,
      battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, prepared: 'big-bite' })) },
    };
    const guarded = fight(content, winding, [GUARD_UP]);
    expect(types(guarded.events).slice(0, 2)).toEqual(['guarded', 'skillUsed']);
    const open = fight(content, winding, [cast('mend')]);
    const [soft] = eventsOf(guarded.events, 'hurt');
    const [hard] = eventsOf(open.events, 'hurt');
    expect(soft?.amount).toBeLessThanOrEqual(9);
    expect(hard?.amount).toBeGreaterThanOrEqual(13);
    // The warning was used up.
    expect(inBattle(guarded.state).foes[0]?.prepared).toBeNull();
  });

  it('is stronger or weaker by element', () => {
    const party = [hero(content, 'rowan', 3)];
    const sparks = (foe: string) =>
      eventsOf(fight(content, battleWith(content, [foe], { party }), [cast('sparks')]).events, 'hurt').find(
        ({ who }) => who.side === 'foes',
      );
    expect(sparks('Moth')?.match).toBe('weak');
    expect(sparks('Boss')?.match).toBeNull();
    const world = worldWith({ elements: { fire: 0.5 }, hp: 90 });
    const cool = fight(world, battleWith(world, ['Rat'], { party }), [cast('sparks')]);
    expect(eventsOf(cool.events, 'hurt').find(({ who }) => who.side === 'foes')?.match).toBe('strong');
  });

  it('does half as much again to the weak, and half to the strong', () => {
    // Sparks do 10, and 5 more for wisdom 5, whatever the armour.
    const party = [hero(content, 'rowan', 3)];
    const sparks = (fire: 0.5 | 1.5 | undefined): number => {
      const world = worldWith({ hp: 500, defence: 400, elements: fire === undefined ? {} : { fire } });
      const amounts = Array.from({ length: 60 }, (_none, seed) => {
        const start = battleWith(world, ['Rat'], { party, rng: { battle: seed, loot: 0, encounter: 0 } });
        const [hit] = eventsOf(fight(world, start, [cast('sparks')]).events, 'hurt').filter(
          ({ who }) => who.side === 'foes',
        );
        expect(hit?.isCritical).toBe(false);
        return hit?.amount ?? 0;
      });
      return amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
    };
    expect(sparks(undefined)).toBeCloseTo(15, 0);
    expect(sparks(1.5)).toBeCloseTo(22.5, 0);
    expect(sparks(0.5)).toBeCloseTo(7.5, 0);
  });

  it('lands on the foe it was meant for', () => {
    const { events } = fight(content, battleWith(content, ['Boss', 'Boss']), [cast('attack', 1)]);
    expect(eventsOf(events, 'hurt').find(({ who }) => who.side === 'foes')?.who.index).toBe(1);
  });

  it('is never critical when a foe strikes', () => {
    const world = worldWith({ hp: 500, attack: 40 });
    const party = [hero(world, 'rowan', 20, { hp: 135 })];
    for (let seed = 0; seed < 200; seed += 1) {
      const start = battleWith(world, ['Rat'], { party, rng: { battle: seed, loot: 0, encounter: 0 } });
      const taken = eventsOf(fight(world, start, [GUARD_UP]).events, 'hurt');
      expect(taken.map(({ isCritical }) => isCritical)).toEqual([false]);
    }
  });

  it('goes to the next foe when the chosen one has fallen', () => {
    const start = battleWith(content, ['Rat', 'Rat']);
    const battle = inBattle(start);
    const first = {
      ...start,
      battle: { ...battle, foes: battle.foes.map((foe, index) => (index === 0 ? { ...foe, hp: 0 } : foe)) },
    };
    const { events } = fight(content, first, [ATTACK_FIRST]);
    expect(eventsOf(events, 'hurt').find(({ who }) => who.side === 'foes')?.who.index).toBe(1);
  });
});

describe('the order of a round', () => {
  it('lets the quick go first, mostly', () => {
    let first = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const start = battleWith(content, ['Boss'], { rng: { battle: seed, loot: 0, encounter: 0 } });
      const used = eventsOf(fight(content, start, [ATTACK_FIRST]).events, 'skillUsed');
      if (used[0]?.who.side === 'party') first += 1;
    }
    // Agility 10 against 5, each give or take a quarter: never too close to call.
    expect(first).toBe(200);
  });

  it('lets a quicker foe go before the party', () => {
    const quick = worldWith({ agility: 30, hp: 99 });
    for (let seed = 0; seed < 50; seed += 1) {
      const start = battleWith(quick, ['Rat'], { rng: { battle: seed, loot: 0, encounter: 0 } });
      const used = eventsOf(fight(quick, start, [ATTACK_FIRST]).events, 'skillUsed');
      expect(used.map(({ who }) => who.side)).toEqual(['foes', 'party']);
    }
  });

  it('takes no turn from the others when somebody falls', () => {
    // The first rat dies to the quick hero. The second one still bites.
    const world = worldWith({ hp: 1 });
    const { events, state } = fight(world, battleWith(world, ['Rat', 'Rat', 'Rat']), [ATTACK_FIRST]);
    expect(eventsOf(events, 'fell')).toEqual([{ type: 'fell', who: { side: 'foes', index: 0 } }]);
    expect(eventsOf(events, 'skillUsed').map(({ who }) => `${who.side} ${who.index}`).sort()).toEqual([
      'foes 1',
      'foes 2',
      'party 0',
    ]);
    expect(inBattle(state).foes.map(({ hp }) => hp)).toEqual([0, 1, 1]);
  });

  it('gives no turn to those who have fallen', () => {
    const world = worldWith({ hp: 1 });
    const { events, state } = fight(world, battleWith(world, ['Rat']), [ATTACK_FIRST]);
    expect(eventsOf(events, 'skillUsed')).toHaveLength(1);
    expect(state.battle).toBeNull();
  });

  it('counts rounds and remembers wounds', () => {
    const { state } = fight(content, battleWith(content, ['Boss']), [ATTACK_FIRST]);
    const battle = inBattle(state);
    expect(battle.round).toBe(2);
    expect(battle.foes[0]?.hp).toBeLessThan(200);
    expect(state.party[0]?.hp).toBeLessThan(40);
  });
});

describe('skills', () => {
  it('cost magic', () => {
    const { state, events } = fight(content, battleWith(content, ['Boss']), [cast('smash')]);
    expect(state.party[0]?.mp).toBe(7);
    expect(eventsOf(events, 'magicSpent')).toEqual([
      { type: 'magicSpent', who: { side: 'party', index: 0 }, mp: 7 },
    ]);
  });

  it('can take the last of it, and cost nothing when they are free', () => {
    const start = battleWith(content, ['Boss'], { party: [hero(content, 'rowan', 1, { mp: 3 })] });
    expect(fight(content, start, [cast('smash')]).state.party[0]?.mp).toBe(0);
    expect(eventsOf(fight(content, start, [ATTACK_FIRST]).events, 'magicSpent')).toEqual([]);
  });

  it('hit all foes', () => {
    const party = [hero(content, 'rowan', 2)];
    const { events } = fight(content, battleWith(content, ['Moth', 'Boss'], { party }), [cast('sparks')]);
    const hit = eventsOf(events, 'hurt').filter(({ who }) => who.side === 'foes');
    expect(hit.map(({ who }) => who.index)).toEqual([0, 1]);
  });

  it('heal more with wisdom, and never above the most', () => {
    const start = battleWith(content, ['Rat'], { party: [hero(content, 'rowan', 1, { hp: 20 })] });
    const healed = eventsOf(fight(content, start, [cast('mend')]).events, 'healed')[0];
    expect(healed?.amount).toBe(12);
    const nearly = battleWith(content, ['Rat'], { party: [hero(content, 'rowan', 1, { hp: 38 })] });
    expect(eventsOf(fight(content, nearly, [cast('mend')]).events, 'healed')[0]?.hp).toBe(40);
  });

  it('say so when nothing needed healing', () => {
    const { events } = fight(content, battleWith(content, ['Rat']), [cast('mend')]);
    expect(events[1]?.type).toBe('magicSpent');
    expect(events[2]).toEqual({ type: 'unaffected', who: { side: 'party', index: 0 } });
  });

  it('can be meant for whoever uses them', () => {
    const party = [hero(content, 'rowan', 3, { hp: 20 })];
    const start = battleWith(content, ['Rat'], { party });
    expect(eventsOf(fight(content, start, [cast('breather')]).events, 'healed')[0]?.amount).toBe(5);
  });
});

describe('a skill without effects', () => {
  it('is only something to see', () => {
    const { attack } = content.skills;
    if (attack === undefined) throw new Error('no attack');
    const curious = {
      ...worldWith({ moves: [{ skillId: 'sniff', weight: 1 }] }),
      skills: { ...content.skills, sniff: { ...attack, id: 'sniff', effects: [] } },
    };
    const start = battleWith(curious, ['Rat']);
    const { state, events } = fight(curious, start, [GUARD_UP]);
    expect(events).toEqual([
      { type: 'guarded', who: { side: 'party', index: 0 } },
      { type: 'skillUsed', who: { side: 'foes', index: 0 }, skillId: 'sniff' },
    ]);
    expect(state.party).toEqual(start.party);
  });
});

describe('items', () => {
  const thirsty = { party: [hero(content, 'rowan', 1, { hp: 10, mp: 2 })] };

  it('say what was used', () => {
    const start = battleWith(content, ['Rat'], { ...thirsty, bag: { 'minor-potion': 1 } });
    expect(eventsOf(fight(content, start, [drink('minor-potion')]).events, 'itemUsed')).toEqual([
      { type: 'itemUsed', who: { side: 'party', index: 0 }, itemId: 'minor-potion' },
    ]);
  });

  it('heal and are used up', () => {
    const start = battleWith(content, ['Rat'], { ...thirsty, bag: { 'minor-potion': 1 } });
    const { state, events } = fight(content, start, [drink('minor-potion')]);
    expect(eventsOf(events, 'healed')[0]?.amount).toBe(30);
    expect(state.bag).toEqual({});
  });

  it('give back magic', () => {
    const start = battleWith(content, ['Rat'], { ...thirsty, bag: { tonic: 2 } });
    const { state, events } = fight(content, start, [drink('tonic')]);
    expect(eventsOf(events, 'magicRestored')[0]).toMatchObject({ amount: 5, mp: 7 });
    expect(state.bag).toEqual({ tonic: 1 });
  });

  it('are kept when they would do nothing', () => {
    const start = battleWith(content, ['Rat'], { bag: { tonic: 1, bitterroot: 1, antidote: 1 } });
    for (const itemId of ['tonic', 'bitterroot', 'antidote']) {
      const { state, events } = fight(content, start, [drink(itemId)]);
      expect(state.bag).toEqual(start.bag);
      expect(events[1]?.type).toBe('unaffected');
    }
  });

  it('bring back the fallen, and only them', () => {
    const party = [newHero(content, 'wren'), hero(content, 'rowan', 1, { hp: 0 })];
    const start = battleWith(content, ['Rat'], { party, bag: { emberwake: 2 } });
    const { events } = fight(content, start, [drink('emberwake', 1), GUARD_UP]);
    expect(eventsOf(events, 'revived')).toEqual([
      { type: 'revived', who: { side: 'party', index: 1 }, hp: 20 },
    ]);
    const { state } = fight(content, start, [drink('emberwake', 0), GUARD_UP]);
    expect(state.bag).toEqual({ emberwake: 2 });
  });

  it('do nothing for the fallen unless they revive', () => {
    const party = [newHero(content, 'wren'), hero(content, 'rowan', 1, { hp: 0, mp: 0 })];
    const start = battleWith(content, ['Rat'], { party, bag: { 'minor-potion': 1, tonic: 1 } });
    for (const itemId of ['minor-potion', 'tonic']) {
      expect(fight(content, start, [drink(itemId, 1), GUARD_UP]).state.bag).toEqual(start.bag);
    }
  });

  it('run out when two heroes reach for the last one', () => {
    const party = [hero(content, 'rowan', 1, { hp: 5 }), hero(content, 'wren', 1, { hp: 5 })];
    const start = battleWith(content, ['Rat'], { party, bag: { 'minor-potion': 1 } });
    const events = withLuck(
      (rng) => fight(content, { ...start, rng }, [drink('minor-potion'), drink('minor-potion', 1)]).events,
      (all) => eventsOf(all, 'orderFailed').length > 0,
    );
    expect(eventsOf(events, 'orderFailed')[0]?.why).toBe('item');
  });
});

describe('statuses', () => {
  it('are put on, with luck, and not on those who are immune', () => {
    const party = [hero(content, 'rowan', 3)];
    const asleep = fight(content, battleWith(content, ['Boss'], { party }), [cast('lullaby')]);
    expect(eventsOf(asleep.events, 'afflicted')).toHaveLength(1);
    expect(eventsOf(asleep.events, 'turnLost')).toHaveLength(1);
    const immune = fight(content, battleWith(content, ['Moth'], { party }), [cast('lullaby')]);
    expect(eventsOf(immune.events, 'unaffected')).toHaveLength(1);
  });

  it('spare whoever fell to the first part of a skill', () => {
    const party = [hero(content, 'rowan', 3)];
    const poisoned = fight(content, battleWith(content, ['Boss'], { party }), [cast('venom')]);
    expect(eventsOf(poisoned.events, 'afflicted')).toHaveLength(1);
    const weak = worldWith({ hp: 1 });
    const fallen = fight(weak, battleWith(weak, ['Rat'], { party }), [cast('venom')]);
    expect(eventsOf(fallen.events, 'afflicted')).toHaveLength(0);
  });

  it('are not put on twice', () => {
    const party = [hero(content, 'rowan', 3)];
    const start = suffering(battleWith(content, ['Boss'], { party }), [{}], { sleep: 4 });
    const { events } = fight(content, start, [cast('lullaby')]);
    expect(eventsOf(events, 'afflicted')).toHaveLength(0);
  });

  it('cost the turn for as long as they last', () => {
    const start = suffering(battleWith(content, ['Boss']), [{ stun: 1 }]);
    const { state, events } = fight(content, start, [GUARD_UP]);
    expect(eventsOf(events, 'turnLost')).toEqual([
      { type: 'turnLost', who: { side: 'party', index: 0 }, status: 'stun' },
    ]);
    expect(eventsOf(events, 'cured').map(({ status }) => status)).toEqual(['stun']);
    expect(eventsOf(events, 'guarded')).toHaveLength(0);
    expect(inBattle(state).conditions).toEqual([{}]);
  });

  it('end when a sleeper is hit', () => {
    const start = suffering(battleWith(content, ['Boss']), [{}], { sleep: 4, poison: 5 });
    const { state, events } = fight(content, start, [ATTACK_FIRST]);
    expect(eventsOf(events, 'cured')[0]?.status).toBe('sleep');
    expect(inBattle(state).foes[0]?.conditions).toEqual({ poison: 4 });
  });

  it('hurt at the end of the round and wear off', () => {
    const start = suffering(battleWith(content, ['Boss']), [{ burn: 1 }], { poison: 2 });
    const { state, events } = fight(content, start, [cast('mend')]);
    const slow = eventsOf(events, 'hurt').filter(({ by }) => by !== null);
    expect(slow.map(({ by, amount }) => [by, amount])).toEqual([
      ['poison', 12],
      ['burn', 4],
    ]);
    expect(inBattle(state).conditions).toEqual([{}]);
    expect(inBattle(state).foes[0]?.conditions).toEqual({ poison: 1 });
  });

  it('can be the end of someone', () => {
    const weak = worldWith({ hp: 1, agility: 1 });
    const start = suffering(battleWith(weak, ['Rat']), [{ poison: 3 }], { poison: 3 });
    const { events } = fight(weak, start, [cast('mend')]);
    // The foes go first, so a draw is a victory.
    expect(eventsOf(events, 'battleEnded')).toEqual([{ type: 'battleEnded', result: 'won' }]);
  });

  it('keep the silent from using magic, heroes and foes alike', () => {
    const start = suffering(battleWith(content, ['Boss']), [{ silence: 2 }]);
    const { state, events } = fight(content, start, [cast('smash')]);
    expect(eventsOf(events, 'orderFailed')[0]?.why).toBe('silence');
    expect(state.party[0]?.mp).toBe(10);
    // A plain attack needs no words.
    expect(eventsOf(fight(content, start, [ATTACK_FIRST]).events, 'orderFailed')).toEqual([]);

    const singer = worldWith({ hp: 99, moves: [{ skillId: 'lullaby', weight: 1 }] });
    const hushed = suffering(battleWith(singer, ['Rat']), [{}], { silence: 2 });
    const used = eventsOf(fight(singer, hushed, [GUARD_UP]).events, 'skillUsed');
    expect(used.map(({ skillId }) => skillId)).toEqual(['attack']);
  });

  it('can be cured, one or several at once', () => {
    const start = suffering(battleWith(content, ['Boss'], { bag: { antidote: 1 } }), [
      { poison: 3, burn: 2 },
    ]);
    const { state, events } = fight(content, start, [drink('antidote')]);
    expect(eventsOf(events, 'cured')[0]?.status).toBe('poison');
    expect(inBattle(state).conditions).toEqual([{ burn: 1 }]);
    expect(state.bag).toEqual({});
  });
});

describe('foes', () => {
  it('warn a round before their biggest attack', () => {
    const start = battleWith(content, ['Boss'], { party: [hero(content, 'rowan', 30, { hp: 180 })] });
    const third = { ...start, battle: { ...inBattle(start), round: 3 } };
    const warned = fight(content, third, [GUARD_UP]);
    expect(eventsOf(warned.events, 'skillUsed').map(({ skillId }) => skillId)).toEqual(['rear-up']);
    expect(inBattle(warned.state).foes[0]?.prepared).toBe('big-bite');
    const bitten = fight(content, warned.state, [GUARD_UP]);
    expect(eventsOf(bitten.events, 'skillUsed').map(({ skillId }) => skillId)).toEqual(['big-bite']);
  });

  it('can sing somebody to sleep and warn of the next thing in one breath', () => {
    const world = worldWith({ hp: 100, moves: [{ skillId: 'lull-and-rear', weight: 1 }] });
    const start = battleWith(world, ['Rat'], { party: [hero(world, 'rowan', 30)] });
    const { state } = fight(world, start, [GUARD_UP]);
    expect(inBattle(state).conditions[0]).toHaveProperty('sleep');
    expect(inBattle(state).foes[0]?.prepared).toBe('big-bite');
  });

  it('keep some moves until they are badly hurt', () => {
    const world = worldWith({
      hp: 100,
      moves: [
        { skillId: 'attack', weight: 1, below: 0.5 },
        { skillId: 'breather', weight: 1 },
      ],
    });
    const used = (hp: number, seeds: number): Set<string> => {
      const start = battleWith(world, ['Rat']);
      const battle = inBattle(start);
      const skills = new Set<string>();
      for (let seed = 0; seed < seeds; seed += 1) {
        const state = {
          ...start,
          rng: { battle: seed, loot: 0, encounter: 0 },
          battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, hp })) },
        };
        eventsOf(fight(world, state, [GUARD_UP]).events, 'skillUsed').forEach(({ skillId }) => {
          skills.add(skillId);
        });
      }
      return skills;
    };
    expect(used(100, 30)).toEqual(new Set(['breather']));
    expect(used(40, 30)).toEqual(new Set(['breather', 'attack']));
  });

  it('heal whoever needs it most, or everyone', () => {
    const nurse = makeContent({
      enemies: {
        ...content.enemies,
        Moth: { ...rat, id: 'Moth', moves: [{ skillId: 'mend', weight: 1 }] },
        Boss: { ...rat, id: 'Boss', moves: [{ skillId: 'choir', weight: 1 }] },
        Rat: { ...rat, moves: [{ skillId: 'breather', weight: 1 }] },
      },
    });
    const start = battleWith(nurse, ['Moth', 'Boss', 'Rat']);
    const battle = inBattle(start);
    const wounds = [15, 10, 1];
    const hurt = {
      ...start,
      battle: { ...battle, foes: battle.foes.map((foe, index) => ({ ...foe, hp: wounds[index] ?? 0 })) },
    };
    const events = withLuck(
      (rng) => fight(nurse, { ...hurt, rng }, [GUARD_UP]).events,
      (all) => eventsOf(all, 'skillUsed')[0]?.skillId === 'mend',
    );
    expect(eventsOf(events, 'healed')[0]?.who.index).toBe(2);
    const choir = events.findIndex((event) => event.type === 'skillUsed' && event.skillId === 'choir');
    expect(events.slice(choir + 1, choir + 3).map(({ type }) => type)).toEqual(['healed', 'healed']);
    // Foes do not run out of magic.
    expect(eventsOf(events, 'magicSpent')).toEqual([]);
  });

  it('pick on anyone', () => {
    const party = [newHero(content, 'rowan'), newHero(content, 'wren')];
    const victims = new Set<number>();
    for (let seed = 0; seed < 40; seed += 1) {
      const start = battleWith(content, ['Boss'], { party, rng: { battle: seed, loot: 0, encounter: 0 } });
      eventsOf(fight(content, start, [GUARD_UP, GUARD_UP]).events, 'hurt').forEach(({ who }) => {
        victims.add(who.index);
      });
    }
    expect(victims).toEqual(new Set([0, 1]));
  });
});

describe('victory', () => {
  const world = worldWith({ hp: 1, xp: 10, gold: 7, drop: { itemId: 'minor-potion', chance: 1 } });

  it('brings experience to all, gold, and what the foes carried', () => {
    const party = [newHero(world, 'rowan'), hero(world, 'wren', 1, { hp: 0 })];
    const start = battleWith(world, ['Rat'], { party, gold: 5 });
    const { state, events } = fight(world, start, [ATTACK_FIRST, GUARD_UP]);
    expect(state).toMatchObject({ gold: 12, battle: null, bag: { 'minor-potion': 1 } });
    // Whoever has fallen gets up, and learns from it too.
    expect(state.party.map(({ xp }) => xp)).toEqual([10, 10]);
    expect(state.party[1]?.hp).toBe(5);
    expect(types(events).slice(-5)).toEqual([
      'battleWon',
      'levelGained',
      'levelGained',
      'itemGained',
      'battleEnded',
    ]);
  });

  it('leaves behind what does not fit into the bag, and gold beyond the most', () => {
    const start = battleWith(world, ['Rat'], { bag: { 'minor-potion': 2 }, gold: MOST_GOLD });
    const { state, events } = fight(world, start, [ATTACK_FIRST]);
    expect(eventsOf(events, 'bagFull')).toHaveLength(1);
    expect(state.gold).toBe(MOST_GOLD);
  });

  it('does not always bring something', () => {
    const rare = worldWith({ hp: 1, drop: { itemId: 'sword', chance: 0.5 } });
    const swords = withLuck(
      (rng) => fight(rare, battleWith(rare, ['Rat'], { rng }), [ATTACK_FIRST]).state,
      ({ armoury }) => armoury.length > 0,
    );
    expect(swords.armoury).toEqual([newPiece('sword')]);
    withLuck(
      (rng) => fight(rare, battleWith(rare, ['Rat'], { rng }), [ATTACK_FIRST]).state,
      ({ armoury }) => armoury.length === 0,
    );
  });
});

describe('defeat', () => {
  const deadly = worldWith({ attack: 999, agility: 99 });
  const shrine = { mapId: 'shed', x: 1, y: 1, facing: 'down' } as const;

  it('takes a quarter of the gold and nothing else', () => {
    const start = battleWith(deadly, ['Rat'], { gold: 103, shrine, bag: { tonic: 1 } });
    const { state, events } = fight(deadly, start, [ATTACK_FIRST]);
    expect(state).toMatchObject({ gold: 78, battle: null, position: shrine, bag: { tonic: 1 } });
    expect(state.party).toEqual([newHero(deadly, 'rowan')]);
    expect(events.slice(-3)).toEqual([
      { type: 'battleLost', gold: 25 },
      { type: 'battleEnded', result: 'lost' },
      { type: 'mapChanged', to: shrine },
    ]);
  });

  it('ends the script that led to it', () => {
    const { state } = startScript(deadly, makeState(deadly), 'duel');
    const lost = fight(deadly, state, [ATTACK_FIRST]);
    expect(lost.state.script).toBeNull();
    expect(lost.events.at(-1)).toEqual({ type: 'scriptEnded', scriptId: 'duel' });
  });
});

describe('running away', () => {
  it('works at times, and gets easier with every try', () => {
    const start = battleWith(content, ['Boss', 'Boss']);
    const away = withLuck(
      (rng) => flee(content, { ...start, rng }),
      ({ state }) => state.battle === null,
    );
    expect(away.events).toEqual([{ type: 'battleEnded', result: 'fled' }]);
    const caught = withLuck(
      (rng) => flee(content, { ...start, rng }),
      ({ state }) => state.battle !== null,
    );
    expect(caught.events[0]).toEqual({ type: 'fleeFailed' });
    // Only the foes act in that round.
    expect(eventsOf(caught.events, 'skillUsed').every(({ who }) => who.side === 'foes')).toBe(true);
    expect(inBattle(caught.state).escapes).toBe(1);
    const desperate = { ...start, battle: { ...inBattle(start), escapes: 4 } };
    for (let seed = 0; seed < 50; seed += 1) {
      const rng = { battle: seed, loot: 0, encounter: 0 };
      expect(perform(content, { ...desperate, rng }, { type: 'flee' }).state.battle).toBeNull();
    }
  });

  it('is not possible from everyone, nor without a battle', () => {
    const boss = battleWith(content, ['Boss'], {}, false);
    expect(flee(content, boss)).toEqual({ state: boss, events: [] });
    const peace = makeState(content);
    expect(flee(content, peace)).toEqual({ state: peace, events: [] });
  });

  it('is easier for the quick, and a coin toss between equals', () => {
    const shareOf = (agility: number, escapes = 0): number => {
      const world = worldWith({ agility });
      const start = battleWith(world, ['Rat', 'Rat']);
      let away = 0;
      for (let seed = 0; seed < 1000; seed += 1) {
        const rng = { battle: seed * 7919, loot: 0, encounter: 0 };
        const battle = { ...inBattle(start), escapes };
        away += flee(world, { ...start, rng, battle }).state.battle === null ? 1 : 0;
      }
      return away / 1000;
    };
    // Agility 10 on our side. Every point of difference is worth 2%, and every try 25%.
    expect(shareOf(10)).toBeCloseTo(0.5, 1);
    expect(shareOf(0)).toBeCloseTo(0.7, 1);
    expect(shareOf(20)).toBeCloseTo(0.3, 1);
    expect(shareOf(20, 1)).toBeCloseTo(0.55, 1);
  });

  it('is not counted when the party stays and fights', () => {
    const { state } = fight(content, battleWith(content, ['Boss']), [GUARD_UP]);
    expect(inBattle(state).escapes).toBe(0);
  });

  it('has a chance even against the quickest', () => {
    const quick = worldWith({ agility: 500 });
    const start = battleWith(quick, ['Rat'], {
      party: [newHero(content, 'rowan'), hero(content, 'wren', 1, { hp: 0 })],
    });
    const { state } = withLuck(
      (rng) => flee(quick, { ...start, rng }),
      (outcome) => outcome.state.battle === null,
    );
    expect(state.party[1]?.hp).toBe(1);
  });
});

describe('orders', () => {
  const start = battleWith(content, ['Rat'], { bag: { 'minor-potion': 1, relic: 1 } });

  it.each([
    ['too few', []],
    ['too many', [GUARD_UP, GUARD_UP]],
    ['a skill nobody has learned', [cast('sparks')]],
    ['a foe who is not there', [cast('attack', 1)]],
    ['a friend who is not there', [cast('mend', 3)]],
    ['an item that is not in the bag', [drink('tonic')]],
    ['something nobody can drink', [drink('relic')]],
  ] as const)('are refused as a whole: %s', (_what, orders) => {
    expect(perform(content, start, { type: 'fight', orders })).toEqual({ state: start, events: [] });
  });

  it('are refused when the magic does not last, or there is no battle', () => {
    const tired = battleWith(content, ['Rat'], { party: [hero(content, 'rowan', 1, { mp: 2 })] });
    expect(fight(content, tired, [cast('smash')]).events).toEqual([]);
    const peace = makeState(content);
    expect(fight(content, peace, [GUARD_UP])).toEqual({ state: peace, events: [] });
    expect(isPossible(content, start, inBattle(start), 5, GUARD_UP)).toBe(false);
  });

  it('do not matter for those who have fallen', () => {
    const party = [newHero(content, 'rowan'), hero(content, 'wren', 1, { hp: 0 })];
    const { events } = fight(content, battleWith(content, ['Rat'], { party }), [
      ATTACK_FIRST,
      cast('nonsense', 9),
    ]);
    expect(eventsOf(events, 'skillUsed').some(({ who }) => who.side === 'party' && who.index === 1)).toBe(false);
  });

  it('level up heroes as far as the experience goes', () => {
    const rich = worldWith({ hp: 1, xp: xpForLevel(4) });
    const { state, events } = fight(rich, battleWith(rich, ['Rat']), [ATTACK_FIRST]);
    expect(eventsOf(events, 'levelGained').map(({ gain }) => gain.level)).toEqual([2, 3, 4]);
    expect(state.party[0]?.xp).toBe(xpForLevel(4));
  });
});
