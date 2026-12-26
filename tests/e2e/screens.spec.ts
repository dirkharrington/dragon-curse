import { expect, test, type Page } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { Player } from './player';

/** The name of a place is shown for this long. */
const BANNER_MS = 2800;

const picture = async (page: Page, name: string): Promise<void> => {
  await page.waitForTimeout(100);
  await expect(page).toHaveScreenshot(`${name}.png`);
};

const piece = (itemId: string): { itemId: string } => ({ itemId });

/** Somebody who has been around for a while. */
const SEASONED: Partial<GameState> = {
  position: { mapId: 'smithy', x: 5, y: 5, facing: 'down' },
  flags: { 'has-blade': true, 'cellar-open': true },
  party: [
    {
      id: 'rowan',
      xp: 210,
      hp: 31,
      mp: 9,
      gear: { weapon: piece('boar-spear'), armour: piece('leather-apron'), shield: null, charm: null },
    },
  ],
  bag: { 'minor-potion': 4, potion: 1, antidote: 2, 'kings-blade': 1, 'lost-ember': 1 },
  armoury: [piece('pot-lid'), piece('smiths-hammer'), piece('iron-sword')],
  gold: 230,
};

test.describe('the screens look as approved', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime('2026-01-05T09:30:00Z');
  });

  test('title and settings', async ({ page }) => {
    await Player.open(page);
    await page.waitForTimeout(300);
    await picture(page, 'title');
    await page.keyboard.press('ArrowUp', { delay: 40 });
    await page.keyboard.press('Enter', { delay: 40 });
    await expect(page.locator('#spoken')).toContainText('Text speed: Normal');
    await picture(page, 'settings');
  });

  test('field and dialogue', async ({ page }) => {
    const player = await Player.begin(page);
    await player.walkTo('smithy', ({ x, y }) => x === 5 && y === 5);
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'smithy');
    await player.walkTo('hearthmere', ({ x, y }) => x === 21 && y === 16);
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'village');
    await player.walkTo('hearthmere', ({ x, y }) => x === 20 && y === 16);
    await player.press('ArrowUp', 'Enter');
    await expect(player.spoken).toContainText('The water is black');
    await picture(page, 'dialogue');
  });

  test('the pages of the menu', async ({ page }) => {
    const player = await Player.resume(page, SEASONED);
    await player.press('Escape');
    await expect(player.spoken).toContainText('Items');
    await picture(page, 'menu');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Minor Potion');
    await picture(page, 'items');
    await player.press('Escape', 'ArrowDown', 'Enter', 'Enter', 'ArrowDown');
    await expect(player.spoken).toContainText('Iron Sword');
    await picture(page, 'equipment');
    await player.press('Escape', 'Escape', 'ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Hammer Blow');
    await picture(page, 'skills');
    await player.press('Escape', 'ArrowDown', 'Enter', 'Enter');
    await expect(player.spoken).toContainText('Saved.');
    await picture(page, 'save');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Replace what is in Slot 1?');
    await picture(page, 'question');
  });

  test('a shop', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SEASONED,
      position: { mapId: 'smithy', x: 5, y: 4, facing: 'left' },
      flags: { 'has-blade': true },
    });
    await player.press('Enter');
    await expect(player.spoken).toContainText('Brannoc');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Show me');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Hearthmere Smithy');
    await player.press('ArrowDown', 'ArrowDown');
    await expect(player.spoken).toContainText('Padded Coat');
    await picture(page, 'shop');
    await player.press('ArrowUp', 'ArrowUp', 'Enter', 'ArrowUp');
    await expect(player.spoken).toContainText('Buy Boar Spear: 2');
    await picture(page, 'shop-count');
  });

  test('a battle', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SEASONED,
      position: { mapId: 'old-barrow', x: 6, y: 15, facing: 'down' },
      untilBattle: 1,
    });
    await player.press('ArrowRight');
    await expect(player.spoken).toHaveText(/\. Attack$/);
    await picture(page, 'battle');
    await player.press('ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Hammer Blow');
    await picture(page, 'battle-skills');
    await player.press('Escape', 'ArrowUp', 'Enter');
    await expect(player.spoken).not.toHaveText('Attack');
    await picture(page, 'battle-target');
  });

  test('the boss', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SEASONED,
      position: { mapId: 'barrow-nest', x: 8, y: 9, facing: 'up' },
    });
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'nest');
    await player.press('ArrowUp');
    await page.waitForTimeout(200);
    await player.press('ArrowUp');
    for (const words of ['A heap of straw', 'The heap breathes', 'It is a rat']) {
      await expect(player.spoken).toContainText(words);
      await page.waitForTimeout(40);
      await player.press('Enter');
    }
    await expect(player.spoken).toHaveText(/\. Attack$/);
    await picture(page, 'boss');
  });
});

test('settings are kept for the next visit', async ({ page }) => {
  await Player.open(page);
  const spoken = page.locator('#spoken');
  await page.keyboard.press('ArrowUp', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await expect(spoken).toContainText('Text speed: Normal');
  await page.keyboard.press('ArrowRight', { delay: 40 });
  await expect(spoken).toContainText('Text speed: Fast');
  await page.reload();
  await expect(spoken).toHaveText('New Game');
  await page.keyboard.press('ArrowUp', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await expect(spoken).toContainText('Text speed: Fast');
});
