import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildArt } from './art/build';

const root = new URL('..', import.meta.url).pathname;
const target = join(root, 'public/assets');

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
const files = buildArt(join(root, 'art/overrides'));
for (const [name, content] of files) {
  writeFileSync(join(target, name), content);
}
console.log(`Drew ${files.size} files into public/assets`);
