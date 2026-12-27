import { fork } from 'node:child_process';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

import { buildContent } from './content/build';
import { BOSS_TRIALS, FIGHTS, weigh, ZONE_TRIALS, type Balance } from './play/trials';

const here = fileURLToPath(import.meta.url);

/** One processor's share of the trials, in turns, so that every share has some of the long ones. */
const shareOf = <T>(trials: readonly T[], part: number, parts: number): readonly T[] =>
  trials.filter((_trial, index) => index % parts === part);

/**
 * Fights every trial of the game. The shares are fought in processes of their own, side by
 * side, and give the same numbers as if they had been fought one after the other.
 */
export async function weighElsewhere(parts = availableParallelism()): Promise<Balance> {
  const shares = await Promise.all(
    Array.from({ length: parts }, async (_none, part) => {
      const child = fork(here, [String(part), String(parts)]);
      const heard: Balance[] = [];
      child.on('message', (balance) => {
        heard.push(balance as Balance);
      });
      const [code] = (await once(child, 'exit')) as [number | null];
      const [share] = heard;
      if (code !== 0 || share === undefined) {
        throw new Error('The fights could not be fought to their end');
      }
      return share;
    }),
  );
  // Back into the order of the story.
  const inOrder = <T extends { readonly id: string }>(trials: readonly { readonly id: string }[], all: readonly T[]) =>
    trials.flatMap(({ id }) => all.filter((one) => one.id === id));
  return {
    bosses: inOrder(BOSS_TRIALS, shares.flatMap(({ bosses }) => bosses)),
    wild: inOrder(ZONE_TRIALS, shares.flatMap(({ wild }) => wild)),
  };
}

if (process.argv[1] === here && process.send !== undefined) {
  const [part = 0, parts = 1] = process.argv.slice(2).map(Number);
  const trials = {
    bosses: shareOf(BOSS_TRIALS, part, parts),
    zones: shareOf(ZONE_TRIALS, part, parts),
  };
  process.send(weigh(buildContent(), FIGHTS, trials));
}
