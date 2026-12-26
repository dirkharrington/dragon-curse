import { describe, expect, it } from 'vitest';

import type { Battle } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { fight } from '../../../src/core/battle/fight';
import { isMarked } from '../../../src/core/forge/forge';
import { SPRING, WELLSPRING, type TemperId } from '../../../src/core/forge/tempers';
import { newPiece, powerOf, type GearSlot, type Hero } from '../../../src/core/party/hero';
import { startScript } from '../../../src/core/script/run';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { ATTACK_FIRST, battleWith, cast, eventsOf, GUARD_UP, hero, withLuck } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, attack] = [plain.enemies['Rat'], plain.skills['attack']];
if (!rat || !attack) throw new Error('the test world is incomplete');
const curse: Skill = { ...attack, id: 'curse', effects: [{ type: 'afflict', status: 'poison', chance: 1 }] };
const shelter: Skill = {
  ...attack,
  id: 'shelter',
  target: 'one-ally',
  effects: [{ type: 'afflict', status: 'shielded', chance: 1 }],
};
const content = makeContent({
  skills: { ...plain.skills, curse, shelter },
  enemies: {
    ...plain.enemies,
    Witch: { ...rat, id: 'Witch', hp: 1000, moves: [{ skillId: 'curse', weight: 1 }] },
    Ogre: { ...rat, id: 'Ogre', hp: 1000, attack: 900 },
  },
  heroes: {
    ...plain.heroes,
    rowan: {
      ...(plain.heroes['rowan'] as NonNullable<(typeof plain.heroes)['rowan']>),
      skills: ['smash', 'sparks', 'shelter'].map((skillId) => ({ level: 1, skillId })),
    },
  },
});

/** Rowan with a piece in one place that has been to the forge. */
const wearing = (
  slot: GearSlot,
  { level = 5, temper = null }: { level?: number; temper?: TemperId | null } = {},
  changes: Partial<Hero> = {},
): Hero => {
  const bare = hero(content, 'rowan', 10, { hp: 80, ...changes });
  const itemId = slot === 'weapon' ? 'sword' : 'vest';
  return { ...bare, gear: { ...bare.gear, [slot]: { ...newPiece(itemId), level, temper } } };
};
const seeded = (battle: number) => ({ battle: battle * 7919, loot: 0, encounter: 0 });
const against = (foe: string, party: GameState['party'], seed = 1) =>
  battleWith(content, [foe], { party, rng: seeded(seed) });
const inBattle = ({ battle }: GameState): Battle => {
  if (battle === null) throw new Error('the battle is over');
  return battle;
};
const hurts = (events: readonly GameEvent[], side: 'party' | 'foes') =>
  eventsOf(events, 'hurt').filter(({ who }) => who.side === side);
/** How often something is true for many seeds. */
const shareOf = (isTrue: (seed: number) => boolean, runs = 600) =>
  Array.from({ length: runs }, (_none, seed) => isTrue(seed)).filter(Boolean).length / runs;

describe('a piece with a mark', () => {
  it('is one that cannot get any better', () => {
    expect([4, 5].map((level) => isMarked({ ...newPiece('sword'), level }))).toEqual([false, true]);
  });
});

describe('a marked weapon', () => {
  it('begins every battle with a critical hit, and only with one', () => {
    const criticals = (level: number) =>
      shareOf((seed) => {
        const { events } = fight(content, against('Knight', [wearing('weapon', { level })], seed), [ATTACK_FIRST]);
        return hurts(events, 'foes')[0]?.isCritical === true;
      });
    expect(criticals(5)).toBe(1);
    expect(criticals(4)).toBeLessThan(0.1);
    const second = shareOf((seed) => {
      const first = fight(content, against('Knight', [wearing('weapon')], seed), [ATTACK_FIRST]);
      return hurts(fight(content, first.state, [ATTACK_FIRST]).events, 'foes')[0]?.isCritical === true;
    });
    expect(second).toBeLessThan(0.1);
  });

  it('waits for its first blow, and every hero has one', () => {
    const party = [wearing('weapon'), wearing('weapon')];
    const start = fight(content, against('Knight', party), [GUARD_UP, cast('sparks')]);
    expect(hurts(start.events, 'foes').map(({ isCritical }) => isCritical)).toEqual([false]);
    const both = fight(content, start.state, [ATTACK_FIRST, cast('smash')]);
    expect(hurts(both.events, 'foes').map(({ isCritical }) => isCritical)).toEqual([true, true]);
    // The next battle begins anew.
    const next = fight(content, against('Knight', both.state.party), [ATTACK_FIRST, GUARD_UP]);
    expect(hurts(next.events, 'foes')[0]?.isCritical).toBe(true);
  });
});

