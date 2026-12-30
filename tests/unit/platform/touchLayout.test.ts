import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  areApart,
  boxAt,
  drop,
  hasMoved,
  holdOf,
  measure,
  placeOf,
  readPlaces,
  settle,
  USUAL_PLACES,
  usualMeasures,
  type Box,
  type TouchPlaces,
  type TouchScreen,
} from '../../../src/platform/input/touchLayout';

const PHONE = { width: 412, height: 839 };
const TURNED = { width: 839, height: 412 };
const TINY = { width: 320, height: 568 };

const box = (x: number, y: number, width: number, height = width): Box => ({ x, y, width, height });

describe('the normal size', () => {
  it('is the one in the style sheet', () => {
    const style = readFileSync('src/style.css', 'utf8');
    const sizes = [...style.matchAll(/--arrows: (\d+)px;\s+--round: (\d+)px;/g)];
    const inCode = [PHONE, TINY, TURNED].map(usualMeasures);
    expect(sizes.map(([, arrows, round]) => ({ arrows: Number(arrows), round: Number(round) }))).toEqual(inCode);
  });
});

describe('how a screen is held', () => {
  it('is what a style sheet would say', () => {
    expect([PHONE, TURNED, { width: 500, height: 500 }].map(holdOf)).toEqual(['upright', 'sideways', 'upright']);
  });
});

describe('the size of the buttons', () => {
  it('is that of the style sheet if nobody has chosen one', () => {
    expect(measure('normal', PHONE, false)).toBeNull();
  });

  it('never gets so small that a thumb would miss', () => {
    expect(measure('small', PHONE, false)).toEqual({ arrows: 134, round: 57, isStacked: false });
    expect(measure('small', TURNED, false)).toEqual({ arrows: 132, round: 49, isStacked: false });
    expect(measure('small', TINY, false)).toEqual({ arrows: 132, round: 49, isStacked: false });
  });

  it('puts the round buttons above each other where there is no room side by side', () => {
    expect(measure('large', PHONE, false)).toEqual({ arrows: 210, round: 90, isStacked: true });
    expect(measure('very large', PHONE, false)).toEqual({ arrows: 252, round: 108, isStacked: true });
    expect(measure('very large', { width: 768, height: 1024 }, false)).toEqual({ arrows: 252, round: 108, isStacked: false });
  });

  it('grows only as far as there is room', () => {
    expect(measure('very large', TINY, false)).toEqual({ arrows: 193, round: 86, isStacked: true });
    // Half of the picture is still there.
    expect(measure('very large', { width: 568, height: 320 }, false)).toEqual({ arrows: 173, round: 78, isStacked: false });
    expect(measure('very large', { width: 1000, height: 200 }, false)).toEqual({ arrows: 168, round: 75, isStacked: false });
  });

  it('leaves the picture and the large text their places', () => {
    expect(measure('very large', { width: 375, height: 553 }, true)).toEqual({ arrows: 183, round: 78, isStacked: true });
    // There is no room for anything more, and nothing gets smaller than usual.
    expect(measure('very large', { width: 500, height: 500 }, true)).toEqual({ arrows: 168, round: 72, isStacked: false });
  });

  it('grows beside the picture when the device is held sideways', () => {
    expect(measure('very large', TURNED, false)).toEqual({ arrows: 207, round: 93, isStacked: false });
  });
});

describe('two things on the screen', () => {
  it.each([
    [box(0, 0, 10), box(10, 0, 10), true],
    [box(10, 0, 10), box(0, 0, 10), true],
    [box(0, 0, 10), box(0, 10, 10), true],
    [box(0, 10, 10), box(0, 0, 10), true],
    [box(0, 0, 10), box(9, 9, 10), false],
    [box(0, 0, 30), box(10, 10, 5), false],
  ])('%o and %o are apart: %s', (one, other, isTrue) => {
    expect(areApart(one, other)).toBe(isTrue);
  });
});

describe('a place', () => {
  it('goes from edge to edge, seen from the side of the arrows', () => {
    const group = { width: 100, height: 100 };
    const screen = { width: 316, height: 516 };
    expect(placeOf(box(8, 8, 100), screen, 'left')).toEqual([0, 0]);
    expect(placeOf(box(208, 408, 100), screen, 'left')).toEqual([1, 1]);
    expect(placeOf(box(108, 208, 100), screen, 'left')).toEqual([0.5, 0.5]);
    expect(placeOf(box(8, 8, 100), screen, 'right')).toEqual([1, 0]);
    expect(boxAt([0.25, 0.5], group, screen, 'left')).toEqual(box(58, 208, 100));
    expect(boxAt([0.25, 0.5], group, screen, 'right')).toEqual(box(158, 208, 100));
  });

  it('is on the screen, wherever somebody has dropped it', () => {
    expect(placeOf(box(-500, 9000, 100), PHONE, 'left')).toEqual([0, 1]);
  });

  it('is the edge if there is no way to go', () => {
    expect(placeOf(box(8, 8, 400), { width: 300, height: 300 }, 'left')).toEqual([0, 0]);
    expect(boxAt([1, 1], { width: 400, height: 400 }, { width: 300, height: 300 }, 'left')).toEqual(box(8, 8, 400));
  });
});

