import { describe, expect, it } from 'vitest';

import { CHARACTERS } from '../../src/content/characters';
import { TERRAINS } from '../../src/content/terrains';
import { planGround } from '../../src/game/presenters/tiles';
import { drawSprites } from '../../tools/art/build';
import { CHARACTER_NAMES } from '../../tools/art/characters';
import { GLYPHS } from '../../tools/art/font';
import { buildTiles } from '../../tools/art/tiles';
import { buildContent } from '../../tools/content/build';
import { findProblems } from '../../tools/content/validate';

const content = buildContent();
const sprites = drawSprites();
const { sheet } = buildTiles();

describe('the content of the game', () => {
  it('has no broken references, dead ends or unreadable letters', () => {
    const art = { characterSprites: new Set(CHARACTER_NAMES), glyphs: new Set(GLYPHS.keys()) };
    expect(findProblems(content, art)).toEqual([]);
  });

  it('has a picture for every prop and every character', () => {
    for (const id of Object.keys(content.props)) {
      expect(sprites, id).toHaveProperty([`prop/${id}`]);
    }
    for (const { sprite } of CHARACTERS) {
      expect(sprites, sprite).toHaveProperty([`character/${sprite}/down/0`]);
    }
  });

  it('has a ground picture for every terrain', () => {
    expect(TERRAINS.map(({ id }) => id).filter((id) => sheet[id] === undefined)).toEqual([]);
    for (const map of Object.values(content.maps)) {
      expect(planGround(map, sheet).rows).toHaveLength(map.height);
    }
  });

  it('writes a base for every prop that is as large as it says', () => {
    for (const { id, solid, width, height } of Object.values(content.props)) {
      expect(solid.length, id).toBe(height);
      expect(solid.every((row) => row.length === width), id).toBe(true);
    }
  });

  it('has a loop for every song and an end for every sound', () => {
    expect(Object.values(content.songs).every(({ loop }) => loop)).toBe(true);
    expect(Object.values(content.sounds).every(({ loop, seconds }) => !loop && seconds < 3)).toBe(true);
  });
});
