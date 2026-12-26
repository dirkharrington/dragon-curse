import { describe, expect, it } from 'vitest';

import { createRng, Dice } from '../../../src/core/rng/rng';

describe('Dice', () => {
  it('rolls the same numbers for the same seed', () => {
    const roll = (seed: number): number[] => {
      const dice = new Dice(createRng(seed));
      return Array.from({ length: 5 }, () => dice.int('battle', 1, 100));
    };
    expect(roll(7)).toEqual(roll(7));
    expect(roll(7)).not.toEqual(roll(8));
  });

  it('keeps the streams apart', () => {
    const alone = new Dice(createRng(7));
    const mixed = new Dice(createRng(7));
    mixed.fraction('encounter');
    mixed.fraction('loot');
    expect(mixed.fraction('battle')).toBe(alone.fraction('battle'));
  });

  it('goes on from a stored state without changing it', () => {
    const start = createRng(7);
    const copy = { ...start };
    const dice = new Dice(start);
    dice.fraction('loot');
    const next = new Dice(dice.state).fraction('loot');
    expect(dice.fraction('loot')).toBe(next);
    expect(start).toEqual(copy);
  });

  it('includes both ends of a range', () => {
    const dice = new Dice(createRng(1));
    const seen = new Set(Array.from({ length: 200 }, () => dice.int('loot', 1, 3)));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });

  it.each([
    [2, 1],
    [0.5, 2],
    [1, 2.5],
  ])('refuses to roll from %d to %d', (min, max) => {
    expect(() => new Dice(createRng(1)).int('loot', min, max)).toThrow(RangeError);
  });

  it('never and always happens at 0 and 1', () => {
    const dice = new Dice(createRng(1));
    for (let index = 0; index < 100; index += 1) {
      expect(dice.chance('battle', 0)).toBe(false);
      expect(dice.chance('battle', 1)).toBe(true);
    }
  });

  it('picks from a list, but not from an empty one', () => {
    const dice = new Dice(createRng(1));
    expect(['a', 'b']).toContain(dice.pick('loot', ['a', 'b']));
    expect(() => dice.pick('loot', [])).toThrow('empty list');
  });
});
