import { newHero, newPiece, powerOf, xpForLevel, type Hero } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { content } from './player';

/** What has happened in the story so far. */
export const flags = (...names: readonly string[]): GameState['flags'] =>
  Object.fromEntries(names.map((name) => [name, true]));

/** A hero on a level, rested, and in the given gear. */
export const ready = (id: string, level: number, gear: Readonly<Record<string, string>>): Hero => {
  const fresh = newHero(content, id);
  const worn = Object.fromEntries(Object.entries(gear).map(([slot, itemId]) => [slot, newPiece(itemId)]));
  const hero = { ...fresh, xp: xpForLevel(level), gear: { ...fresh.gear, ...worn } };
  const { maxHp, maxMp } = powerOf(content, hero);
  return { ...hero, hp: maxHp, mp: maxMp };
};
