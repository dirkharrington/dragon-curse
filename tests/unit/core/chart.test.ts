import { describe, expect, it } from 'vitest';

import { stepsAhead } from '../../../src/core/script/ahead';
import type { GameState } from '../../../src/core/state/state';
import { knownPlaces, marksOn, placeOf, regionOf, type Region } from '../../../src/core/world/chart';
import { lookAround } from '../../../src/core/world/sight';
import { parseScripts } from '../../../tools/content/scripts';
import { makeContent, makeState, map } from '../../helpers/world';

const REGION: Region = {
  name: 'Here',
  about: 'A town.',
  places: ['town', 'moor', 'meadow'],
  inside: ['smithy', 'hut', 'after'],
  secret: ['cellar', 'vault'],
};

const room = (id: string, more = ''): string => `
id: ${id}
name: ${id}
music: calm
ground: |2
  ,,,
  ,,,
  ,,,
${more}`;

/** Too long to be seen from one end to the other. */
const TOWN = `
id: town
name: Town
music: calm
ground: |2
${`  ${','.repeat(40)}\n`.repeat(6)}
people:
  - { id: smith, sprite: brannoc, at: [2, 1], script: smith }
  - { id: host, sprite: brannoc, at: [4, 1], script: host }
  - { id: crier, sprite: brannoc, at: [6, 1], script: chat }
  - { id: pedlar, sprite: brannoc, at: [8, 1], script: pedlar, when: market }
  - { id: far, sprite: brannoc, at: [38, 1], script: pedlar }
exits:
  - { at: [0, 0], to: [smithy, 1, 1, up] }
  - { at: [9, 0], to: [hut, 1, 1, up] }
  - { at: [12, 0], to: [cellar, 1, 1, up] }
  - { at: [15, 5], to: [moor, 1, 1, up] }
  - { at: [17, 5], to: [moor, 1, 1, up] }
  - { at: [16, 5], to: [moor, 1, 1, up] }
  - { at: [20, 5], to: [moor, 1, 1, up] }
  - { at: [39, 5], to: [moor, 1, 1, up] }
  - { at: [21, 0], to: [meadow, 1, 1, up] }
props: |2
  .....................T..................
  ........................................
  ........................................
  ........................................
  ........................................
  ........................................
spots:
  - { id: stone-0, at: [10, 3], on: search, script: stone }
  - { id: stone-1, at: [11, 3], on: search, script: stone }
  - { id: bed, at: [13, 3], on: touch, script: stone }
  - { id: later, at: [14, 3], on: search, script: stone, when: market }
  - { id: road-0, at: [3, 5], on: touch, script: road }
  - { id: road-1, at: [4, 5], on: touch, script: road }
  - { id: maze, at: [6, 5], on: touch, script: maze }
  - { id: crack, at: [7, 5], on: search, script: crack }
  - { id: duel, at: [8, 5], on: touch, script: duel }
  - { id: end, at: [9, 5], on: touch, script: end }
  - { id: ferry, at: [11, 5], on: search, script: ferry, when: market }
`;

const content = makeContent({
  regions: [REGION],
  travel: [],
  scripts: parseScripts(
    'test.yaml',
    `
smith:
  - ask: Well?
    options:
      - { label: Work, then: [{ forge: open }] }
      - { label: Buy, then: [{ shop: stall }] }
host:
  - if: open
    then:
      - pay: 5
        then: [{ rest: everyone }, { shrine: here }]
        else: [Too poor.]
    else: [We are closed.]
chat: [Hello.]
pedlar: [{ shop: stall }]
stone: [{ rest: everyone }, { shrine: here }, { travel: open }]
road:
  - if: open
    then: [{ warp: [moor, 1, 1, up] }]
    else: [Not yet.]
maze: [{ warp: [town, 1, 1, up] }]
crack: [{ warp: [cellar, 1, 1, up] }]
duel: [{ battle: [Boss], background: cellar }, { warp: [moor, 1, 1, up] }]
end: [{ credits: roll }, { warp: [moor, 1, 1, up] }]
ferry: [{ warp: [meadow, 1, 1, up] }]
opening: [Hello.]
`,
  ),
  maps: {
    town: map(TOWN),
    moor: map(room('moor')),
    meadow: map(room('meadow')),
    smithy: map(
      room('smithy', 'people:\n  - { id: smith, sprite: brannoc, at: [0, 0], script: smith }\n  - { id: host, sprite: brannoc, at: [1, 0], script: host }\n'),
    ),
    hut: map(room('hut', 'exits:\n  - { at: [0, 0], to: [town, 1, 1, up] }\n')),
    after: map(room('after').replace('name: after', 'name: moor')),
    cellar: map(
      room('cellar', 'exits:\n  - { at: [0, 0], to: [vault, 1, 1, up] }\n  - { at: [2, 2], to: [town, 1, 1, up] }\n'),
    ),
    vault: map(room('vault')),
  },
  start: { mapId: 'town', x: 5, y: 3, facing: 'down' },
});

