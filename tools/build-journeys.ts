import { fork } from 'node:child_process';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

import { buildContent } from './content/build';
import { GAMES, play, type Journey } from './play/journeys';
import { ROUTES } from './play/routes';

const here = fileURLToPath(import.meta.url);

/** Plays some games in a process of their own, so that several of them can run side by side. */
async function playElsewhere(
  routeId: string,
  seeds: readonly number[],
  hear: (journey: Journey) => void,
): Promise<void> {
  const child = fork(here, [routeId, ...seeds.map(String)]);
  child.on('message', (journey) => {
    hear(journey as Journey);
  });
  const [code] = (await once(child, 'exit')) as [number | null];
  if (code !== 0) {
    throw new Error(`The route "${routeId}" could not be played to its end`);
  }
}

/** Plays all games on all routes, shared out among the processors, because every game is on its own. */
export function playAll(hear: (journey: Journey) => void): readonly Promise<void>[] {
  const parts = Math.max(1, Math.ceil(availableParallelism() / ROUTES.length));
  const seeds = Array.from({ length: GAMES }, (_one, index) => index + 1);
  return ROUTES.flatMap(({ id }) =>
    Array.from({ length: parts }, (_none, part) =>
      playElsewhere(
        id,
        seeds.filter((seed) => seed % parts === part),
        hear,
      ),
    ),
  );
}

if (process.argv[1] === here && process.send !== undefined) {
  const [routeId = '', ...seeds] = process.argv.slice(2);
  const content = buildContent();
  for (const seed of seeds) {
    const { chapters } = play(content, routeId, Number(seed));
    process.send({ route: routeId, seed: Number(seed), chapters } satisfies Journey);
  }
}
