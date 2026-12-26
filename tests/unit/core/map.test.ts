import { describe, expect, it } from 'vitest';

import { isInside, terrainAt } from '../../../src/core/world/map';
import { makeContent } from '../../helpers/world';

const { field } = makeContent().maps;
if (field === undefined) throw new Error('no field');

describe('the edge of a map', () => {
  // The field is 6 wide and 4 high.
  it.each([
    [0, 0, true],
    [5, 3, true],
    [0, 3, true],
    [5, 0, true],
    [-1, 0, false],
    [0, -1, false],
    [6, 0, false],
    [0, 4, false],
  ])('at %i, %i', (x, y, expected) => {
    expect(isInside(field, { x, y })).toBe(expected);
    expect(terrainAt(field, { x, y }) === null).toBe(!expected);
  });

  it('knows the ground of every square', () => {
    expect(terrainAt(field, { x: 3, y: 3 })).toBe('grass');
    expect(terrainAt(field, { x: 4, y: 3 })).toBe('water');
  });
});
