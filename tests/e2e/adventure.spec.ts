import { expect, test } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { newHero, newPiece, xpForLevel } from '../../src/core/party/hero';
import { content, Player } from './player';

test('buy, fight, drink, save, and go on after closing the page', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.begin(page);
  await player.visit('brannoc');
  await player.visit('joss');
  expect(player.state.bag['minor-potion']).toBe(5);
  await player.visit('tilda');
  await player.visit('cellar-chest-lid');
  await player.visit('cellar-chest-coins');
  expect(player.state.party[0]?.xp).toBeGreaterThan(0);

  // The lid from the chest becomes a shield.
  await player.press('Escape');
  await expect(player.spoken).toContainText('Items');
  await player.press('ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown');
  await expect(player.spoken).toContainText('Shield');
  await player.press('Enter');
  await expect(player.spoken).toContainText('Pot Lid');
  await player.press('Enter');
  player.do({ type: 'equip', hero: 0, slot: 'shield', piece: 0 });
  await player.press('Escape');
  await expect(player.spoken).toContainText('Menu');

  await player.press('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Slot 1: Empty');
  await player.press('Enter');
  await expect(player.spoken).toContainText('Saved.');
  expect(await player.saved('save-1')).toEqual(player.state);

  await page.reload();
  await expect(player.spoken).toHaveText(/Continue$/);
  await player.press('ArrowDown', 'ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Slot 1');
  await player.press('Enter');
  await expect(player.spoken).toHaveText('Mill Cellars');
  await page.waitForTimeout(900);
  await player.walkTo('mill');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});

const READY = {
  position: { mapId: 'barrow-nest', x: 8, y: 11, facing: 'up' },
  shrine: { mapId: 'old-barrow', x: 22, y: 17, facing: 'up' },
  flags: { 'has-blade': true, 'cellar-open': true },
  gold: 100,
} satisfies Partial<GameState>;

/** Rowan, ready for the first boss and a little more. */
const prepared = (): Partial<GameState> => {
  const xp = xpForLevel(8);
  const gear = {
    weapon: newPiece('iron-sword'),
    armour: newPiece('padded-coat'),
    shield: newPiece('oak-shield'),
    charm: null,
  };
  const party = [{ ...newHero(content, 'rowan'), xp, gear, hp: 72, mp: 17 }];
  return { ...READY, party, bag: { 'minor-potion': 5 } };
};

test('Gnawbrand can be beaten', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, prepared());
  await player.visit('gnawbrand');
  expect(player.state.flags).toMatchObject({ 'beat-gnawbrand': true });
  await player.visit('scabbard');
  expect(player.state.bag['kings-scabbard']).toBe(1);
  await player.walkTo('old-barrow');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});

test('Hard is kept for the next visit, and then every blow is as hard as it should be', async ({ page }) => {
  test.setTimeout(150_000);
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.open(page);
  const spoken = page.locator('#spoken');
  for (const key of ['ArrowUp', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']) {
    await page.keyboard.press(key, { delay: 40 });
  }
  await expect(spoken).toContainText('Difficulty: Normal');
  await page.keyboard.press('ArrowRight', { delay: 40 });
  await expect(spoken).toContainText('Difficulty: Hard');

  // This opens the page again, and compares all harm on the screen with the rules.
  const player = await Player.resume(page, prepared());
  player.difficulty = 'hard';
  await player.visit('gnawbrand');
  expect(player.state.flags).toMatchObject({ 'beat-gnawbrand': true });
});

test('a defeat ends at the last shrine, and costs a quarter of the gold', async ({ page }) => {
  const player = await Player.resume(page, READY);
  await player.walkTo('barrow-nest', ({ y }) => y === 8);
  await player.step('up');
  expect(player.state).toMatchObject({ position: { mapId: 'old-barrow' }, gold: 75 });
  expect(player.state.flags).not.toHaveProperty('beat-gnawbrand');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
  await player.walkTo('barrow-nest');
});
