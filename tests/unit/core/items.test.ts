import { describe, expect, it } from 'vitest';

import { riskEncounter } from '../../../src/core/battle/encounters';
import { perform } from '../../../src/core/engine';
import { gainItem } from '../../../src/core/items/gain';
import { canWear, worksIn } from '../../../src/core/items/use';
import type { Potion } from '../../../src/core/items/bag';
import type { Command } from '../../../src/core/state/events';
import { newHero } from '../../../src/core/party/hero';
import type { GameState } from '../../../src/core/state/state';
import { startScript } from '../../../src/core/script/run';
import { eventsOf, hero } from '../../helpers/battle';
import { FIELD, makeContent, makeState, map } from '../../helpers/world';

const content = makeContent();

/** A field where rats live in the grass. */
const wild = makeContent({
  maps: { ...content.maps, field: { ...map(FIELD), zones: { grass: 'wilds' } } },
});

const step = (state: GameState, encounterRate?: number) =>
  perform(wild, state, {
    type: 'move',
    direction: 'down',
    ...(encounterRate === undefined ? {} : { encounterRate }),
  });

describe('walking where wild creatures live', () => {
  const start = makeState(wild, { position: { mapId: 'field', x: 2, y: 0, facing: 'down' } });

  it('leads to a battle when the quiet steps are used up', () => {
    const first = step(start);
    expect(first.state).toMatchObject({ untilBattle: 1, battle: null });
    const second = step(first.state);
    expect(second.events.map(({ type }) => type)).toEqual(['moved', 'battleStarted']);
    expect(second.state.battle?.formation).toEqual({
      foes: ['Rat', 'Rat'],
      background: 'cellar',
      canFlee: true,
    });
    expect(second.state.untilBattle).toBeNull();
  });

  it('is quieter or busier as the player likes', () => {
    expect(step(start, 0.5).state.untilBattle).toBe(1.5);
    expect(step(start, 2).state.battle).not.toBeNull();
  });

  it('is safe while the repellent lasts', () => {
    const smelly = { ...start, repellent: 2, untilBattle: 1 };
    const first = step(smelly);
    expect(first.state).toMatchObject({ repellent: 1, untilBattle: 1, battle: null });
    const second = step(first.state);
    expect(second.state).toMatchObject({ repellent: 0, battle: null });
    expect(second.events.at(-1)).toEqual({ type: 'repellentFaded' });
    expect(step({ ...start, untilBattle: 1 }).state.battle).not.toBeNull();
  });

  it('rolls between the fewest and the most steps', () => {
    const world = makeContent({
      zones: { wilds: { id: 'wilds', steps: [5, 7], background: 'cellar', groups: [{ foes: ['Rat'], weight: 1 }] } },
    });
    const seen = new Set<number | null>();
    for (let seed = 0; seed < 60; seed += 1) {
      const state = makeState(world, { rng: { battle: 0, loot: 0, encounter: seed } });
      seen.add(riskEncounter(world, state, 'wilds', 1).state.untilBattle);
    }
    expect([...seen].sort()).toEqual([4, 5, 6]);
  });
});

describe('gaining items', () => {
  const state = makeState(content);

  it('puts gear into the armoury and the rest into the bag', () => {
    expect(gainItem(content, state, 'sword', 2)?.armoury).toEqual([{ itemId: 'sword' }, { itemId: 'sword' }]);
    expect(gainItem(content, state, 'minor-potion', 2)?.bag).toEqual({ 'minor-potion': 2 });
    expect(gainItem(content, state, 'minor-potion', 3)).toBeNull();
  });
});

describe('what works where', () => {
  const item = (id: string): Potion => {
    const found = content.items[id];
    if (found?.kind !== 'potion') throw new Error(`no potion ${id}`);
    return found;
  };

  it('depends on what it does', () => {
    expect(worksIn(item('minor-potion'), 'battle')).toBe(true);
    expect(worksIn(item('minor-potion'), 'field')).toBe(true);
    expect(worksIn(item('antidote'), 'field')).toBe(false);
    expect(worksIn(item('bitterroot'), 'battle')).toBe(false);
    expect(worksIn(item('bitterroot'), 'field')).toBe(true);
    expect(worksIn({ target: 'one-foe', effects: item('minor-potion').effects }, 'field')).toBe(false);
    expect(worksIn({ target: 'all-foes', effects: [] }, 'field')).toBe(false);
  });
});

describe('using an item on the road', () => {
  const wounded = makeState(content, {
    party: [hero(content, 'rowan', 1, { hp: 5 }), hero(content, 'wren', 1, { hp: 0 })],
    bag: { 'minor-potion': 2, feast: 1, emberwake: 1, bitterroot: 2 },
  });
  const use = (state: GameState, itemId: string, target = 0) =>
    perform(content, state, { type: 'useItem', itemId, target });

  it('heals one or all, but not the fallen', () => {
    const { state, events } = use(wounded, 'minor-potion');
    expect(state.party[0]?.hp).toBe(40);
    expect(state.bag['minor-potion']).toBe(1);
    expect(events).toEqual([
      { type: 'healed', who: { side: 'party', index: 0 }, amount: 35, hp: 40 },
    ]);
    const all = use(wounded, 'feast');
    expect(all.state.party.map(({ hp }) => hp)).toEqual([40, 0]);
    expect(all.events).toHaveLength(1);
  });

  it('keeps an item that would do nothing', () => {
    expect(use(wounded, 'minor-potion', 1)).toEqual({ state: wounded, events: [{ type: 'hadNoEffect' }] });
    expect(use(wounded, 'emberwake', 0).events).toEqual([{ type: 'hadNoEffect' }]);
  });

  it('revives', () => {
    expect(use(wounded, 'emberwake', 1).state.party[1]?.hp).toBe(15);
  });

  it('keeps creatures away, without wasting a second root', () => {
    const once = use(wounded, 'bitterroot');
    expect(once.state).toMatchObject({ repellent: 3, bag: { bitterroot: 1 } });
    expect(use(once.state, 'bitterroot').state.bag).toEqual(once.state.bag);
    expect(use({ ...once.state, repellent: 1 }, 'bitterroot').state.repellent).toBe(3);
  });

  it('does nothing without the item, with the wrong one, on nobody, or during a talk', () => {
    const talking = startScript(content, wounded, 'opening').state;
    const carrying = { ...wounded, bag: { relic: 1, tonic: 1 } };
    for (const [state, itemId, target] of [
      [wounded, 'tonic', 0],
      [carrying, 'relic', 0],
      [carrying, 'tonic', 7],
      [talking, 'minor-potion', 0],
    ] as const) {
      expect(use(state, itemId, target)).toEqual({ state, events: [] });
    }
  });
});

