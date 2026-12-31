import { describe, expect, it } from 'vitest';

import { moveSparks, newSparks, type Spark } from '../../../src/game/presenters/sparks';

const at = (seconds: number, count = 24): readonly Spark[] => {
  const sparks = newSparks(count);
  moveSparks(sparks, seconds);
  return sparks;
};

const far = ({ x, y }: Spark): number => Math.hypot(x, y);

describe('sparks', () => {
  it('are nowhere before they fly, and all gone after a while', () => {
    expect(at(0).some(({ isLit }) => isLit)).toBe(false);
    expect(at(0.1).every(({ isLit }) => isLit)).toBe(true);
    expect(at(1).filter(({ isLit }) => isLit).length).toBeLessThan(24);
    expect(at(2).some(({ isLit }) => isLit)).toBe(false);
  });

  it('fly in all directions, some of them faster', () => {
    const sparks = at(0.2);
    expect(new Set(sparks.map(({ x, y }) => `${Math.sign(x)} ${Math.sign(y)}`)).size).toBeGreaterThanOrEqual(4);
    const ways = sparks.map(far);
    expect(Math.min(...ways)).toBeGreaterThan(5);
    expect(Math.max(...ways)).toBeGreaterThan(Math.min(...ways) * 1.5);
    expect(Math.max(...ways)).toBeLessThan(60);
  });

  it('slow down and fall', () => {
    const [soon, later, last] = [0.1, 0.6, 1.1].map((seconds) => at(seconds));
    const height = (sparks: readonly Spark[] = []): number => sparks.reduce((sum, { y }) => sum + y, 0) / sparks.length;
    expect(height(later)).toBeGreaterThan(height(soon) + 5);
    expect(height(last) - height(later)).toBeGreaterThan(height(later) - height(soon));
  });

  it('stand on whole pixels and get smaller', () => {
    const [soon, later] = [at(0.1), at(0.9)];
    for (const { x, y } of soon) {
      expect([x, y]).toEqual([Math.round(x), Math.round(y)]);
    }
    const large = (sparks: readonly Spark[]): number => sparks.filter(({ size }) => size === 2).length;
    expect(large(soon)).toBeGreaterThan(0);
    expect(large(later)).toBeLessThan(large(soon));
  });

  it('are the same ones in every frame', () => {
    const sparks = newSparks(60);
    const [first] = sparks;
    moveSparks(sparks, 1);
    moveSparks(sparks, 0.3);
    expect(sparks).toEqual(at(0.3, 60));
    expect(sparks[0]).toBe(first);
  });
});