const usual = { arrows: box(16, 655, 168), round: box(238, 703, 158, 72) };
const SCREEN: TouchScreen = { ...PHONE, usual, words: null };
const upright = (places: TouchPlaces['upright']): TouchPlaces => ({ ...USUAL_PLACES, upright: places });

describe('the groups on the screen', () => {
  it('are where they always were until somebody moves them', () => {
    expect(settle(SCREEN, USUAL_PLACES, 'left')).toEqual(usual);
    expect(settle(SCREEN, { ...USUAL_PLACES, sideways: { arrows: [0, 0] } }, 'left')).toEqual(usual);
  });

  it('are where somebody has moved them', () => {
    expect(settle(SCREEN, upright({ arrows: [0, 0] }), 'left')).toEqual({ ...usual, arrows: box(8, 8, 168) });
    expect(settle(SCREEN, upright({ round: [0, 0] }), 'right')).toEqual({ ...usual, round: box(246, 8, 158, 72) });
  });

  it('go back when they would lie on each other', () => {
    expect(settle(SCREEN, upright({ arrows: [1, 1] }), 'left')).toEqual(usual);
    expect(settle(SCREEN, upright({ arrows: [0, 0], round: [0, 0] }), 'left')).toEqual(usual);
  });

  it('never lie on large text', () => {
    const words = box(0, 400, 412, 200);
    expect(settle({ ...SCREEN, words }, upright({ arrows: [0, 0.6], round: [1, 0] }), 'left')).toEqual({
      arrows: usual.arrows,
      round: box(246, 8, 158, 72),
    });
  });
});

describe('dropping a group', () => {
  it('gives it a place, for the way the device is held', () => {
    const before: TouchPlaces = { upright: { round: [1, 1] }, sideways: { arrows: [0, 1] } };
    expect(drop(SCREEN, before, 'left', 'arrows', box(8, 8, 168))).toEqual({
      upright: { round: [1, 1], arrows: [0, 0] },
      sideways: { arrows: [0, 1] },
    });
  });

  it('leaves the other one where it is, even if that is not where it was moved to', () => {
    const places = upright({ arrows: [0, 0], round: [0, 0] });
    expect(drop(SCREEN, places, 'left', 'arrows', box(8, 300, 168))?.upright).toEqual({
      arrows: [0, expect.closeTo(292 / 655)],
    });
  });

  it('does nothing on the other group, or on large text', () => {
    expect(drop(SCREEN, USUAL_PLACES, 'left', 'arrows', box(200, 700, 168))).toBeNull();
    expect(drop(SCREEN, USUAL_PLACES, 'left', 'round', box(20, 700, 158, 72))).toBeNull();
    const words = box(0, 400, 412, 200);
    expect(drop({ ...SCREEN, words }, USUAL_PLACES, 'left', 'round', box(8, 450, 158, 72))).toBeNull();
    expect(drop({ ...SCREEN, words }, USUAL_PLACES, 'left', 'round', box(8, 8, 158, 72))).not.toBeNull();
  });
});

describe('places that are kept', () => {
  it('come back as they were', () => {
    const places: TouchPlaces = { upright: { arrows: [0.25, 1] }, sideways: { round: [0, 0.5] } };
    expect(readPlaces(JSON.stringify(places))).toEqual(places);
    expect(hasMoved(places)).toBe(true);
    expect(hasMoved({ ...USUAL_PLACES, sideways: { round: [0, 0] } })).toBe(true);
    expect(hasMoved(USUAL_PLACES)).toBe(false);
  });

  it.each([
    ['nothing', null],
    ['no text', '{'],
    ['a number', '5'],
    ['nobody', '{"upright": null, "sideways": 3}'],
    ['a place outside', '{"upright": {"arrows": [0, 1.5], "round": [-1, 0]}}'],
    ['half a place', '{"upright": {"arrows": [0], "round": ["0", 0]}, "sideways": {"arrows": {"0": 0}}}'],
  ])('are the usual ones for %s', (_name, text) => {
    expect(readPlaces(text)).toEqual(USUAL_PLACES);
  });
});