const town = content.maps['town'] as (typeof content.maps)[string];
/** Somebody who has looked around at one end of the town, and been to some places. */
const visitor = (changes: Partial<GameState> = {}, places: readonly string[] = []): GameState =>
  makeState(content, {
    ...changes,
    seen: {
      town: lookAround(town, undefined, { x: 5, y: 3 }),
      ...Object.fromEntries(places.map((id) => [id, '3x3:P'])),
    },
  });
const marks = (state: GameState, mapId = 'town') =>
  marksOn(content, state, mapId).map(({ offers, to, x, y }) => [
    to === undefined ? offers.join('+') : `to ${to}${offers.length === 0 ? '' : `: ${offers.join('+')}`}`,
    x,
    y,
  ]);

describe('what is marked on a map', () => {
  it('is what the party can get there, and then the ways out', () => {
    expect(marks(visitor())).toEqual([
      ['shrine', 10.5, 3],
      ['anvil+shop', 2, 1],
      ['to null', 0, 0],
      ['to null', 9, 0],
      ['to null', 16, 5],
      ['to null', 20, 5],
    ]);
  });

  it('goes by what people offer at this point of the story', () => {
    expect(marks(visitor({ flags: { open: true, market: true } })).slice(0, 5)).toEqual([
      ['shrine', 10.5, 3],
      ['shrine', 14, 3],
      ['inn', 4, 1],
      ['anvil+shop', 2, 1],
      ['shop', 8, 1],
    ]);
  });

  it('says where a way leads to those who have been there, and what there is in a house', () => {
    const state = visitor({}, ['smithy', 'hut', 'moor']);
    expect(marks(state).slice(2)).toEqual([
      ['to smithy: anvil+shop', 0, 0],
      ['to hut', 9, 0],
      ['to moor', 16, 5],
      ['to moor', 20, 5],
    ]);
    expect(marks({ ...state, flags: { open: true } })).toContainEqual(['to smithy: inn+anvil+shop', 0, 0]);
  });

  it('never is a way to a secret, or a way that is shut', () => {
    const words = JSON.stringify(marks(visitor({}, ['cellar', 'vault', 'meadow'])));
    expect(words).not.toContain('cellar');
    expect(words).not.toContain('meadow');
  });

  it('is a way as well where a script leads somewhere else, as soon as it does', () => {
    const ways = (flags: GameState['flags']) => marks(visitor({ flags })).filter(([name]) => String(name).startsWith('to'));
    expect(ways({})).not.toContainEqual(['to null', 3.5, 5]);
    expect(ways({ open: true })).toContainEqual(['to null', 3.5, 5]);
    expect(ways({ market: true })).toContainEqual(['to null', 11, 5]);
    // Neither a path that leads back to itself, nor a secret, nor a scene of the story.
    const squares = ways({ open: true, market: true }).flatMap(([, x, y]) => (y === 5 ? [x] : []));
    expect(squares).toEqual([16, 20, 3.5, 11]);
  });

  it('has a name if the same place has been seen on another day', () => {
    expect(marks(visitor({}, ['after']))).toContainEqual(['to moor', 16, 5]);
  });

  it('tells the door of a house from other ways', () => {
    const ways = marksOn(content, visitor(), 'town').filter(({ to }) => to !== undefined);
    expect(ways.map(({ isDoor }) => isDoor)).toEqual([true, true, false, false]);
  });

  it('is everything as usual for those who are in a secret place', () => {
    const cellar = { mapId: 'cellar', x: 1, y: 1, facing: 'up' } as const;
    const state = visitor({ position: cellar }, ['cellar']);
    expect(marks(state, 'cellar')).toEqual([
      ['to null', 0, 0],
      ['to town', 2, 2],
    ]);
  });

  it('is nothing where nobody has looked', () => {
    expect(marks(makeState(content, { seen: {} }))).toEqual([]);
    const everywhere = [0, 20, 39].reduce<string | undefined>((sight, x) => lookAround(town, sight, { x, y: 3 }), undefined);
    const state = makeState(content, { seen: { town: everywhere as string } });
    expect(marks(state)).toContainEqual(['shop', 38, 1]);
    expect(marks(state)).toContainEqual(['to null', 39, 5]);
  });

  it('has the name of the shop, if there is one right there', () => {
    const [stone, smith, door] = marksOn(content, visitor({}, ['smithy']), 'town');
    expect([stone, smith, door].map((mark) => mark?.shopId)).toEqual([undefined, 'stall', undefined]);
  });

  it('puts squares together that touch each other, in whatever order they come', () => {
    expect(marks(visitor()).filter(([, , y]) => y === 5)).toHaveLength(2);
  });
});

