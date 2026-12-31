import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { REGIONS } from '../../src/content/regions';
import type { WorldMap } from '../../src/core/world/map';
import { packAtlas } from './atlas';
import { buildAwards } from './awardArt';
import { buildAllEnemies } from './allEnemies';
import { buildBackdrops } from './backdrops';
import { buildBookProps } from './bookArt';
import type { Canvas } from './canvas';
import { buildCharacters } from './characters';
import { buildDots } from './dots';
import { buildFont, fontWidths, GLYPHS } from './font';
import { drawIcon } from './icon';
import { joinFiles } from './joined';
import { fromPng, toPng } from './png';
import { buildProps } from './props';
import { ANY_TIME, homesOf } from './sheets';
import { buildShip } from './ship';
import { buildTiles } from './tiles';
import { carve, titleScene } from './title';
import { buildUi } from './ui';

/** How wide the sheets are. Few phones can load one that is wider or higher than 4096. */
const WIDE = 1024;
const NARROW = 512;
/** What the names of pictures begin with that are only seen in a battle. */
const IN_BATTLE = /^(backdrop|enemy)\//;
/** And that stand on a map. */
const PROP = 'prop/';
/** The title carved into the title screen. */
export const LOGO_TEXT = 'DRAGON CURSE';

/** Every picture of the game that is not a ground tile, by name. */
export function drawSprites(): Record<string, Canvas> {
  const named = (group: string, pictures: Record<string, Canvas>): [string, Canvas][] =>
    Object.entries(pictures).map(([name, canvas]) => [`${group}/${name}`, canvas]);
  const enemies = buildAllEnemies();
  const world = Object.fromEntries([
    ...named('prop', { ...buildProps(), ...buildBookProps(enemies) }),
    ...named('character', { ...buildCharacters(), ...buildShip() }),
    ...named('enemy', enemies),
  ]);
  return {
    ...world,
    ...Object.fromEntries([
      ...named('award', buildAwards(world)),
      ...named('backdrop', buildBackdrops()),
      ...Object.entries(buildUi()),
      ['ui/logo', carve(LOGO_TEXT, GLYPHS, 2)],
    ]),
  };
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

/** Pictures by name. */
type Pictures = Record<string, Canvas>;

/**
 * Puts pictures that are seen together on one sheet. What is only seen in a battle stays
 * alone, and what stands in one part of the world gets a sheet with the rest of that part. So
 * neither takes memory anywhere else.
 */
function sortOut(all: Readonly<Pictures>, maps: readonly WorldMap[]) {
  const homes = homesOf(maps, REGIONS);
  const alone: Pictures = {};
  const common: Pictures = {};
  const parts: Record<string, Pictures> = {};
  for (const [name, canvas] of Object.entries(all)) {
    if (IN_BATTLE.test(name)) {
      alone[name] = canvas;
      continue;
    }
    const home = name.startsWith(PROP) ? homes.get(name.slice(PROP.length)) : ANY_TIME;
    if (home === ANY_TIME) {
      common[name] = canvas;
    } else if (home !== undefined) {
      (parts[home] ??= {})[name] = canvas;
    }
    // What stands nowhere is on no sheet.
  }
  return { alone, common, parts };
}

/** Makes every image file of the game, by file name. */
export function buildArt(overrides: string, maps: readonly WorldMap[]): ReadonlyMap<string, Buffer | string> {
  const tiles = buildTiles();
  const all = applyOverrides(drawSprites(), overrides);
  const { alone, common, parts } = sortOut(all, maps);
  const sprites = packAtlas(common, WIDE);
  const sheets = Object.entries(parts).map(([name, pictures]) => [name, packAtlas(pictures, NARROW)] as const);
  const others = joinFiles(
    Object.fromEntries(
      [...sheets.map(([name, { canvas }]) => [name, canvas] as const), ...Object.entries(alone)].map(
        ([name, canvas]) => [name, toPng(canvas)],
      ),
    ),
  );
  const frames = { [ANY_TIME]: sprites.frames, ...Object.fromEntries(sheets.map(([name, sheet]) => [name, sheet.frames])) };
  const font = buildFont(GLYPHS, 'font');
  return new Map<string, Buffer | string>([
    ['tiles.png', toPng(tiles.canvas)],
    ['tiles.json', JSON.stringify(tiles.sheet)],
    ['dots.json', JSON.stringify(buildDots(tiles.canvas, tiles.sheet, all))],
    ['sprites.png', toPng(sprites.canvas)],
    ['others.bin', others.file],
    ['pictures.json', JSON.stringify({ places: others.places, sheets: frames })],
    ['font.png', toPng(font.canvas)],
    ['font.xml', font.xml],
    ['font-widths.json', JSON.stringify(fontWidths(GLYPHS))],
    ['title.png', toPng(titleScene())],
    ['title-free.png', toPng(titleScene(true))],
    ['icon-64.png', toPng(drawIcon(64))],
    ['icon-180.png', toPng(drawIcon(60), 3)],
    ['icon-192.png', toPng(drawIcon(64), 3)],
    ['icon-512.png', toPng(drawIcon(64), 8)],
    // Android cuts any shape out of this one, so the head keeps away from the edge.
    ['icon-any-shape.png', toPng(drawIcon(96), 4)],
  ]);
}
