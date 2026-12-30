import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PROPS } from '../../src/content/props';
import { TERRAINS } from '../../src/content/terrains';
import type { WorldMap } from '../../src/core/world/map';
import { parseMap, type Legend } from './maps';

const LEGEND: Legend = {
  terrains: Object.fromEntries(TERRAINS.map(({ letter, id }) => [letter, id])),
  props: Object.fromEntries(
    PROPS.flatMap(({ letter, id }) => (letter === undefined ? [] : [[letter, id]])),
  ),
};

/** Reads all content files of a folder, in the order of their names. */
export const readFolder = (folder: string): readonly { file: string; text: string }[] =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.yaml'))
    .sort()
    .map((name) => ({ file: name, text: readFileSync(join(folder, name), 'utf8') }));

/** Reads every map in the content folder. */
export const readMaps = (dir: string): readonly WorldMap[] =>
  readFolder(join(dir, 'maps')).map(({ file, text }) => parseMap(file, text, LEGEND));
