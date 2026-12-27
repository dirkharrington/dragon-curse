import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { Application } from 'typedoc';

import { playElsewhere, seedsUpTo } from './build-journeys';
import { buildContent } from './content/build';
import { findBrokenLinks } from './docs/links';
import { balancePage } from './docs/balance';
import { buildReference } from './docs/reference';
import { GAMES, type Journey } from './play/journeys';
import { ROUTES } from './play/routes';
import { FIGHTS, weigh } from './play/trials';

const root = join(import.meta.dirname, '..');
const folder = join(root, 'docs/reference');
const isCheck = process.argv.includes('--check');
const problems: string[] = [];

/** The pages about the functions and types of `src/core`, written from their comments. */
const apiPages = async (): Promise<readonly (readonly [name: string, text: string])[]> => {
  const app = await Application.bootstrapWithPlugins({ options: join(root, 'typedoc.json') });
  const project = await app.convert();
  if (project === undefined || app.logger.hasErrors() || app.logger.hasWarnings()) {
    throw new Error('The comments in src/core could not be read');
  }
  const out = mkdtempSync(join(tmpdir(), 'dragon-curse-api-'));
  await app.outputs.writeOutput({ name: 'markdown', path: out }, project);
  if (app.logger.hasErrors()) {
    throw new Error('The pages about src/core could not be written');
  }
  const pages = globSync('**/*.md', { cwd: out })
    .sort()
    .map((name) => [`api/${name}`, readFileSync(join(out, name), 'utf8')] as const);
  rmSync(out, { recursive: true });
  return pages;
};

mkdirSync(folder, { recursive: true });
const content = buildContent();
// The games are played in processes of their own while the fights are fought in this one.
const journeys: Journey[] = [];
const playing = Promise.all(
  ROUTES.map(({ id }) =>
    playElsewhere(id, seedsUpTo(GAMES.docs), (journey) => {
      journeys.push(journey);
    }),
  ),
);
const generated = new Map([...buildReference(content), ...(await apiPages())]);
const balance = weigh(content, FIGHTS);
await playing;
generated.set('balance.md', balancePage(content, balance, journeys));
for (const [name, text] of generated) {
  const path = join(folder, name);
  if (!isCheck) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  } else if (!existsSync(path) || readFileSync(path, 'utf8') !== text) {
    problems.push(`docs/reference/${name} is out of date. Run "npm run docs:build".`);
  }
}

for (const name of globSync('**/*.md', { cwd: folder }).filter((one) => !generated.has(one))) {
  if (isCheck) {
    problems.push(`docs/reference/${name} is about something that is gone. Run "npm run docs:build".`);
  } else {
    rmSync(join(folder, name));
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
