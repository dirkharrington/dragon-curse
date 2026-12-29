import { fork } from 'node:child_process';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

import { DIFFICULTIES, type Difficulty } from '../src/core/battle/difficulty';
import { buildContent } from './content/build';
import { GAMES, play, type Journey } from './play/journeys';
import { ROUTES } from './play/routes';

const here = fileURLToPath(import.meta.url);

/** One game: the route, the difficulty and the luck, as they are told to a process. */
type Game = readonly [routeId: string, difficulty: Difficulty, seed: number];

/** Plays some games in a process of their own, so that several of them can run side by side. */
async function playElsewhere(
  games: readonly Game[],
  hear: (journey: Journey) => void,
): Promise<void> {
  const child = fork(here, games.map((game) => game.join(' ')));
  child.on('message', (journey) => {
    hear(journey as Journey);
  });
  const [code] = (await once(child, 'exit')) as [number | null];
  if (code !== 0) {
    throw new Error(`One of these games could not be played to its end: ${games.join('; ')}`);
  }
}

/** Plays all games on all routes, shared out among the processors, because every game is on its own. */
export function playAll(hear: (journey: Journey) => void): readonly Promise<void>[] {
  const games = ROUTES.flatMap(({ id }) =>
    DIFFICULTIES.flatMap((difficulty) =>
      Array.from({ length: GAMES[difficulty] }, (_one, index): Game => [id, difficulty, index + 1]),
    ),
  );
  const parts = Math.max(2, availableParallelism());
  return Array.from({ length: parts }, (_none, part) =>
    playElsewhere(
      games.filter((_game, index) => index % parts === part),
      hear,
    ),
  );
}

if (process.argv[1] === here && process.send !== undefined) {
  const content = buildContent();
  for (const game of process.argv.slice(2)) {
    const [route, difficulty, seed] = game.split(' ') as [string, Difficulty, string];
    const { chapters } = play(content, route, Number(seed), difficulty);
    process.send({ route, difficulty, seed: Number(seed), chapters } satisfies Journey);
  }
}
