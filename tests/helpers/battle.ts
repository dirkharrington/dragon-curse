import type { BattleEvent, Order } from '../../src/core/battle/battle';
import { startBattle } from '../../src/core/battle/fight';
import { newHero, xpForLevel, type Hero } from '../../src/core/party/hero';
import { createRng } from '../../src/core/rng/rng';
import type { GameEvent } from '../../src/core/state/events';
import type { GameState } from '../../src/core/state/state';
import type { GameContent } from '../../src/content/types';
import { makeState } from './world';

export const ATTACK_FIRST: Order = { type: 'skill', skillId: 'attack', target: 0 };
export const GUARD_UP: Order = { type: 'guard' };

/** Uses a skill or an item on a target. */
export const cast = (skillId: string, target = 0): Order => ({ type: 'skill', skillId, target });
export const drink = (itemId: string, target = 0): Order => ({ type: 'item', itemId, target });

/** A hero on a level, with some of it changed. */
export const hero = (content: GameContent, id: string, level = 1, changes: Partial<Hero> = {}): Hero => {
  const fresh = newHero(content, id);
  return { ...fresh, xp: xpForLevel(level), ...changes };
};

/** A battle that has just begun. */
export const battleWith = (
  content: GameContent,
  foes: readonly string[],
  changes: Partial<GameState> = {},
  canFlee = true,
): GameState =>
  startBattle(content, makeState(content, changes), { foes, background: 'cellar', canFlee }).state;

/** Every event of one type. */
export const eventsOf = <T extends GameEvent['type']>(
  events: readonly GameEvent[],
  type: T,
): Extract<GameEvent, { type: T }>[] =>
  events.filter((event): event is Extract<GameEvent, { type: T }> => event.type === type);

/** Tries one seed after another until something happens, so that luck can be tested. */
export function withLuck<T>(attempt: (rng: GameState['rng']) => T, isWanted: (result: T) => boolean): T {
  for (let seed = 0; seed < 2000; seed += 1) {
    const result = attempt(createRng(seed));
    if (isWanted(result)) {
      return result;
    }
  }
  throw new Error('No seed out of 2000 did what the test waits for');
}

export type HurtEvent = Extract<BattleEvent, { type: 'hurt' }>;
