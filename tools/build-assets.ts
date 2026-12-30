import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { sourcesOf, sumOf } from './art/sources';

const root = join(import.meta.dirname, '..');
const target = join(root, 'public/assets');
const overrides = join(root, 'art/overrides');
const content = join(root, 'src/content');
/** What was drawn last, and from what. */
const note = join(root, 'node_modules/.cache/dragon-curse/assets');

const pictures = (): readonly string[] => globSync(join(target, '*')).sort();
const sources = [
  ...sourcesOf(join(import.meta.dirname, 'art/build.ts')),
  ...sourcesOf(join(import.meta.dirname, 'content/readMaps.ts')),
  ...globSync(join(overrides, '**/*.*')).sort(),
  // Which pictures share a sheet follows from where things stand.
  ...globSync(join(content, 'maps/*.yaml')).sort(),
  // Another version of a library may write another file.
  join(root, 'package-lock.json'),
];
const noteNow = (): string => `${sumOf(sources)} ${sumOf(pictures())}`;

if (existsSync(note) && readFileSync(note, 'utf8') === noteNow()) {
  console.log('The files in public/assets are up to date');
} else {
  const { buildArt } = await import('./art/build');
  const { readMaps } = await import('./content/readMaps');
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  const files = buildArt(overrides, readMaps(content));
  for (const [name, content] of files) {
    writeFileSync(join(target, name), content);
  }
  mkdirSync(join(note, '..'), { recursive: true });
  writeFileSync(note, noteNow());
  console.log(`Drew ${files.size} files into public/assets`);
}
