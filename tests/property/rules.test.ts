import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { KeyItem, Potion } from '../../src/core/items/bag';
import { beginGame, perform } from '../../src/core/engine';
import type { Command } from '../../src/core/state/events';
import { createRng, Dice } from '../../src/core/rng/rng';
import { DIRECTIONS } from '../../src/core/world/direction';
import { isOpenGround } from '../../src/core/world/explore';
import { BLOCK, isSeen, lookAround, SIGHT } from '../../src/core/world/sight';
import { wrap } from '../../src/game/presenters/text';
import { cameraScroll, TILE_SIZE, VIEW } from '../../src/game/presenters/view';
import { parseSettings } from '../../src/game/presenters/settings';
import { buildContent } from '../../tools/content/build';

const content = buildContent();
const RUNS = { numRuns: 1000 };

const command: fc.Arbitrary<Command> = fc.oneof(
  { weight: 6, arbitrary: fc.record({ type: fc.constant('move' as const), direction: fc.constantFrom(...DIRECTIONS) }) },
  { weight: 2, arbitrary: fc.constant({ type: 'interact' as const }) },
  { weight: 3, arbitrary: fc.constant({ type: 'continue' as const }) },
  { weight: 1, arbitrary: fc.record({ type: fc.constant('choose' as const), option: fc.nat(3) }) },
  { weight: 1, arbitrary: fc.record({ type: fc.constant('answer' as const), option: fc.integer() }) },
  {
    weight: 1,
    arbitrary: fc.record({
      type: fc.constant('travel' as const),
      placeId: fc.constantFrom('nowhere', ...content.travel.map(({ id }) => id)),
    }),
  },
);

/** The state, frozen all the way down, so that any change to it throws. */
const frozen = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(frozen);
  }
  return value;
};

describe('whatever the player does', () => {
  it('the hero stands on open ground, items stay within limits, and nothing old changes', async () => {
    await fc.assert(
      fc.property(fc.nat(), fc.array(command, { maxLength: 120 }), (seed, commands) => {
        let state = frozen(beginGame(content, seed).state);
        for (const next of commands) {
          state = frozen(perform(content, state, next).state);
          const { position, flags, bag } = state;
          const map = content.maps[position.mapId];
          expect(map).toBeDefined();
          if (map !== undefined) expect(isOpenGround(content, map, flags, position)).toBe(true);
          for (const [id, count] of Object.entries(bag)) {
            expect(count).toBeGreaterThan(0);
            expect(count).toBeLessThanOrEqual((content.items[id] as Potion | KeyItem).limit);
          }
        }
      }),
      RUNS,
    );
  }, 60_000);

  it('a stored game goes on exactly like the original', async () => {
    await fc.assert(
      fc.property(fc.nat(), fc.array(command, { maxLength: 40 }), command, (seed, before, next) => {
        const state = before.reduce(
          (current, one) => perform(content, current, one).state,
          beginGame(content, seed).state,
        );
        const stored = JSON.parse(JSON.stringify(state)) as typeof state;
        expect(perform(content, stored, next)).toEqual(perform(content, state, next));
      }),
      RUNS,
    );
  }, 60_000);
});

