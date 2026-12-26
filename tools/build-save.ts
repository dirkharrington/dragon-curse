import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { writeSave } from '../src/core/save/save';
import { buildContent } from './content/build';
import { Robot } from './play/robot';
import { follow, ROUTES } from './play/routes';

// Plays every route and keeps where it ended, so that later versions of the
// game can prove that they still open the saves of this one.

const folder = join(import.meta.dirname, '../tests/saves');
const version = process.argv[2];

if (version === undefined) {
  console.error('Give the saves a name, for example: npm run saves:keep -- milestone-2');
  process.exitCode = 1;
} else {
  mkdirSync(folder, { recursive: true });
  const content = buildContent();
  for (const route of ROUTES) {
    const path = join(folder, `${version}-${route.id}.json`);
    if (existsSync(path)) {
      console.error(`${path} is there already. Kept saves are never written again.`);
      process.exitCode = 1;
      continue;
    }
    const robot = new Robot(content, 1);
    follow(robot, route);
    const seconds = Math.round(robot.diary.seconds);
    writeFileSync(path, `${writeSave({ state: robot.state, seconds, savedAt: 0 })}\n`);
    console.log(`Kept ${path}`);
  }
}
