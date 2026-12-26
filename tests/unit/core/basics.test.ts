import { describe, expect, it } from 'vitest';

import { addToBag, countOf, takeFromBag, type Potion } from '../../../src/core/items/bag';
import { cuesBetween, type Song } from '../../../src/core/music/song';
import { meets, withFlag } from '../../../src/core/state/conditions';
import { lookup } from '../../../src/core/state/lookup';
import { BLOB_MASKS, blobIndex, neighbourMask, variantAt } from '../../../src/core/world/autotile';
import { DIRECTIONS, directionTo, opposite, stepFrom } from '../../../src/core/world/direction';

describe('bag', () => {
  const potion: Potion = {
    id: 'potion',
    kind: 'potion',
    name: 'Potion',
    description: '',
    price: 1,
    limit: 3,
    target: 'one-ally',
    effects: [],
  };

  it('counts what is in it', () => {
    expect(countOf({}, 'potion')).toBe(0);
    expect(countOf({ potion: 2 }, 'potion')).toBe(2);
  });

  it('takes items up to their limit', () => {
    expect(addToBag({ potion: 1 }, potion, 2)).toEqual({ potion: 3 });
    expect(addToBag({ potion: 2 }, potion, 2)).toBeNull();
  });

  it.each([0, -1, 1.5])('refuses to add %d', (count) => {
    expect(() => addToBag({}, potion, count)).toThrow('Cannot add');
    expect(() => takeFromBag({ potion: 2 }, 'potion', count)).toThrow('Cannot take');
  });

  it('gives items back and forgets the ones that are used up', () => {
    expect(takeFromBag({ potion: 3, egg: 1 }, 'potion', 2)).toEqual({ potion: 1, egg: 1 });
    expect(takeFromBag({ potion: 3, egg: 1 }, 'potion', 3)).toEqual({ egg: 1 });
    expect(takeFromBag({}, 'potion', 1)).toBeNull();
  });
});

describe('conditions', () => {
  it('always meets an empty list', () => {
    expect(meets({}, [])).toBe(true);
  });

  it('needs every flag to be as asked', () => {
    const conditions = [
      { flag: 'a', isSet: true },
      { flag: 'b', isSet: false },
    ];
    expect(meets({ a: true }, conditions)).toBe(true);
    expect(meets({ a: true, b: true }, conditions)).toBe(false);
    expect(meets({}, conditions)).toBe(false);
  });

  it('sets and clears flags without changing the old ones', () => {
    const before = { a: true } as const;
    expect(withFlag(before, 'b', true)).toEqual({ a: true, b: true });
    expect(withFlag(before, 'a', false)).toEqual({});
    expect(before).toEqual({ a: true });
  });
});

describe('lookup', () => {
  it('says what is missing', () => {
    expect(lookup({ a: 1 }, 'a', 'thing')).toBe(1);
    expect(() => lookup({ a: 1 }, 'b', 'thing')).toThrow('There is no thing called "b"');
  });

  it('is not fooled by names every object has', () => {
    expect(() => lookup({}, 'toString', 'thing')).toThrow('There is no thing');
  });
});

describe('directions', () => {
  it('steps back to where it came from', () => {
    for (const direction of DIRECTIONS) {
      const there = stepFrom({ x: 3, y: 3 }, direction);
      expect(there).not.toEqual({ x: 3, y: 3 });
      expect(stepFrom(there, opposite(direction))).toEqual({ x: 3, y: 3 });
      expect(directionTo({ x: 3, y: 3 }, there)).toBe(direction);
    }
  });
});

describe('autotile', () => {
  it('knows 47 surroundings', () => {
    expect(BLOB_MASKS).toHaveLength(47);
    expect(blobIndex(0)).toBe(0);
    expect(blobIndex(255)).toBe(46);
  });

  it('ignores a corner that touches no matching side', () => {
    const onlyCorner = neighbourMask({ x: 0, y: 0 }, ({ x, y }) => x === 1 && y === -1);
    expect(onlyCorner).toBe(2);
    expect(blobIndex(onlyCorner)).toBe(blobIndex(0));
  });

  it('gives a square the same variant every time', () => {
    const seen = new Set<number>();
    for (let x = 0; x < 50; x += 1) {
      const variant = variantAt({ x, y: 4 }, 4);
      expect(variantAt({ x, y: 4 }, 4)).toBe(variant);
      seen.add(variant);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });
});

describe('cuesBetween', () => {
  const note = (at: number): Song['voices'][number]['notes'][number] => ({ at, seconds: 0.5, pitch: 440 });
  const song = (loop: boolean): Song => ({
    loop,
    seconds: 2,
    voices: [{ wave: 'soft', volume: 0.5, notes: [note(0), note(1)] }],
  });
  const times = (loop: boolean, from: number, to: number): number[] =>
    cuesBetween(song(loop), from, to).map(({ at }) => at);

  it('leaves out the end of the span', () => {
    expect(times(false, 0, 1)).toEqual([0]);
    expect(times(false, 1, 9)).toEqual([1]);
  });

  it('goes round and round when it loops', () => {
    expect(times(true, 1.5, 5.5)).toEqual([2, 3, 4, 5]);
  });

  it('says how to play each note', () => {
    expect(cuesBetween(song(false), 0, 0.1)).toEqual([
      { at: 0, seconds: 0.5, pitch: 440, wave: 'soft', volume: 0.5 },
    ]);
  });
});