describe('using a skill on the road', () => {
  const party = [hero(content, 'rowan', 3, { hp: 5, mp: 5 }), hero(content, 'wren', 1, { hp: 5 })];
  const state = makeState(content, { party });
  const cast = (from: GameState, skillId: string, user = 0, target = 1) =>
    perform(content, from, { type: 'useSkill', user, skillId, target });

  it('heals someone and costs magic', () => {
    const { state: after, events } = cast(state, 'mend');
    expect(after.party.map(({ hp, mp }) => [hp, mp])).toEqual([
      [5, 3],
      [18, 0],
    ]);
    expect(events.map(({ type }) => type)).toEqual(['healed']);
  });

  it('heals whoever uses it if that is what it does', () => {
    expect(cast(state, 'breather').state.party.map(({ hp }) => hp)).toEqual([10, 5]);
  });

  it('costs nothing when it would do nothing', () => {
    const fine = { ...state, party: [party[0] as never, newHero(content, 'wren')] };
    expect(cast(fine, 'mend')).toEqual({ state: fine, events: [{ type: 'hadNoEffect' }] });
  });

  it.each([
    ['a skill for battles', 'smash', 0, 1],
    ['a skill that is not known', 'choir', 0, 1],
    ['nobody to use it', 'mend', 5, 1],
    ['nobody to use it on', 'mend', 0, 5],
  ] as const)('is refused: %s', (_what, skillId, user, target) => {
    expect(cast(state, skillId, user, target)).toEqual({ state, events: [] });
  });

  it('is refused without magic, by the fallen, and during a talk', () => {
    const [rowan, wren] = party as [never, never];
    const tired = { ...state, party: [{ ...(rowan as object), mp: 1 } as never, wren] };
    const fallen = { ...state, party: [{ ...(rowan as object), hp: 0 } as never, wren] };
    const talking = startScript(content, state, 'opening').state;
    for (const one of [tired, fallen, talking]) {
      expect(cast(one, 'mend')).toEqual({ state: one, events: [] });
    }
  });
});

describe('changing gear', () => {
  const state = makeState(content, {
    armoury: [{ itemId: 'sword' }, { itemId: 'vest' }, { itemId: 'bow' }],
  });
  const equip = (from: GameState, slot: Extract<Command, { type: 'equip' }>['slot'], piece: number | null, who = 0) =>
    perform(content, from, { type: 'equip', hero: who, slot, piece });

  it('swaps the old piece for the new one', () => {
    const { state: after, events } = equip(state, 'weapon', 0);
    expect(after.party[0]?.gear.weapon).toEqual({ itemId: 'sword' });
    expect(after.armoury.map(({ itemId }) => itemId)).toEqual(['vest', 'bow', 'hammer']);
    expect(events).toEqual([{ type: 'equipped', index: 0, slot: 'weapon', itemId: 'sword' }]);
  });

  it('can leave a slot empty, and takes back the health that came with it', () => {
    const strong = equip(state, 'armour', 1).state;
    const rested = { ...strong, party: strong.party.map((one) => ({ ...one, hp: 50 })) };
    const bare = equip(rested, 'armour', null);
    expect(bare.state.party[0]).toMatchObject({ hp: 40, gear: { armour: null } });
    expect(bare.events[0]).toMatchObject({ itemId: null });
    expect(equip(bare.state, 'armour', null)).toEqual({ state: bare.state, events: [] });
  });

  it('changes nothing about the others', () => {
    const party = [newHero(content, 'rowan'), newHero(content, 'wren')];
    const { state: after } = equip({ ...state, party }, 'weapon', 2, 1);
    expect(after.party[0]).toBe(party[0]);
    expect(after.party[1]?.gear.weapon).toEqual({ itemId: 'bow' });
  });

  it('refuses the wrong slot, the wrong hero and pieces that are not there', () => {
    const talking = startScript(content, state, 'opening').state;
    expect(equip(state, 'weapon', 1).events).toEqual([]);
    expect(equip(state, 'weapon', 2).events).toEqual([]);
    expect(equip(state, 'weapon', 9).events).toEqual([]);
    expect(equip(state, 'weapon', 0, 4).events).toEqual([]);
    expect(equip(talking, 'weapon', 0).events).toEqual([]);
    expect(eventsOf(equip(state, 'charm', null).events, 'equipped')).toEqual([]);
    const bow = content.items['bow'];
    expect(bow?.kind === 'gear' && canWear(newHero(content, 'wren'), bow)).toBe(true);
  });
});
