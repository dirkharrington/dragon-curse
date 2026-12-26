import { describe, expect, it } from 'vitest';

import { errandFor, findWay, nearestErrand } from '../../../tools/play/way';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const state = makeState(content);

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
