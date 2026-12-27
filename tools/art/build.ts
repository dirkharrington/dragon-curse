import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { atlasJson, packAtlas } from './atlas';
import { buildBackdrops } from './backdrops';
import { buildBosses } from './bosses';
import type { Canvas } from './canvas';
import { buildCharacters } from './characters';
import { buildCoastEnemies } from './coastEnemies';
import { buildEnemies } from './enemies';
import { buildFont, fontWidths, GLYPHS } from './font';
import { buildIceEnemies } from './iceEnemies';
import { drawIcon } from './icon';
import { buildMineEnemies } from './mineEnemies';
import { fromPng, toPng } from './png';
import { buildProps } from './props';
import { buildShip } from './ship';
import { buildTempleEnemies } from './templeEnemies';
import { buildTiles } from './tiles';
import { carve, titleScene } from './title';
import { buildUi } from './ui';
import { buildWoodEnemies } from './woodEnemies';

/** The title carved into the title screen. */
export const LOGO_TEXT = 'DRAGON CURSE';

/** Every picture of the game that is not a ground tile, by name. */
export function drawSprites(): Record<string, Canvas> {
  const named = (group: string, pictures: Record<string, Canvas>): [string, Canvas][] =>
    Object.entries(pictures).map(([name, canvas]) => [`${group}/${name}`, canvas]);
  return Object.fromEntries([
    ...named('prop', buildProps()),
    ...named('character', { ...buildCharacters(), ...buildShip() }),
    ...named('enemy', { ...buildEnemies(), ...buildWoodEnemies(), ...buildCoastEnemies(), ...buildMineEnemies(), ...buildTempleEnemies(), ...buildIceEnemies(), ...buildBosses() }),
    ...named('backdrop', buildBackdrops()),
    ...Object.entries(buildUi()),
    ['ui/logo', carve(LOGO_TEXT, GLYPHS, 2)],
  ]);
}

/**
 * Swaps pictures for hand-made ones. A file replaces the picture of the same
 * name, with `__` for every `/`: `prop__oak.png` replaces `prop/oak`.
 */
export function applyOverrides(
  pictures: Readonly<Record<string, Canvas>>,
  folder: string,
): Record<string, Canvas> {
  const replaced = { ...pictures };
  const files = existsSync(folder) ? readdirSync(folder).filter((file) => file.endsWith('.png')) : [];
  for (const file of files) {
    const name = file.slice(0, -'.png'.length).replaceAll('__', '/');
    if (!Object.hasOwn(pictures, name)) {
      throw new Error(`art/overrides/${file} matches no picture. There is none called "${name}".`);
    }
    replaced[name] = fromPng(readFileSync(join(folder, file)));
  }
  return replaced;
}

/** Makes every image file of the game, by file name. */
export function buildArt(overrides: string): ReadonlyMap<string, Buffer | string> {
  const tiles = buildTiles();
  const sprites = packAtlas(applyOverrides(drawSprites(), overrides), 1024);
  const font = buildFont(GLYPHS, 'font');
  return new Map<string, Buffer | string>([
    ['tiles.png', toPng(tiles.canvas)],
    ['tiles.json', JSON.stringify(tiles.sheet)],
    ['sprites.png', toPng(sprites.canvas)],
    ['sprites.json', atlasJson(sprites, 'sprites.png')],
    ['font.png', toPng(font.canvas)],
    ['font.xml', font.xml],
    ['font-widths.json', JSON.stringify(fontWidths(GLYPHS))],
    ['title.png', toPng(titleScene())],
    ['icon-64.png', toPng(drawIcon(64))],
    ['icon-180.png', toPng(drawIcon(60), 3)],
    ['icon-192.png', toPng(drawIcon(64), 3)],
    ['icon-512.png', toPng(drawIcon(64), 8)],
    // Android cuts any shape out of this one, so the head keeps away from the edge.
    ['icon-any-shape.png', toPng(drawIcon(96), 4)],
  ]);
}
