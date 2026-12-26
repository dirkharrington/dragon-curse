import { describe, expect, it } from 'vitest';

import { planGround, type TileSheet } from '../../../src/game/presenters/tiles';
import { parseMap } from '../../../tools/content/maps';

const SHEET: TileSheet = {
  grass: { kind: 'plain', first: 0, count: 4, frames: 1 },
  water: { kind: 'blob', first: 10, count: 47, frames: 2 },
  bridge: { kind: 'plain', first: 5, count: 1, frames: 1 },
  wall: { kind: 'wall', first: 200, count: 48, frames: 1 },
};

const plan = (...rows: string[]) => {
  const ground = rows.map((row) => `  ${row}`).join('\n');
  const terrains = { g: 'grass', w: 'water', b: 'bridge', '#': 'wall' };
  const text = `id: a\nname: A\nmusic: m\nground: |2\n${ground}\n`;
  return planGround(parseMap('t', text, { terrains, props: {} }), SHEET);
};

describe('planGround', () => {
  it('varies loose tiles', () => {
    const tiles = plan('gggggggg', 'gggggggg').rows.flat();
    expect(Math.max(...tiles)).toBeLessThan(4);
    expect(new Set(tiles).size).toBeGreaterThan(1);
  });

  it('fills shapes that go on beyond the map or under a bridge', () => {
    expect(plan('www').rows).toEqual([[56, 56, 56]]);
    expect(plan('wbw').rows).toEqual([[56, 5, 56]]);
  });

  it('gives water a shore', () => {
    const [, middle] = plan('ggg', 'gwg', 'ggg').rows;
    expect(middle?.[1]).toBe(10);
  });

  it('animates only what has several moments', () => {
    expect(plan('gw').animated).toEqual([{ x: 1, y: 0, tiles: [expect.any(Number), expect.any(Number)] }]);
    const [first, second] = plan('w').animated[0]?.tiles ?? [];
    expect((second ?? 0) - (first ?? 0)).toBe(47);
  });

  it('shows the front of a wall above the floor, and its top elsewhere', () => {
    const { rows } = plan('###', '###', 'ggg');
    expect(rows[1]).toEqual([200, 200, 200]);
    expect(rows[0]?.every((tile) => tile > 200)).toBe(true);
  });

  it('says when the sheet lacks a terrain', () => {
    const map = parseMap('t', 'id: a\nname: A\nmusic: m\nground: g', { terrains: { g: 'lava' }, props: {} });
    expect(() => planGround(map, SHEET)).toThrow('The tile sheet has no "lava"');
  });
});
