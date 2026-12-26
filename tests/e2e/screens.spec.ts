import { expect, test } from '@playwright/test';

import { Player } from './player';

test.describe('the screens look as approved', () => {
  test('title and settings', async ({ page }) => {
    await Player.open(page);
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot('title.png');
    await page.keyboard.press('ArrowDown', { delay: 40 });
    await page.keyboard.press('Enter', { delay: 40 });
    await expect(page.locator('#spoken')).toHaveText('Text speed: Normal. Left and right change a setting');
    await expect(page).toHaveScreenshot('settings.png');
  });

  test('field, pause menu and dialogue', async ({ page }) => {
    const player = await Player.begin(page);
    await player.walkTo(5, 5);
    // The name of the place leaves again.
    await page.waitForTimeout(2800);
    await expect(page).toHaveScreenshot('smithy.png');
    await player.press('Escape');
    await expect(player.spoken).toHaveText('Continue');
    await expect(page).toHaveScreenshot('pause.png');
    await player.press('Escape');
    await player.walkTo(6, 8);
    await player.walkTo(21, 16);
    await page.waitForTimeout(2800);
    await expect(page).toHaveScreenshot('village.png');
    await player.walkTo(20, 16);
    await player.press('ArrowUp');
    await player.press('Enter');
    await expect(player.spoken).toContainText('The water is black');
    await expect(page).toHaveScreenshot('dialogue.png');
  });
});

test('settings are kept for the next visit', async ({ page }) => {
  await Player.open(page);
  await page.keyboard.press('ArrowDown', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await page.keyboard.press('ArrowRight', { delay: 40 });
  await expect(page.locator('#spoken')).toHaveText('Text speed: Fast');
  await page.reload();
  await expect(page.locator('#spoken')).toHaveText('New Game');
  await page.keyboard.press('ArrowDown', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await expect(page.locator('#spoken')).toContainText('Text speed: Fast');
});
