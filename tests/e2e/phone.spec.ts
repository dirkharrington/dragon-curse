import { expect, test } from '@playwright/test';

test('the game can be played with a thumb', async ({ page }) => {
  await page.goto('/?seed=7');
  const spoken = page.locator('#spoken');
  await expect(spoken).toHaveText('New Game');
  await page.getByRole('button', { name: 'Down' }).tap();
  await expect(spoken).toHaveText('Settings');
  await page.getByRole('button', { name: 'Up' }).tap();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('phone-title.png');
  await page.getByRole('button', { name: 'OK' }).tap();
  await expect(spoken).toContainText('Dawn over Hearthmere');
});

test('held sideways, the buttons lie beside the picture', async ({ page }) => {
  await page.setViewportSize({ width: 839, height: 412 });
  await page.goto('/?seed=7');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  await expect(page.getByRole('button', { name: 'OK' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Menu' })).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('phone-sideways.png');
});
