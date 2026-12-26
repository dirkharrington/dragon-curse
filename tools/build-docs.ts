import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildContent } from './content/build';
import { findBrokenLinks } from './docs/links';
import { balancePage } from './docs/balance';
import { buildReference } from './docs/reference';
import { FIGHTS, weigh } from './play/trials';

const root = join(import.meta.dirname, '..');
const folder = join(root, 'docs/reference');
const isCheck = process.argv.includes('--check');
const problems: string[] = [];

mkdirSync(folder, { recursive: true });
const content = buildContent();
const generated = new Map(buildReference(content));
generated.set('balance.md', balancePage(content, weigh(content, FIGHTS)));
for (const [name, text] of generated) {
  const path = join(folder, name);
  if (!isCheck) {
    writeFileSync(path, text);
  } else if (!existsSync(path) || readFileSync(path, 'utf8') !== text) {
    problems.push(`docs/reference/${name} is out of date. Run "npm run docs:build".`);
  }
}

const files = [...globSync('*.md', { cwd: root }), ...globSync('docs/**/*.md', { cwd: root })];
const pages = new Map(files.map((file) => [file, readFileSync(join(root, file), 'utf8')]));
problems.push(...findBrokenLinks(pages, (path) => existsSync(join(root, path))));

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Docs are sound: ${pages.size} pages`);
}