describe('regions', () => {
  it('know what belongs to them', () => {
    expect(regionOf(content, 'hut')).toBe(REGION);
    expect(regionOf(content, 'vault')).toBe(REGION);
    expect(regionOf(content, 'town')).toBe(REGION);
    expect(regionOf(content, 'moon')).toBeUndefined();
  });

  it('say which place a map is a part of', () => {
    expect(placeOf(content, 'town')).toBe('town');
    // A house is in its town, and the same place on another day is the same place.
    expect(placeOf(content, 'hut')).toBe('town');
    expect(placeOf(content, 'after')).toBe('moor');
    expect(placeOf(content, 'smithy')).toBeUndefined();
    expect(placeOf({ ...content, regions: [] }, 'town')).toBeUndefined();
  });

  it('list where the party has been, but neither houses nor secrets', () => {
    expect(knownPlaces(visitor({}, ['smithy', 'cellar', 'meadow']), REGION)).toEqual(['town', 'meadow']);
  });
});

describe('what a script can come to', () => {
  const opsAhead = (...[script, flags]: Parameters<typeof stepsAhead>) =>
    stepsAhead(script, flags).map(({ op }) => op);
  const { scripts } = content;
  const ahead = (id: string, flags = {}) => [...new Set(opsAhead(scripts[id] as (typeof scripts)[string], flags))].sort();

  it('goes by the story, and tries every answer', () => {
    expect(ahead('smith')).toEqual(['ask', 'forge', 'jump', 'shop']);
    expect(ahead('host')).toEqual(['say', 'unless']);
    expect(ahead('host', { open: true })).toEqual(['jump', 'pay', 'rest', 'say', 'shrine', 'unless']);
  });

  it('leaves out answers that are not on offer', () => {
    const options = [
      { label: 'Yes', target: 1, when: [{ flag: 'rich', isSet: true }] },
      { label: 'No', target: 2 },
    ];
    const script = [{ op: 'ask', speaker: null, text: '', options }, { op: 'forge' }] as const;
    expect(opsAhead(script, {})).toEqual(['ask']);
    expect(opsAhead(script, { rich: true })).toEqual(['ask', 'forge']);
  });

  it('comes to an end when a script goes round in circles', () => {
    expect(opsAhead([{ op: 'rest' }, { op: 'jump', target: 0 }], {})).toEqual(['rest', 'jump']);
  });

  it('counts with those who have nothing to give', () => {
    const script = [{ op: 'take', itemId: 'relic', count: 1, target: 3 }, { op: 'forge' }, { op: 'jump', target: 4 }, { op: 'rest' }] as const;
    expect([...opsAhead(script, {})].sort()).toEqual(['forge', 'jump', 'rest', 'take']);
  });
});
