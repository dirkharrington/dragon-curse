import { describe, expect, it } from 'vitest';

import { buildContent } from '../../tools/content/build';
import { BOSS_TRIALS, complaints, weigh, ZONE_TRIALS } from '../../tools/play/trials';

/** All of them may take this many milliseconds. How fast the computer is, is not what is tested. */
const LONGEST = 600_000;

/** How many files share the bosses, and how many share the wild creatures. */
const PARTS = { bosses: 5, wild: 2 } as const;

/**
 * Fights many battles against some bosses, or against everything that lives in the wild.
 * That takes long, so every file that calls this has a part of it, and the files run side by side.
 */
export function expectFairFights(who: keyof typeof PARTS, part: number): void {
  const isMine = (_trial: unknown, index: number): boolean => index % PARTS[who] === part - 1;
  const bosses = who === 'bosses' ? BOSS_TRIALS.filter(isMine) : [];
  const zones = who === 'wild' ? ZONE_TRIALS.filter(isMine) : [];
  describe(`${who === 'wild' ? 'the fights in the wild' : 'the bosses'}, part ${part}`, () => {
    it('are neither too hard nor too easy', { timeout: LONGEST }, () => {
      const balance = weigh(buildContent(), { boss: 1000, wild: 200 }, { bosses, zones });
      expect(balance.bosses.length + balance.wild.length).toBeGreaterThan(0);
      expect(complaints(balance)).toEqual([]);
    });
  });
}
