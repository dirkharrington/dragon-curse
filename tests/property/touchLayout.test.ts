import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  areApart,
  drop,
  HOLDS,
  holdOf,
  measure,
  readPlaces,
  settle,
  TOUCH_GROUPS,
  TOUCH_SIDES,
  TOUCH_SIZES,
  type Box,
  type Room,
  type TouchBoxes,
  type TouchPlaces,
  type TouchScreen,
  type TouchSide,
  type TouchSize,
} from '../../src/platform/input/touchLayout';

/** Every phone and tablet, held either way. */
const screens = fc
  .tuple(fc.integer({ min: 320, max: 1100 }), fc.integer({ min: 200, max: 1400 }))
  .filter(([width, height]) => Math.max(width, height) >= 480)
  .map(([width, height]): Room => ({ width, height }));

const part = fc.double({ min: 0, max: 1, noNaN: true });
const place = fc.tuple(part, part);
const groups = fc.record({ arrows: place, round: place }, { requiredKeys: [] });
const placesOf: fc.Arbitrary<TouchPlaces> = fc.record({ upright: groups, sideways: groups });

/** The buttons where the style sheet puts them. */
function usualBoxes(screen: Room, size: TouchSize, arrowsOn: TouchSide): TouchBoxes {
  const isUpright = holdOf(screen) === 'upright';
  const small = { arrows: 138, round: 62, isStacked: false };
  const large = { arrows: 168, round: 72, isStacked: false };
  const { arrows, round, isStacked } = measure(size, screen, false) ?? (isUpright && screen.width >= 360 ? large : small);
  const isColumn = !isUpright || isStacked;
  const wide = isColumn ? round : round * 2 + 14;
  const high = isColumn ? round * 2 + 14 : round;
  const middle = (part: number): number => screen.height - 16 - arrows + (arrows - part) / 2;
  const side = isUpright ? 16 : 8;
  const across = (width: number, isLeft: boolean): number => (isLeft ? side : screen.width - side - width);
  return {
    arrows: { x: across(arrows, arrowsOn === 'left'), y: screen.height - 16 - arrows, width: arrows, height: arrows },
    round: {
      x: across(wide, arrowsOn === 'right'),
      y: isUpright ? middle(high) : screen.height - 16 - high,
      width: wide,
      height: high,
    },
  };
}

const isOn = (screen: Room, { x, y, width, height }: Box): boolean =>
  x >= 0 && y >= 0 && x + width <= screen.width && y + height <= screen.height;

const everything = {
  screen: screens,
  size: fc.constantFrom(...TOUCH_SIZES),
  side: fc.constantFrom(...TOUCH_SIDES),
  places: placesOf,
};

describe('the buttons on any screen', () => {
  it('are never too small for a thumb', async () => {
    await fc.assert(
      fc.property(screens, everything.size, fc.boolean(), (screen, size, isLarge) => {
        const { arrows, round } = measure(size, screen, isLarge) ?? { arrows: 138, round: 62 };
        expect(arrows / 3).toBeGreaterThanOrEqual(44);
        expect(round).toBeGreaterThanOrEqual(44);
      }),
    );
  });

  it('get larger from one size to the next, or stay as they are', async () => {
    await fc.assert(
      fc.property(screens, (screen) => {
        const sizes = TOUCH_SIZES.filter((size) => size !== 'normal').map((size) => measure(size, screen, false)?.arrows ?? 0);
        expect(sizes).toEqual([...sizes].sort((one, other) => one - other));
      }),
    );
  });

  it('are all on it, and never on each other', async () => {
    await fc.assert(
      fc.property(fc.record(everything), ({ screen, size, side, places }) => {
        const whole: TouchScreen = { ...screen, usual: usualBoxes(screen, size, side), words: null };
        const { arrows, round } = settle(whole, places, side);
        expect(areApart(arrows, round), JSON.stringify({ arrows, round })).toBe(true);
        expect([isOn(screen, arrows), isOn(screen, round)]).toEqual([true, true]);
      }),
      { numRuns: 2000 },
    );
  });

  it('stay where they are dropped, or do not move at all', async () => {
    const anywhere = fc.record({ x: fc.integer({ min: -300, max: 1500 }), y: fc.integer({ min: -300, max: 1500 }) });
    await fc.assert(
      fc.property(fc.record(everything), fc.constantFrom(...TOUCH_GROUPS), anywhere, (chosen, group, { x, y }) => {
        const { screen, size, side, places } = chosen;
        const whole: TouchScreen = { ...screen, usual: usualBoxes(screen, size, side), words: null };
        const before = settle(whole, places, side);
        const after = drop(whole, places, side, group, { ...before[group], x, y });
        if (after === null) {
          return;
        }
        const boxes = settle(whole, after, side);
        const other = group === 'arrows' ? 'round' : 'arrows';
        const [box, wide] = [boxes[group], whole.usual[group]];
        expect(box.x).toBe(Math.round(Math.max(8, Math.min(x, Math.max(8, screen.width - 8 - wide.width)))));
        expect(isOn(screen, box)).toBe(true);
        expect(boxes[other]).toEqual(before[other]);
        // Held the other way, everything is where it was.
        const [held] = HOLDS.filter((hold) => hold !== holdOf(screen)) as [keyof TouchPlaces];
        expect(after[held]).toEqual(places[held]);
        expect(readPlaces(JSON.stringify(after))).toEqual(after);
      }),
      { numRuns: 2000 },
    );
  });
});
