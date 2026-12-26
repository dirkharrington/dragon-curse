import { fork } from 'node:child_process';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

import { buildContent } from './content/build';
import { costOfChapters, Robot } from './play/robot';
import { follow, ROUTES } from './play/routes';

const GAMES = 12;

/** Plays one game and tells how it went, in one line. */
function report(routeId: string, seed: number): string {
  const route = ROUTES.find(({ id }) => id === routeId);
  if (route === undefined) {
    throw new Error(`There is no route "${routeId}"`);
  }
  const robot = new Robot(buildContent(), seed);
  follow(robot, route);
  const { steps, battles, rests } = robot.diary;
  const chapters = costOfChapters(robot.diary)
    .slice(0, -1)
    .map(({ defeats, seconds }, index) => {
      return `chapter ${index + 1}: ${defeats} defeats, ${Math.round(seconds / 60)} minutes`;
    });
  return [`level ${robot.level}`, `${steps} steps`, `${battles} battles`, `${rests} rests`, ...chapters].join(', ');
}

/** Plays some games in a process of their own. Tells whether all of them went well. */
async function playElsewhere(routeId: string, seeds: readonly number[]): Promise<boolean> {
  const child = fork(fileURLToPath(import.meta.url), [routeId, ...seeds.map(String)]);
  const [code] = (await once(child, 'exit')) as [number | null];
  return code === 0;
}

const [routeId, ...seeds] = process.argv.slice(2);
if (routeId === undefined) {
  // Every game is on its own, so they are shared out among the processors.
  const parts = Math.max(1, Math.ceil(availableParallelism() / ROUTES.length));
  const all = ROUTES.flatMap(({ id }) =>
    Array.from({ length: parts }, (_none, part) =>
      playElsewhere(
        id,
        Array.from({ length: GAMES }, (_one, index) => index + 1).filter((seed) => seed % parts === part),
      ),
    ),
  );
  process.exitCode = (await Promise.all(all)).every(Boolean) ? 0 : 1;
} else {
  for (const seed of seeds) {
    try {
      console.log(`${routeId} ${seed}: ${report(routeId, Number(seed))}`);
    } catch (error) {
      console.error(`${routeId} ${seed}: ${String(error)}`);
      process.exitCode = 1;
    }
  }
}
