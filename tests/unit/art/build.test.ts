import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { applyOverrides, buildArt, drawSprites } from '../../../tools/art/build';
import { Canvas } from '../../../tools/art/canvas';
import { fromPng, toPng } from '../../../tools/art/png';
import { buildTiles, TILE } from '../../../tools/art/tiles';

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
  // Every picture of the game is drawn twice here, which takes a slow machine a while.
  it('makes the same files every time', { timeout: 120_000 }, () => {
    const first = buildArt('/nowhere');
    expect([...first.keys()]).toEqual([
      'tiles.png',
      'tiles.json',
      'dots.json',
      'sprites.png',
      'sprites.json',
      'backdrops.bin',
      'backdrops.json',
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
    expect(buildArt('/nowhere')).toEqual(first);
    const title = fromPng(first.get('title.png') as Buffer);
    expect([title.width, title.height]).toEqual([384, 216]);
    const places = JSON.parse(first.get('backdrops.json') as string) as Record<string, [number, number]>;
    const cellar = fromPng((first.get('backdrops.bin') as Buffer).subarray(...(places['backdrop/cellar'] as [number, number])));
    expect(toPng(cellar)).toEqual(toPng(drawSprites()['backdrop/cellar'] as Canvas));
    expect(first.get('sprites.json')).not.toContain('backdrop/');
    const sprites = fromPng(first.get('sprites.png') as Buffer);
    expect(Math.max(sprites.width, sprites.height), 'the longest side that every phone can load').toBeLessThanOrEqual(4096);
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
