import { expect, test, type Locator } from '@playwright/test';

const boxOf = async (locator: Locator): Promise<{ x: number; width: number }> => {
  const box = await locator.boundingBox();
  if (box === null) {
    throw new Error('It is not on the page');
  }
  return box;
};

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
  await expect(page.locator('#pad .buttons button')).toHaveText(['Menu', 'OK']);
  const picture = await boxOf(page.locator('#game canvas'));
  for (const name of ['Up', 'Left', 'Right', 'Down', 'Menu', 'OK']) {
    const button = page.getByRole('button', { name });
    await expect(button).toBeInViewport({ ratio: 1 });
    const { x, width } = await boxOf(button);
    const isBeside = x + width <= picture.x || x >= picture.x + picture.width;
    expect(isBeside, `${name} covers the picture`).toBe(true);
  }
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('phone-sideways.png');
});
