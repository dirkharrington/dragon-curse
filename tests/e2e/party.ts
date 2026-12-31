import { expect, type Page } from '@playwright/test';

import { newHero, newPiece, powerOf, xpForLevel, type Hero } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { content, type Player } from './player';

/** What has happened in the story so far. */
export const flags = (...names: readonly string[]): GameState['flags'] =>
  Object.fromEntries(names.map((name) => [name, true]));

/** The same without some of it. */
export const without = (all: GameState['flags'], ...names: readonly string[]): GameState['flags'] =>
  Object.fromEntries(Object.entries(all).filter(([name]) => !names.includes(name)));

/** A hero on a level, rested, and in the given gear, which may have been upgraded. */
export const ready = (
  id: string,
  level: number,
  gear: Readonly<Record<string, string>>,
  forged = 0,
): Hero => {
  const fresh = newHero(content, id);
  const worn = Object.fromEntries(Object.entries(gear).map(([slot, itemId]) => [slot, { ...newPiece(itemId), level: forged }]));
  const hero = { ...fresh, xp: xpForLevel(level), gear: { ...fresh.gear, ...worn } };
  const { maxHp, maxMp } = powerOf(content, hero);
  return { ...hero, hp: maxHp, mp: maxMp };
};

/**
 * Saves into the first place, closes the page, and goes on from there.
 *
 * @param note What the title says before that about the endings somebody has seen. The awards come before it.
 */
export const comeBack = async (page: Page, player: Player, place: string, note = ''): Promise<void> => {
  await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toContainText('Saved.');
  expect(await player.saved('save-1')).toEqual(player.state);
  await page.reload();
  await expect(player.spoken).toHaveText(new RegExp(`^(Awards: \\d+ of 40\\. )?${note}Continue$`));
  await player.press('ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toHaveText(place);
  await page.waitForTimeout(900);
};
