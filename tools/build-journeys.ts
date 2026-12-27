import { fork } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

import { buildContent } from './content/build';
import { play, type Journey } from './play/journeys';

const here = fileURLToPath(import.meta.url);

/** The seeds of so many games. */
export const seedsUpTo = (games: number): readonly number[] =>
  Array.from({ length: games }, (_one, index) => index + 1);

/** Plays some games in a process of their own, so that several of them can run side by side. */
export async function playElsewhere(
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

if (process.argv[1] === here && process.send !== undefined) {
  const [routeId = '', ...seeds] = process.argv.slice(2);
  const content = buildContent();
  for (const seed of seeds) {
    const { chapters } = play(content, routeId, Number(seed));
    process.send({ route: routeId, seed: Number(seed), chapters } satisfies Journey);
  }
}