describe('marked armour', () => {
  it('leaves one health the first time a blow would be the last', () => {
    const start = against('Ogre', [wearing('armour')]);
    const first = fight(content, start, [GUARD_UP]);
    const [blow] = hurts(first.events, 'party');
    expect(blow?.hp).toBe(1);
    expect(eventsOf(first.events, 'endured')).toEqual([{ type: 'endured', who: { side: 'party', index: 0 } }]);
    expect(eventsOf(first.events, 'fell')).toEqual([]);
    const second = fight(content, first.state, [GUARD_UP]);
    expect(eventsOf(second.events, 'endured')).toEqual([]);
    expect(eventsOf(second.events, 'battleLost')).toHaveLength(1);
  });

  it('is not used up by a blow that can be survived, and needs its mark', () => {
    const { state, events } = fight(content, against('Rat', [wearing('armour')]), [GUARD_UP]);
    expect(eventsOf(events, 'endured')).toEqual([]);
    expect(inBattle(state).used).toEqual([{ firstBlow: false, rescue: false }]);
    const thin = fight(content, against('Ogre', [wearing('armour', { level: 4 })]), [GUARD_UP]);
    expect(eventsOf(thin.events, 'battleLost')).toHaveLength(1);
  });

  it('holds against a blow that takes exactly what is left, and against poison', () => {
    const weak = wearing('armour', {}, { hp: 1 });
    const start = against('Witch', [weak]);
    const ill = { ...start, battle: { ...inBattle(start), conditions: [{ poison: 5 }] } };
    const { state, events } = fight(content, ill, [GUARD_UP]);
    expect(eventsOf(events, 'endured')).toHaveLength(1);
    expect(state.party[0]?.hp).toBe(1);
  });

  it('is not needed in a scene in which nobody can fall', () => {
    const scene = startScript(content, makeState(content, { party: [wearing('armour', {}, { hp: 1 })] }), 'scene');
    const { state, events } = fight(content, scene.state, [GUARD_UP]);
    expect(eventsOf(events, 'endured')).toEqual([]);
    expect(inBattle(state).used[0]?.rescue).toBe(false);
  });
});

describe('a marked shield', () => {
  const poisoned = (level: number) =>
    shareOf((seed) => {
      const { events } = fight(content, against('Witch', [wearing('shield', { level })], seed), [GUARD_UP]);
      expect(eventsOf(events, 'shrugged').length + eventsOf(events, 'afflicted').length).toBe(1);
      expect(eventsOf(events, 'unaffected')).toEqual([]);
      return eventsOf(events, 'afflicted').length === 1;
    });

  it('lets half of all conditions bounce off', () => {
    expect(poisoned(5)).toBeGreaterThan(0.42);
    expect(poisoned(5)).toBeLessThan(0.58);
    expect(poisoned(4)).toBe(1);
  });

  it('lets through what friends do', () => {
    const given = shareOf((seed) => {
      const { events } = fight(content, against('Rat', [wearing('shield')], seed), [cast('shelter')]);
      return eventsOf(events, 'afflicted').length === 1;
    }, 50);
    expect(given).toBe(1);
  });
});

describe('a marked charm', () => {
  const after = (level: number, mp: number) => {
    const { state, events } = fight(content, against('Rat', [wearing('charm', { level }, { mp })]), [GUARD_UP]);
    return { mp: state.party[0]?.mp, news: eventsOf(events, 'magicRestored') };
  };
  const most = powerOf(content, wearing('charm')).maxMp;

  it('gives back a little magic every round', () => {
    const amount = Math.max(1, Math.round(most * SPRING));
    expect(after(5, 3)).toEqual({
      mp: 3 + amount,
      news: [{ type: 'magicRestored', who: { side: 'party', index: 0 }, amount, mp: 3 + amount, by: 'spring' }],
    });
    expect(after(4, 3)).toEqual({ mp: 3, news: [] });
  });

  it('never gives more than there is room for', () => {
    expect(after(5, most)).toEqual({ mp: most, news: [] });
  });

  it('does nothing for the fallen, or when the battle is over', () => {
    const party = [wearing('charm', {}, { hp: 0, mp: 3 }), hero(content, 'rowan', 10, { hp: 80 })];
    const lying = fight(content, against('Rat', party), [GUARD_UP, GUARD_UP]);
    expect(eventsOf(lying.events, 'magicRestored')).toEqual([]);
    const strong = { ...wearing('charm', {}, { mp: 3 }), xp: 999_999 };
    const won = withLuck(
      (rng) => fight(content, battleWith(content, ['Rat'], { party: [strong], rng }), [ATTACK_FIRST]),
      ({ events }) => eventsOf(events, 'battleWon').length > 0,
    );
    expect(eventsOf(won.events, 'magicRestored')).toEqual([]);
  });
});

describe('the tempers of the south', () => {
  it('lets one blow in ten hit nothing but a mirage', () => {
    const missed = (temper: TemperId | null) =>
      shareOf((seed) => {
        const { events } = fight(content, against('Rat', [wearing('charm', { level: 3, temper })], seed), [GUARD_UP]);
        const [miss] = eventsOf(events, 'missed');
        expect(hurts(events, 'party')).toHaveLength(miss === undefined ? 1 : 0);
        return miss?.who.side === 'party';
      }, 1500);
    expect(missed('mirage')).toBeGreaterThan(0.075);
    expect(missed('mirage')).toBeLessThan(0.125);
    expect(missed(null)).toBe(0);
  });

  it('does not fool a spell', () => {
    const party = [wearing('charm', { level: 3, temper: 'mirage' })];
    const missed = shareOf((seed) => {
      const { events } = fight(content, against('Icicle', party, seed), [GUARD_UP]);
      return eventsOf(events, 'missed').length > 0;
    }, 200);
    expect(missed).toBe(0);
  });

  it('gives back magic with every blow, but not with a spell', () => {
    const party = [wearing('weapon', { level: 3, temper: 'wellspring' }, { mp: 5 })];
    const { state, events } = fight(content, against('Knight', party), [ATTACK_FIRST]);
    expect(eventsOf(events, 'magicRestored')).toEqual([
      { type: 'magicRestored', who: { side: 'party', index: 0 }, amount: WELLSPRING, mp: 5 + WELLSPRING, by: 'well' },
    ]);
    expect(state.party[0]?.mp).toBe(5 + WELLSPRING);
    const spell = fight(content, against('Knight', party), [cast('sparks')]);
    expect(eventsOf(spell.events, 'magicRestored')).toEqual([]);
    const dry = fight(content, against('Knight', [wearing('weapon', { level: 3 }, { mp: 5 })]), [ATTACK_FIRST]);
    expect(eventsOf(dry.events, 'magicRestored')).toEqual([]);
  });
});
