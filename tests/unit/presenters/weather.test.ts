import { describe, expect, it } from 'vitest';

import { VIEW } from '../../../src/game/presenters/view';
import { moveFlakes, newFlakes, type Flake } from '../../../src/game/presenters/weather';

const SPEED = { fall: 20, drift: 10 };
const HERE = { x: 0, y: 0 };

const flakesAt = (seconds: number, speed: typeof SPEED, scroll: typeof HERE): readonly Flake[] => {
  const flakes = newFlakes();
  moveFlakes(flakes, seconds, speed, scroll);
  return flakes;
};

describe('what falls from the sky', () => {
  it('is always somewhere on the screen', () => {
    for (const [seconds, x, y] of [[0, 0, 0], [1.3, -40, 900], [5000, 333, -7]] as const) {
      const flakes = flakesAt(seconds, SPEED, { x, y });
      expect(flakes.length).toBeGreaterThan(40);
      for (const flake of flakes) {
        expect(flake.x).toBeGreaterThanOrEqual(0);
        expect(flake.x).toBeLessThan(VIEW.width);
        expect(flake.y).toBeGreaterThanOrEqual(0);
        expect(flake.y).toBeLessThan(VIEW.height);
        expect(flake.shade).toBeLessThan(1);
      }
    }
  });

  it('falls and drifts, some of it faster', () => {
    const [before, after] = [flakesAt(0, SPEED, HERE), flakesAt(1, SPEED, HERE)];
    const falls = before.map(({ y }, index) => ((after[index]?.y as number) - y + VIEW.height) % VIEW.height);
    expect(Math.min(...falls)).toBeGreaterThanOrEqual(19);
    expect(Math.max(...falls)).toBeGreaterThan(30);
    expect(Math.max(...falls)).toBeLessThan(40);
  });

  it('stays where it is in the world when somebody walks past', () => {
    const [before, after] = [flakesAt(2, SPEED, HERE), flakesAt(2, SPEED, { x: 5, y: 0 })];
    before.forEach(({ x, y }, index) => {
      expect(after[index]).toMatchObject({ x: (x - 5 + VIEW.width) % VIEW.width, y });
    });
  });

  it('is where it would be if nobody had looked before', () => {
    const flakes = newFlakes();
    moveFlakes(flakes, 7, SPEED, { x: 80, y: 12 });
    moveFlakes(flakes, 2, SPEED, HERE);
    expect(flakes).toEqual(flakesAt(2, SPEED, HERE));
  });

  it('is spread over the whole screen', () => {
    const quarters = new Set(
      flakesAt(0, SPEED, HERE).map(({ x, y }) => `${Math.floor((x * 4) / VIEW.width)} ${Math.floor((y * 4) / VIEW.height)}`),
    );
    expect(quarters.size).toBe(16);
  });
});
