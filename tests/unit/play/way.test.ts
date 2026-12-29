import { describe, expect, it } from 'vitest';

import * as fc from 'fast-check';

import { perform } from '../../../src/core/engine';
import { DIRECTIONS } from '../../../src/core/world/direction';
import { errandFor, findWay, mapsWith, nearestErrand, switchTowards } from '../../../tools/play/way';
import { parseScripts } from '../../../tools/content/scripts';
import { map, makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const state = makeState(content);

const GATES = `
gate:
  - if: '!greeted'
    then:
      - Off you go.
      - set: greeted
  - warp: [shed, 1, 1, down]
moody-gate:
  - if: greeted
    then: [Not today.]
    else:
      - warp: [shed, 1, 1, down]
toll-gate:
  - pay: 5
    then:
      - warp: [shed, 1, 1, down]
    else: [Next time.]
loop:
  - warp: [field, 0, 0, down]
`;

/** The field with something next to the hero that happens to whoever steps on it. */
const withGate = (script: string) =>
  makeContent({
    maps: {
      ...content.maps,
      field: {
        ...content.maps['field'],
        spots: [{ x: 3, y: 1, when: [], id: 'gate', on: 'touch', script }],
      },
    } as never,
    scripts: { ...content.scripts, ...parseScripts('gate.yaml', GATES) },
  });

describe('findWay', () => {
  it('finds the shortest way, and none to where nobody can go', () => {
    expect(findWay(content, state, ({ x, y }) => x === 4 && y === 0)).toBeNull();
    expect(findWay(content, state, ({ x, y }) => x === 3 && y === 0)).toHaveLength(2);
    expect(findWay(content, state, ({ x, y }) => x === 2 && y === 1)).toEqual([]);
  });

  it('leads through doors', () => {
    const way = findWay(content, state, ({ mapId, x, y }) => mapId === 'shed' && x === 1 && y === 1);
    expect(way).toEqual(['down', 'down', 'left', 'left']);
  });

  it('knows which steps carry somebody off, but only if they always do', () => {
    const toShed = (script: string) => findWay(withGate(script), state, ({ mapId }) => mapId === 'shed');
    expect(toShed('gate')).toEqual(['right']);
    expect(toShed('moody-gate')).toEqual(['right']);
    const greeted = makeState(content, { flags: { greeted: true } });
    expect(findWay(withGate('moody-gate'), greeted, ({ mapId }) => mapId === 'shed')).toHaveLength(4);
    expect(toShed('toll-gate')).toHaveLength(4);
    expect(toShed('loop')).toHaveLength(4);
    expect(toShed('look')).toHaveLength(4);
    // Nobody can stand on a square that carries them off, wherever that is.
    const onto = (script: string) => findWay(withGate(script), state, ({ x, y }) => x === 3 && y === 1);
    expect(onto('look')).toEqual(['right']);
    expect(onto('loop')).toBeNull();
  });
});

describe('on ice', () => {
  const pondWith = (ground: readonly string[]) =>
    makeContent({
      maps: {
        ...content.maps,
        pond: map(`
id: pond
name: Pond
music: calm
ground: |2
${ground.map((row) => `  ${row}`).join('\n')}
place:
  - { prop: oak, at: [2, 2], when: '!open' }
exits:
  - { at: [5, 5], to: [field, 2, 1, up] }
spots:
  - { id: crack, at: [4, 1], on: touch, script: look, when: '!found' }
`),
      },
    });

  it('slides wherever the hero would', async () => {
    const row = fc.string({ unit: fc.constantFrom(',', '-', '-', '-', '~'), minLength: 6, maxLength: 6 });
    const flags = fc.record({ open: fc.boolean(), found: fc.boolean() });
    await fc.assert(
      fc.property(fc.array(row, { minLength: 6, maxLength: 6 }), flags, (ground, { open, found }) => {
        const world = pondWith(ground);
        const set = { ...(open ? { open: true as const } : {}), ...(found ? { found: true as const } : {}) };
        for (let square = 0; square < 36; square += 1) {
          const at = { mapId: 'pond', x: square % 6, y: Math.floor(square / 6) };
          if (ground[at.y]?.[at.x] === '~') {
            continue;
          }
          const here = makeState(world, { position: { ...at, facing: 'down' }, flags: set });
          for (const direction of DIRECTIONS) {
            const { position } = perform(world, here, { type: 'move', direction }).state;
            const way = findWay(
              world,
              here,
              ({ mapId, x, y }) => mapId === position.mapId && x === position.x && y === position.y,
            );
            expect(way?.length).toBeLessThanOrEqual(1);
          }
        }
      }),
      { numRuns: 60 },
    );
  });

  it('pushes off from where it helps', () => {
    const world = pondWith([',-----', '------', '------', '------', '------', ',-----']);
    const start = makeState(world, { position: { mapId: 'pond', x: 0, y: 0, facing: 'down' }, flags: { found: true } });
    const way = findWay(world, start, ({ mapId }) => mapId === 'field');
    expect(way).toEqual(['down', 'right']);
    // The crack is in the way until it has been looked at.
    const before = { ...start, position: { ...start.position, y: 1 }, flags: {} };
    expect(findWay(world, before, ({ x, y }) => x === 4 && y === 1)).toEqual(['right']);
    expect(findWay(world, { ...before, flags: { found: true } }, ({ x, y }) => x === 4 && y === 1)).toBeNull();
  });
});

describe('nearestErrand', () => {
  it('picks what is closest, and leaves out what cannot be reached', () => {
    expect(nearestErrand(content, state, ['child', 'stump', 'nobody'])).toEqual({
      way: ['down'],
      facing: 'right',
    });
    expect(nearestErrand(content, state, ['nobody'])).toBeNull();
  });
});

describe('errandFor', () => {
  it('knows on which maps somebody is, and that nobody is anywhere who does not exist', () => {
    expect(mapsWith(content, ['child', 'nobody at all'])).toEqual(['field']);
  });

  it('leads to people', () => {
    expect(errandFor(content, state, 'child')).toEqual({ way: ['up', 'left', 'left'], facing: 'down' });
    expect(errandFor(content, state, 'smith')).toEqual({ way: ['up', 'right'], facing: 'right' });
  });

  it('leads to things that can be searched, and onto things that happen by themselves', () => {
    expect(errandFor(content, state, 'stump')).toEqual({ way: ['down'], facing: 'right' });
    expect(errandFor(content, state, 'trap').facing).toBeNull();
    // Even if nobody can stay there.
    expect(errandFor(withGate('loop'), state, 'gate')).toEqual({ way: ['right'], facing: null });
    // Whoever stands there already has to come back to it.
    const there = { ...state, position: { ...state.position, x: 3 } };
    expect(errandFor(withGate('look'), there, 'gate').way).toHaveLength(2);
  });

  it('knows who is not there at the moment', () => {
    const later = makeState(content, { flags: { 'child-left': true } });
    expect(() => errandFor(content, later, 'child')).toThrow('no way to "child" from field 2,1');
    expect(errandFor(content, later, 'under-tree').facing).not.toBeNull();
  });
});

describe('switchTowards', () => {
  /** A quay with two gates of which only one is ever open, two levers, and a boat. */
  const QUAY = `
id: field
name: Quay
music: calm
ground: |2
  ,,,,,,
  ~~~~~~
place:
  - { prop: oak, at: [2, 0], when: '!open' }
  - { prop: oak, at: [4, 0], when: open }
spots:
  - { id: lever, at: [0, 1], on: search, script: lever }
  - { id: far-lever, at: [3, 1], on: search, script: lever }
  - { id: ambush, at: [1, 1], on: search, script: ambush }
  - { id: boat, at: [5, 1], on: search, script: boat }
`;
  const LEVERS = `
lever:
  - ask: Pull it?
    options:
      - label: Yes
        then:
          - It creaks.
          - if: open
            then: [{ clear: open }]
            else: [{ set: open }]
      - { label: No, then: [Better not.] }
boat:
  - warp: [shed, 1, 1, down]
ambush:
  - battle: [Rat]
    background: cellar
  - warp: [shed, 1, 1, down]
`;
  const quay = makeContent({
    maps: { ...content.maps, field: map(QUAY) },
    scripts: { ...content.scripts, ...parseScripts('levers.yaml', LEVERS) },
  });
  const start = makeState(quay, { position: { mapId: 'field', x: 0, y: 0, facing: 'down' } });
  const canReach = (isGoal: Parameters<typeof findWay>[2]) => (at: typeof start) =>
    findWay(quay, at, isGoal) !== null;

  it('finds what opens the way, over as many of them as it takes', () => {
    const lever = { way: [], facing: 'down' };
    expect(switchTowards(quay, start, canReach(({ x }) => x === 3))).toEqual(lever);
    // The gate behind the first one is only open while the first one is shut.
    expect(switchTowards(quay, start, canReach(({ x }) => x === 5))).toEqual(lever);
    // And then there is a boat. Nobody would start a fight for the sake of a way.
    expect(switchTowards(quay, start, canReach(({ mapId }) => mapId === 'shed'))).toEqual(lever);
  });

  it('says so when nothing helps', () => {
    expect(switchTowards(quay, start, () => false)).toBeNull();
    expect(switchTowards(content, state, () => false)).toBeNull();
  });

  it('remembers that nothing helps, until somebody pulls a lever or cannot go back', () => {
    let tries = 0;
    const isOpen = (): boolean => {
      tries += 1;
      return false;
    };
    const triesFrom = (x: number, y: number, flags: typeof start.flags = {}, mapId = 'field'): number => {
      tries = 0;
      const at = { ...start, flags, position: { mapId, x, y, facing: 'down' as const } };
      expect(switchTowards(quay, at, isOpen)).toBeNull();
      return tries;
    };
    expect(triesFrom(0, 0)).toBeGreaterThan(0);
    expect(triesFrom(1, 0)).toBe(0);
    expect(triesFrom(1, 0, { open: true })).toBeGreaterThan(0);
    expect(triesFrom(0, 0, { open: true })).toBe(0);
    // From the other side of the gate, nobody knows yet.
    expect(triesFrom(5, 0, { open: true })).toBeGreaterThan(0);
  });

  it('stops looking some time, however many levers there are', () => {
    const names = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
    const levers = names.map((name) => `${name}: [{ if: ${name}, then: [{ clear: ${name} }], else: [{ set: ${name} }] }]`);
    const spots = names.map((id, x) => ({ x: x % 6, y: 1, when: [], id, on: 'search', script: id }));
    const maze = {
      ...quay,
      maps: { ...quay.maps, field: { ...quay.maps['field'], props: [], spots } as never },
      scripts: { ...quay.scripts, ...parseScripts('maze.yaml', levers.join('\n')) },
    };
    let tries = 0;
    const isOpen = (): boolean => {
      tries += 1;
      return false;
    };
    expect(switchTowards(maze, start, isOpen)).toBeNull();
    expect(tries).toBeGreaterThan(36);
    // Eight levers can stand in 256 ways.
    expect(tries).toBeLessThan(200);
  });
});
