import { availableParallelism } from 'node:os';

import { playElsewhere, seedsUpTo } from './build-journeys';
import { journeyTable } from './docs/balance';
import { GAMES, type Journey } from './play/journeys';
import { ROUTES } from './play/routes';

const journeys: Journey[] = [];

/** Tells how one game went, in one line. */
function hear(journey: Journey): void {
  journeys.push(journey);
  const chapters = journey.chapters.map(
    ({ level, defeats, seconds }, index) =>
      `chapter ${index + 1}: level ${level}, ${defeats} defeats, ${Math.round(seconds / 60)} minutes`,
  );
  console.log(`${journey.route} ${journey.seed}: ${chapters.join(', ')}`);
}

// Every game is on its own, so they are shared out among the processors.
const parts = Math.max(1, Math.ceil(availableParallelism() / ROUTES.length));
const all = await Promise.allSettled(
  ROUTES.flatMap(({ id }) =>
    Array.from({ length: parts }, (_none, part) =>
      playElsewhere(
        id,
        seedsUpTo(GAMES.all).filter((seed) => seed % parts === part),
        hear,
      ),
    ),
  ),
);
console.log(`\nIn the middle:\n\n${journeyTable(journeys)}`);
for (const result of all) {
  if (result.status === 'rejected') {
    console.error(String(result.reason));
    process.exitCode = 1;
  }
}
