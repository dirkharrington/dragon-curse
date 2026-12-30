import { describe, expect, it } from 'vitest';

import { DIFFICULTIES } from '../../src/core/battle/difficulty';
import { startBattle } from '../../src/core/battle/fight';
import { perform } from '../../src/core/engine';
import { powerOf, type Hero } from '../../src/core/party/hero';
import { createRng } from '../../src/core/rng/rng';
import type { GameEvent } from '../../src/core/state/events';
import { newGame, type GameState } from '../../src/core/state/state';
import { buildContent } from '../../tools/content/build';
import { replyTo } from '../../tools/play/tactics';

const content = buildContent();
const TRIES = 200;

/** One lesson from the beginning to the end, as the events of each round. */
const attend = (enemyId: string, seed: number, difficulty: (typeof DIFFICULTIES)[number]) => {
  const formation = { foes: [enemyId], background: 'smithy', canFlee: false };
  let state: GameState = startBattle(content, { ...newGame(content, 1), rng: createRng(seed) }, formation).state;
  const rounds: { readonly events: readonly GameEvent[]; readonly health: number }[] = [];
  while (state.battle !== null) {
    const { hp } = state.party[0] as Hero;
    const { state: after, events } = perform(content, state, replyTo(content, state, false, difficulty));
    rounds.push({ events, health: hp / powerOf(content, state.party[0] as Hero).maxHp });
    state = after;
  }
  return rounds;
};

const saidBy = (events: readonly GameEvent[], side: 'party' | 'foes'): number =>
  events.findIndex((event) => event.type === 'skillUsed' && event.who.side === side);

describe('the lessons in the smithy', () => {
  it('are always the same, however lucky somebody is and however hard the game', () => {
    const bruises: number[] = [];
    for (const difficulty of DIFFICULTIES) {
      for (let seed = 0; seed < TRIES; seed += 1) {
        const [strike, guard, drink, finish] = attend('dummy', seed, difficulty);
        // Rowan is quicker than a sack.
        expect(saidBy(strike?.events ?? [], 'party')).toBeLessThan(saidBy(strike?.events ?? [], 'foes'));
        expect(guard?.events).toContainEqual(expect.objectContaining({ type: 'guarded' }));
        // There is something to drink the potion for, and it does not look like the end.
        bruises.push(drink?.health ?? 0);
        expect(drink?.events).toContainEqual(expect.objectContaining({ type: 'healed' }));
        expect(finish?.events).toContainEqual({ type: 'fell', who: { side: 'foes', index: 0 } });

        const [first, breaking, away] = attend('dummy-lid', seed, difficulty);
        expect(first?.events).toContainEqual(expect.objectContaining({ type: 'coverRaised' }));
        expect(breaking?.events).toContainEqual(expect.objectContaining({ type: 'coverBroken' }));
        expect(away?.events).toEqual([{ type: 'battleEnded', result: 'fled' }]);
      }
    }
    expect(Math.min(...bruises)).toBeGreaterThan(0.2);
    expect(Math.max(...bruises)).toBeLessThan(0.85);
  });
});
