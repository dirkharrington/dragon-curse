import { describe, expect, it } from 'vitest';

import { buildContent } from '../../tools/content/build';
import { BOSS_TRIALS, complaints, weigh, ZONE_TRIALS } from '../../tools/play/trials';

/** How many files share the bosses. */
const PARTS = 2;

/**
 * Fights many battles against some bosses, or against everything that lives in the wild.
 * That takes long, so every file that calls this has a part of it, and the files run side by side.
 */
export function expectFairFights(part: number | 'wild'): void {
  const bosses = BOSS_TRIALS.filter((_trial, index) => index % PARTS === part);
  const zones = part === 'wild' ? ZONE_TRIALS : [];
  describe(part === 'wild' ? 'the fights in the wild' : `the bosses, part ${part + 1}`, () => {
    it('are neither too hard nor too easy', { timeout: 180_000 }, () => {
      const balance = weigh(buildContent(), { boss: 1000, wild: 200 }, { bosses, zones });
      expect(balance.bosses.length + balance.wild.length).toBeGreaterThan(0);
      expect(complaints(balance)).toEqual([]);
    });
  });
}
