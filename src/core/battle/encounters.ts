import { Dice } from '../rng/rng';
import { lookup } from '../state/lookup';
import type { Outcome } from '../state/events';
import type { Content, GameState } from '../state/state';
import { startBattle } from './fight';

/**
 * Counts a step through an area where wild creatures live, and starts a battle
 * when it was the last quiet one. `rate` is how much a step counts: 1 is normal,
 * and less means fewer battles.
 */
export function riskEncounter(content: Content, state: GameState, zoneId: string, rate: number): Outcome {
  if (state.repellent > 0) {
    const repellent = state.repellent - 1;
    return {
      state: { ...state, repellent },
      events: repellent === 0 ? [{ type: 'repellentFaded' }] : [],
    };
  }
  const zone = lookup(content.zones, zoneId, 'zone');
  const dice = new Dice(state.rng);
  const left = (state.untilBattle ?? dice.int('encounter', ...zone.steps)) - rate;
  if (left > 0) {
    return { state: { ...state, untilBattle: left, rng: dice.state }, events: [] };
  }
  const { foes } = dice.weighted('encounter', zone.groups);
  return startBattle(
    content,
    { ...state, untilBattle: null, rng: dice.state },
    { foes, background: zone.background, canFlee: true },
  );
}
