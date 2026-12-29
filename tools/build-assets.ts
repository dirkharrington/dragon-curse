import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { sourcesOf, sumOf } from './art/sources';

const root = join(import.meta.dirname, '..');
const target = join(root, 'public/assets');
const overrides = join(root, 'art/overrides');
/** What was drawn last, and from what. */
const note = join(root, 'node_modules/.cache/dragon-curse/assets');

const pictures = (): readonly string[] => globSync(join(target, '*')).sort();
const sources = [
  ...sourcesOf(join(import.meta.dirname, 'art/build.ts')),
  ...globSync(join(overrides, '**/*.*')).sort(),
  // Another version of a library may write another file.
  join(root, 'package-lock.json'),
];
const noteNow = (): string => `${sumOf(sources)} ${sumOf(pictures())}`;

if (existsSync(note) && readFileSync(note, 'utf8') === noteNow()) {
  console.log('The files in public/assets are up to date');
} else {
  const { buildArt } = await import('./art/build');
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  const files = buildArt(overrides);
  for (const [name, content] of files) {
    writeFileSync(join(target, name), content);
  }
  mkdirSync(join(note, '..'), { recursive: true });
  writeFileSync(note, noteNow());
  console.log(`Drew ${files.size} files into public/assets`);
}
