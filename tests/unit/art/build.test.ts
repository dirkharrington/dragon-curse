import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { applyOverrides, buildArt, drawSprites } from '../../../tools/art/build';
import { Canvas } from '../../../tools/art/canvas';
import { fromPng, toPng } from '../../../tools/art/png';
import { homesOf } from '../../../tools/art/sheets';
import { buildTiles, TILE } from '../../../tools/art/tiles';
import { CONTENT_DIR } from '../../../tools/content/build';
import { readMaps } from '../../../tools/content/readMaps';

type Place = readonly [number, number];
type Frame = readonly [number, number, number, number];

const folder = (): string => mkdtempSync(join(tmpdir(), 'dragon-curse-'));

describe('pictures', () => {
  const sprites = drawSprites();

  it('are never empty and fit on the screen', () => {
    for (const [name, canvas] of Object.entries(sprites)) {
      const inked = Array.from({ length: canvas.width * canvas.height }, (_pixel, index) =>
        canvas.get(index % canvas.width, Math.floor(index / canvas.width)),
      ).some((colour) => colour !== null);
      expect(inked, name).toBe(true);
      expect(canvas.width, name).toBeLessThanOrEqual(384);
      expect(canvas.height, name).toBeLessThanOrEqual(216);
    }
  });

  it('show every walking character in twelve poses', () => {
    const poses = Object.keys(sprites).filter((name) => name.startsWith('character/rowan/'));
    expect(poses).toHaveLength(12);
  });

  it('give every ground tile a place on the sheet', () => {
    const { canvas, sheet } = buildTiles();
    const slots = (canvas.width / TILE) * (canvas.height / TILE);
    for (const [terrain, { first, count, frames }] of Object.entries(sheet)) {
      expect(first + count * frames, terrain).toBeLessThanOrEqual(slots);
    }
  });
});

describe('buildTiles', () => {
  it('refuses a terrain that nobody has drawn', () => {
    expect(() => buildTiles([{ id: 'jelly', kind: 'blob', walkable: false }])).toThrow(
      'Nobody has drawn the terrain "jelly"',
    );
  });
});

describe('buildArt', () => {
  const maps = readMaps(CONTENT_DIR);

  // Every picture of the game is drawn twice here, which takes a slow machine a while.
  it('makes the same files every time', { timeout: 120_000 }, () => {
    const first = buildArt('/nowhere', maps);
    expect([...first.keys()]).toEqual([
      'tiles.png',
      'tiles.json',
      'dots.json',
      'sprites.png',
      'others.bin',
      'pictures.json',
      'font.png',
      'font.xml',
      'font-widths.json',
      'title.png',
      'title-free.png',
      'icon-64.png',
      'icon-180.png',
      'icon-192.png',
      'icon-512.png',
      'icon-any-shape.png',
    ]);
    expect(buildArt('/nowhere', maps)).toEqual(first);
    const title = fromPng(first.get('title.png') as Buffer);
    expect([title.width, title.height]).toEqual([384, 216]);
  });

  it('puts every picture where the game will look for it', { timeout: 120_000 }, () => {
    const files = buildArt('/nowhere', maps);
    const { places, sheets } = JSON.parse(files.get('pictures.json') as string) as {
      places: Record<string, Place>;
      sheets: Record<string, Record<string, Frame>>;
    };
    const drawn = drawSprites();
    const found = new Map<string, Canvas>();
    for (const [name, place] of Object.entries(places)) {
      found.set(name, fromPng((files.get('others.bin') as Buffer).subarray(...place)));
    }
    found.set('sprites', fromPng(files.get('sprites.png') as Buffer));
    for (const [sheet, frames] of Object.entries(sheets)) {
      const canvas = found.get(sheet) as Canvas;
      expect(Math.max(canvas.width, canvas.height), 'the longest side that every phone can load').toBeLessThanOrEqual(4096);
      found.delete(sheet);
      for (const [name, frame] of Object.entries(frames)) {
        expect(found.has(name), name).toBe(false);
        found.set(name, canvas.cut(...frame));
      }
    }
    for (const [name, canvas] of found) {
      expect(toPng(canvas).equals(toPng(drawn[name] as Canvas)), name).toBe(true);
    }
    const placed = new Set(maps.flatMap(({ props }) => props.map(({ prop }) => `prop/${prop}`)));
    const left = Object.keys(drawn).filter((name) => !found.has(name));
    expect(left.filter((name) => placed.has(name) || !name.startsWith('prop/'))).toEqual([]);
  });
});

describe('homesOf', () => {
  const region = (name: string, ...places: string[]) => ({ name, places, inside: [], secret: [] });
  const map = (id: string, ...props: string[]) => ({ id, props: props.map((prop) => ({ prop, x: 0, y: 0, when: [] })) });

  it('gives every part of the world its own things, and shares the others', () => {
    const maps = [map('farm', 'goose', 'well', 'fence'), map('inn', 'goose'), map('oasis', 'palm', 'well'), map('peak', 'well')];
    const homes = homesOf(maps, [region('Vale', 'farm', 'inn'), region('Sand', 'oasis'), region('Peak', 'peak')]);
    expect(Object.fromEntries(homes)).toEqual({
      goose: 'props/Vale',
      fence: 'props/Vale',
      palm: 'props/Sand',
      well: 'sprites',
    });
  });

  it('shares what stands in a place that belongs to no part of the world', () => {
    expect(homesOf([map('nowhere', 'door')], [region('Vale', 'farm')]).get('door')).toBe('sprites');
  });
});

describe('applyOverrides', () => {
  const pictures = { 'prop/oak': new Canvas(1, 1), 'prop/well': new Canvas(1, 1) };

  it('swaps in a picture drawn by hand', () => {
    const own = folder();
    writeFileSync(join(own, 'prop__oak.png'), toPng(new Canvas(2, 3).rect(0, 0, 2, 3, 'fire1')));
    writeFileSync(join(own, 'notes.txt'), 'not a picture');
    const replaced = applyOverrides(pictures, own);
    expect(replaced['prop/oak']?.get(1, 2)).toBe('fire1');
    expect(replaced['prop/well']).toBe(pictures['prop/well']);
  });

  it('refuses a name that matches nothing', () => {
    const own = folder();
    writeFileSync(join(own, 'prop__oka.png'), toPng(new Canvas(1, 1)));
    expect(() => applyOverrides(pictures, own)).toThrow('There is none called "prop/oka"');
  });

  it('is happy without a folder', () => {
    expect(applyOverrides(pictures, '/nowhere')).toEqual(pictures);
  });
});
