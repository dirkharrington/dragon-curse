import { fork } from 'node:child_process';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

import { buildContent } from './content/build';
import { BOSS_TRIALS, FIGHTS, weigh, ZONE_TRIALS, type Balance } from './play/trials';

const here = fileURLToPath(import.meta.url);

/** One trial of the game: whether it is about a boss, and its place among those. */
interface Job {
  readonly isBoss: boolean;
  readonly index: number;
}

/** The longest fights come first, so that nobody is left with one of them when all others are done. */
const JOBS: readonly Job[] = [
  ...BOSS_TRIALS.map((_trial, index) => ({ isBoss: true, index })).reverse(),
  ...ZONE_TRIALS.map((_trial, index) => ({ isBoss: false, index })),
];

/**
 * Fights every trial of the game. They are fought in several processes side by side, each of
 * which gets another one as soon as it is done, and give the same numbers as one after the other.
 */
export async function weighElsewhere(parts = availableParallelism()): Promise<Balance> {
  const queue = [...JOBS];
  const done = new Map<Job, Balance>();
  await Promise.all(
    Array.from({ length: parts }, async () => {
      const child = fork(here);
      const ended = once(child, 'exit') as Promise<[number | null]>;
      let job: Job | undefined;
      const goOn = (): void => {
        job = queue.shift();
        if (job === undefined) {
          child.disconnect();
        } else {
          child.send(job);
        }
      };
      child.on('message', (balance) => {
        done.set(job as Job, balance as Balance);
        goOn();
      });
      goOn();
      const [code] = await ended;
      if (code !== 0) {
        throw new Error('The fights could not be fought to their end');
      }
    }),
  );
  if (done.size < JOBS.length) {
    throw new Error('Some fights were never fought');
  }
  // Back into the order of the story.
  const inOrder = [...done].sort(([a], [b]) => a.index - b.index).map(([, balance]) => balance);
  return { bosses: inOrder.flatMap(({ bosses }) => bosses), wild: inOrder.flatMap(({ wild }) => wild) };
}

if (process.argv[1] === here && process.send !== undefined) {
  const content = buildContent();
  process.on('message', ({ isBoss, index }: Job) => {
    const only = <T>(trials: readonly T[], isMeant: boolean): readonly T[] => (isMeant ? [trials[index] as T] : []);
    process.send?.(weigh(content, FIGHTS, { bosses: only(BOSS_TRIALS, isBoss), zones: only(ZONE_TRIALS, !isBoss) }));
  });
}