describe('what the party has seen', () => {
  const [field] = Object.values(content.maps);

  /** The numbers from 0 on. */
  const upTo = (count: number): readonly number[] => Array.from({ length: count }, (_, index) => index);

  /** Which blocks along one side of a map are on the screen, all of them, or as much as the map has of them. */
  const wholeBlocks = (scroll: number, view: number, size: number): readonly number[] =>
    upTo(Math.ceil(size / BLOCK)).filter(
      (block) =>
        block * BLOCK * TILE_SIZE >= scroll &&
        Math.min((block + 1) * BLOCK, size) * TILE_SIZE <= scroll + view,
    );

  it('fits the screen of the game', () => {
    expect(SIGHT).toEqual({ width: VIEW.width / TILE_SIZE, height: VIEW.height / TILE_SIZE });
  });

  it('is what the camera has shown, block by block, and nothing is forgotten', async () => {
    const size = { width: fc.integer({ min: 1, max: 70 }), height: fc.integer({ min: 1, max: 60 }) };
    const walk = fc.array(fc.tuple(fc.nat(), fc.nat()), { minLength: 1, maxLength: 6 });
    await fc.assert(
      fc.property(fc.record(size), walk, ({ width, height }, points) => {
        const map = { ...(field as NonNullable<typeof field>), width, height };
        const shown = new Set<string>();
        let sight: string | undefined;
        for (const [across, down] of points) {
          const at = { x: across % width, y: down % height };
          sight = lookAround(map, sight, at);
          // The camera follows the middle of whoever leads.
          const scroll = cameraScroll(
            { x: (at.x + 1 / 2) * TILE_SIZE, y: (at.y + 1 / 2) * TILE_SIZE },
            { width: width * TILE_SIZE, height: height * TILE_SIZE },
          );
          for (const y of wholeBlocks(scroll.y, VIEW.height, height)) {
            for (const x of wholeBlocks(scroll.x, VIEW.width, width)) {
              shown.add(`${x} ${y}`);
            }
          }
        }
        for (const y of upTo(height)) {
          for (const x of upTo(width)) {
            const block = `${Math.floor(x / BLOCK)} ${Math.floor(y / BLOCK)}`;
            if (isSeen(map, sight, { x, y }) !== shown.has(block)) {
              throw new Error(`Square ${x},${y} should ${shown.has(block) ? '' : 'not '}count as seen`);
            }
          }
        }
      }),
      { numRuns: 500 },
    );
  }, 60_000);
});

describe('dice', () => {
  it('never roll outside their range', async () => {
    await fc.assert(
      fc.property(fc.integer(), fc.integer({ min: -1000, max: 1000 }), fc.nat(1000), (seed, min, span) => {
        const roll = new Dice(createRng(seed)).int('battle', min, min + span);
        expect(roll).toBeGreaterThanOrEqual(min);
        expect(roll).toBeLessThanOrEqual(min + span);
        expect(Number.isInteger(roll)).toBe(true);
      }),
      RUNS,
    );
  });
});

describe('the screen', () => {
  it('loses no word when it breaks lines', async () => {
    const words = fc.array(fc.stringMatching(/^[a-z]{1,12}$/), { minLength: 1, maxLength: 30 });
    await fc.assert(
      fc.property(words, fc.integer({ min: 12, max: 60 }), (list, width) => {
        const widths = Object.fromEntries(Array.from('abcdefghijklmnopqrstuvwxyz ', (letter) => [letter, 1]));
        const lines = wrap(list.join(' '), widths, width);
        expect(lines.join(' ')).toBe(list.join(' '));
        expect(lines.every((line) => line.length <= width)).toBe(true);
      }),
      RUNS,
    );
  });

  it('never shows what lies beyond a large map', async () => {
    const size = fc.record({
      width: fc.integer({ min: VIEW.width, max: 2000 }),
      height: fc.integer({ min: VIEW.height, max: 2000 }),
    });
    await fc.assert(
      fc.property(size, fc.double({ min: 0, max: 1, noNaN: true }), (map, t) => {
        const { x, y } = cameraScroll({ x: map.width * t, y: map.height * t }, map);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + VIEW.width).toBeLessThanOrEqual(map.width);
        expect(y + VIEW.height).toBeLessThanOrEqual(map.height);
      }),
      RUNS,
    );
  });

  it('reads settings from any text without failing', async () => {
    await fc.assert(
      fc.property(fc.oneof(fc.string(), fc.json()), (text) => {
        const { music, sound } = parseSettings(text);
        expect(music >= 0 && music <= 10 && sound >= 0 && sound <= 10).toBe(true);
      }),
      RUNS,
    );
  });
});
