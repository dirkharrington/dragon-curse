import { describe, expect, it } from 'vitest';

import { errandFor, findWay, nearestErrand } from '../../../tools/play/way';
import { parseScripts } from '../../../tools/content/scripts';
import { makeContent, makeState } from '../../helpers/world';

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
loop:
  - warp: [field, 0, 0, down]
`;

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
    const [field, spot] = [content.maps['field'], { x: 3, y: 1, when: [] }];
    const withGate = (script: string) =>
      makeContent({
        maps: { ...content.maps, field: { ...field, spots: [{ ...spot, id: 'gate', on: 'touch', script }] } } as never,
        scripts: { ...content.scripts, ...parseScripts('gate.yaml', GATES) },
      });
    const toShed = (script: string) => findWay(withGate(script), state, ({ mapId }) => mapId === 'shed');
    expect(toShed('gate')).toEqual(['right']);
    expect(toShed('moody-gate')).toHaveLength(4);
    expect(toShed('loop')).toHaveLength(4);
    expect(toShed('look')).toHaveLength(4);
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
  it('leads to people', () => {
    expect(errandFor(content, state, 'child')).toEqual({ way: ['up', 'left', 'left'], facing: 'down' });
    expect(errandFor(content, state, 'smith')).toEqual({ way: ['up', 'right'], facing: 'right' });
  });

  it('leads to things that can be searched, and onto things that happen by themselves', () => {
    expect(errandFor(content, state, 'stump')).toEqual({ way: ['down'], facing: 'right' });
    expect(errandFor(content, state, 'trap').facing).toBeNull();
  });

  it('knows who is not there at the moment', () => {
    const later = makeState(content, { flags: { 'child-left': true } });
    expect(() => errandFor(content, later, 'child')).toThrow('no way to "child" from field 2,1');
    expect(errandFor(content, later, 'under-tree').facing).not.toBeNull();
  });
});
