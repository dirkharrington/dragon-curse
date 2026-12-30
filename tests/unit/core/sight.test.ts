import { describe, expect, it } from 'vitest';

import { beginGame, perform } from '../../../src/core/engine';
import type { GameState } from '../../../src/core/state/state';
import type { Point } from '../../../src/core/world/direction';
import type { WorldMap } from '../../../src/core/world/map';
import { fitsSight, isSeen, lookAround } from '../../../src/core/world/sight';
import { makeContent, makeState, map } from '../../helpers/world';

/** A meadow of any size. */
const meadow = (width: number, height: number, more = ''): WorldMap =>
  map(`
id: meadow
name: Meadow
music: calm
ground: |2
${`  ${','.repeat(width)}\n`.repeat(height)}${more}`);

const wide = meadow(60, 41);

/** The squares that count as seen, as the first and the last column and row. */
const rangeOf = (place: WorldMap, sight: string | undefined): readonly number[] => {
  const seen: Point[] = [];
  for (let y = 0; y < place.height; y += 1) {
    for (let x = 0; x < place.width; x += 1) {
      if (isSeen(place, sight, { x, y })) seen.push({ x, y });
    }
  }
  const [xs, ys] = [seen.map(({ x }) => x), seen.map(({ y }) => y)];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // There are no holes in what is seen from one place.
  expect(seen).toHaveLength((right - left + 1) * (bottom - top + 1));
  return [left, right, top, bottom];
};

describe('what can be seen', () => {
  it('is nothing before anybody has been there', () => {
    expect(isSeen(wide, undefined, { x: 0, y: 0 })).toBe(false);
  });

  it.each<[string, Point, readonly number[]]>([
    ['in the middle', { x: 30, y: 20 }, [20, 41, 14, 25]],
    ['one square further', { x: 31, y: 21 }, [20, 41, 16, 27]],
    ['in the first corner', { x: 0, y: 0 }, [0, 23, 0, 11]],
    ['in the last corner', { x: 59, y: 40 }, [36, 59, 28, 40]],
  ])('is as much as fits on the screen %s, in whole blocks', (_where, at, range) => {
    expect(rangeOf(wide, lookAround(wide, undefined, at))).toEqual(range);
  });

  it.each([
    [5, 4],
    [24, 13],
    [1, 1],
  ])('is all of a place that fits on the screen, such as %i by %i', (width, height) => {
    const room = meadow(width, height);
    expect(rangeOf(room, lookAround(room, undefined, { x: 0, y: 0 }))).toEqual([0, width - 1, 0, height - 1]);
  });

  it('is never forgotten, and is the very same text when nothing is new', () => {
    const first = lookAround(wide, undefined, { x: 0, y: 0 });
    const second = lookAround(wide, first, { x: 59, y: 40 });
    expect(isSeen(wide, second, { x: 0, y: 0 })).toBe(true);
    expect(isSeen(wide, second, { x: 59, y: 40 })).toBe(true);
    expect(isSeen(wide, second, { x: 30, y: 0 })).toBe(false);
    expect(lookAround(wide, second, { x: 0, y: 0 })).toBe(second);
  });

  it('is short', () => {
    const steps = Array.from({ length: 60 * 41 }, (_, index) => ({ x: index % 60, y: Math.floor(index / 60) }));
    const all = steps.reduce<string | undefined>((sight, at) => lookAround(wide, sight, at), undefined);
    expect(rangeOf(wide, all)).toEqual([0, 59, 0, 40]);
    // 30 by 21 blocks, 6 of them in a letter.
    expect(all).toMatch(/^60x41:[\w-]{105}$/);
  });

  it('never changes how it is written, because saves carry it', () => {
    expect(lookAround(meadow(5, 4), undefined, { x: 0, y: 0 })).toBe('5x4:_');
    expect(lookAround(meadow(30, 4), undefined, { x: 0, y: 0 })).toBe('30x4:__4_H');
  });
});

describe('what was seen of a place that has changed since', () => {
  const sight = lookAround(wide, undefined, { x: 0, y: 0 });

  it('does not fit any more', () => {
    expect(fitsSight(wide, sight)).toBe(true);
    expect(fitsSight(meadow(60, 42), sight)).toBe(false);
    expect(fitsSight(meadow(61, 41), sight)).toBe(false);
    expect(fitsSight(wide, sight.slice(0, -1))).toBe(false);
    expect(fitsSight(wide, `${sight.slice(0, -1)}!`)).toBe(false);
    expect(fitsSight(wide, 7)).toBe(false);
  });
});

describe('looking around while playing', () => {
  const content = makeContent();
  const walkRight = (state: GameState): GameState => perform(content, state, { type: 'move', direction: 'right' }).state;

  it('begins with the game', () => {
    const { seen, journey } = beginGame(content, 1).state;
    expect(Object.keys(seen)).toEqual(['field']);
    expect(journey).toBe(1);
  });

  it('goes along with every step', () => {
    const field = { ...meadow(40, 5), id: 'field' };
    const long = makeContent({ maps: { ...content.maps, field } });
    const start = makeState(long, { position: { mapId: 'field', x: 12, y: 2, facing: 'right' } });
    const at = { x: 26, y: 2 };
    let { state } = perform(long, start, { type: 'move', direction: 'right' });
    expect(isSeen(field, state.seen['field'], at)).toBe(false);
    for (let step = 0; step < 3; step += 1) {
      ({ state } = perform(long, state, { type: 'move', direction: 'right' }));
    }
    expect(isSeen(field, state.seen['field'], at)).toBe(true);
  });

  it('sees the place behind a door, and still knows the one before', () => {
    const before = makeState(content, { position: { mapId: 'field', x: 0, y: 2, facing: 'down' } });
    const { state } = perform(content, before, { type: 'move', direction: 'down' });
    expect(state.position.mapId).toBe('shed');
    expect(Object.keys(state.seen)).toEqual(['field', 'shed']);
  });

  it('sees everything it slides past', () => {
    const ice = map(`
id: field
name: Ice
music: calm
ground: |2
  ,${'-'.repeat(70)},
`);
    const icy = makeContent({ maps: { ...content.maps, field: ice } });
    const start = makeState(icy, { position: { mapId: 'field', x: 0, y: 0, facing: 'right' } });
    const { state } = perform(icy, start, { type: 'move', direction: 'right' });
    expect(state.position.x).toBe(71);
    expect(rangeOf(ice, state.seen['field'])).toEqual([0, 71, 0, 0]);
  });

  it('leaves everything as it is when nobody moves', () => {
    const state = walkRight(makeState(content));
    expect(perform(content, state, { type: 'interact' }).state.seen).toBe(state.seen);
    // There and back again, there is nothing new.
    expect(walkRight(state).seen).toBe(state.seen);
  });
});
