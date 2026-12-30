import { describe, expect, it } from 'vitest';

import { PROPS } from '../../../src/content/props';
import { TERRAINS } from '../../../src/content/terrains';
import { drawSprites } from '../../../tools/art/build';
import { Canvas } from '../../../tools/art/canvas';
import { buildDots, dotsOf } from '../../../tools/art/dots';
import { PALETTE } from '../../../tools/art/palette';
import { buildTiles } from '../../../tools/art/tiles';

const number = (colour: keyof typeof PALETTE): number => Number.parseInt(PALETTE[colour].slice(1), 16);

describe('dotsOf', () => {
  it('gives every square the colour that its picture has on average', () => {
    expect(dotsOf(new Canvas(16, 16).rect(0, 0, 16, 16, 'leaf2'), 1)).toEqual([[number('leaf2')]]);
    const [[mixed]] = dotsOf(new Canvas(16, 16).rect(0, 0, 8, 16, 'ink').rect(8, 0, 8, 16, 'stone4'), 1) as [[number]];
    const red = ((number('ink') >> 16) + (number('stone4') >> 16)) / 2;
    expect(mixed >> 16).toBe(red);
  });

  it('leaves out squares with hardly anything in them', () => {
    expect(dotsOf(new Canvas(16, 16).rect(0, 0, 4, 16, 'ink'), 1)).toEqual([[null]]);
  });

  it('stands on the lower edge of its base, in the middle, and may be larger', () => {
    // As wide as three squares above a base of one, and one and a half squares high.
    const crown = new Canvas(48, 24).rect(0, 0, 48, 8, 'leaf2').rect(16, 8, 16, 16, 'bark1');
    expect(dotsOf(crown, 1)).toEqual([
      [number('leaf2'), number('leaf2'), number('leaf2')],
      [null, number('bark1'), null],
    ]);
    // A picture that is a little wider than its base only covers a bit of what is beside it.
    expect(dotsOf(new Canvas(20, 16).rect(0, 0, 20, 16, 'ink'), 1)).toEqual([[null, number('ink'), null]]);
  });
});

describe('buildDots', () => {
  const tiles = buildTiles();
  const dots = buildDots(tiles.canvas, tiles.sheet, drawSprites());

  it('knows every terrain and every prop', () => {
    expect(Object.keys(dots.ground).sort()).toEqual(TERRAINS.map(({ id }) => id).sort());
    expect(Object.keys(dots.props).sort()).toEqual(PROPS.map(({ id }) => id).sort());
    expect(Object.values(dots.ground).flat()).not.toContain(null);
  });

  it('tells the front of a wall from its top', () => {
    const [front, top] = dots.ground['wall'] ?? [];
    expect(front).toBeGreaterThan(top as number);
    expect(dots.ground['void']).toEqual([number('ink')]);
    expect(dots.ground['path']).toHaveLength(1);
  });
});
