import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { CHAPTERS } from '../../src/content/chapters';
import { CREDITS } from '../../src/content/credits';
import { ENDINGS } from '../../src/content/endings';
import { ENEMIES } from '../../src/content/enemies';
import { FORGE } from '../../src/content/forge';
import { HEROES, STARTING_PARTY } from '../../src/content/heroes';
import { ITEMS } from '../../src/content/items';
import { PROPS } from '../../src/content/props';
import { QUESTS } from '../../src/content/quests';
import { REGIONS, UNMAPPED } from '../../src/content/regions';
import { SECRETS } from '../../src/content/secrets';
import { SHOPS } from '../../src/content/shops';
import { SKILLS } from '../../src/content/skills';
import { START } from '../../src/content/start';
import { TERRAINS } from '../../src/content/terrains';
import type { GameContent } from '../../src/content/types';
import { TRAVEL } from '../../src/content/travel';
import { ZONES } from '../../src/content/zones';
import { parseMap, type Legend } from './maps';
import { parseScripts } from './scripts';
import { parseSongs } from './songs';

/** Where the content files are kept. */
export const CONTENT_DIR = new URL('../../src/content/', import.meta.url).pathname;

/** Turns a list into a table by id, and refuses two entries of the same name. */
export const indexById = <T extends { readonly id: string }>(entries: readonly T[], what: string) => {
  const table: Record<string, T> = {};
  for (const entry of entries) {
    if (Object.hasOwn(table, entry.id)) {
      throw new Error(`There are two ${what} called "${entry.id}"`);
    }
    table[entry.id] = entry;
  }
  return table;
};

const LEGEND: Legend = {
  terrains: Object.fromEntries(TERRAINS.map(({ letter, id }) => [letter, id])),
  props: Object.fromEntries(
    PROPS.flatMap(({ letter, id }) => (letter === undefined ? [] : [[letter, id]])),
  ),
};

const readFolder = (folder: string): readonly { file: string; text: string }[] =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.yaml'))
    .sort()
    .map((name) => ({ file: name, text: readFileSync(join(folder, name), 'utf8') }));

/** Joins tables and refuses to let one entry quietly replace another. */
export function mergeTables<T>(tables: readonly Record<string, T>[], what: string): Record<string, T> {
  const merged: Record<string, T> = {};
  for (const table of tables) {
    for (const [id, entry] of Object.entries(table)) {
      if (Object.hasOwn(merged, id)) {
        throw new Error(`There are two ${what} called "${id}"`);
      }
      merged[id] = entry;
    }
  }
  return merged;
}

/** Reads every content file and puts the game's content together. */
export function buildContent(dir: string = CONTENT_DIR): GameContent {
  const maps = readFolder(join(dir, 'maps')).map(({ file, text }) => parseMap(file, text, LEGEND));
  const scripts = readFolder(join(dir, 'scripts')).map(({ file, text }) => parseScripts(file, text));
  const read = (name: string): string => readFileSync(join(dir, 'music', name), 'utf8');
  return {
    ...START,
    startingParty: STARTING_PARTY,
    terrains: indexById(TERRAINS, 'terrains'),
    props: indexById(PROPS, 'props'),
    items: indexById(ITEMS, 'items'),
    heroes: indexById(HEROES, 'heroes'),
    skills: indexById(SKILLS, 'skills'),
    enemies: indexById(ENEMIES, 'enemies'),
    zones: indexById(ZONES, 'zones'),
    shops: indexById(SHOPS, 'shops'),
    forge: FORGE,
    travel: Object.values(indexById(TRAVEL, 'places to travel to')),
    regions: REGIONS,
    unmapped: UNMAPPED,
    quests: Object.values(indexById(QUESTS, 'quests')),
    secrets: Object.values(indexById(SECRETS, 'secrets')),
    chapters: CHAPTERS,
    endings: ENDINGS,
    credits: CREDITS,
    maps: indexById(maps, 'maps'),
    scripts: mergeTables(scripts, 'scripts'),
    songs: parseSongs('songs.yaml', read('songs.yaml')),
    sounds: parseSongs('sounds.yaml', read('sounds.yaml')),
  };
}
