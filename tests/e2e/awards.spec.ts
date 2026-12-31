import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { THEME } from '../../src/game/ui/theme';
import { Player } from './player';

const SOLES = 'Award: New Soles';
const AT_THE_DOOR = { mapId: 'hearthmere', x: 16, y: 18, facing: 'down' } as const;

test('an award stays with the player, whichever game they play and wherever they play it', async ({ page, browser }) => {
  const player = await Player.resume(page, { position: AT_THE_DOOR, steps: 9_998 });
  await player.walkTo('mill');
  await expect.poll(() => player.heard()).toContain(SOLES);

  // Another slot knows it as well, and so does the text that leads to another device.
  await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Slot 1: Empty');
  await player.press('Enter');
  await expect(player.spoken).toContainText('Saved.');
  await player.press('ArrowUp');
  await expect(player.spoken).toContainText('Export');
  await player.press('Enter');
  const text = await page.getByRole('textbox').inputValue();

  await page.reload();
  await expect(player.spoken).toHaveText('Awards: 1 of 40. Continue');
  // A new game has walked no steps at all, and a browser may lose every game.
  await player.press('ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Dawn over Hearthmere');
  await page.evaluate(() => {
    localStorage.removeItem('dragon-curse/save-1');
    // This test puts the first save back at every visit, unless there is something in its place.
    localStorage.setItem('dragon-curse/autosave', 'nothing');
  });
  await page.reload();
  await expect(player.spoken).toHaveText('Awards: 1 of 40. New Game');

  const other = await browser.newPage();
  await Player.store(other, 'settings', '{"textSpeed":"instant"}');
  await other.goto('/?seed=7');
  const spoken = other.locator('#spoken');
  await expect(spoken).toHaveText('New Game');
  for (const key of ['ArrowDown', 'Enter', 'ArrowUp', 'Enter']) {
    await other.keyboard.press(key, { delay: 50 });
    await other.waitForTimeout(100);
  }
  await other.getByRole('textbox').fill(text);
  await other.getByRole('button', { name: 'Import' }).click();
  await expect(spoken).toHaveText(SOLES, { timeout: 10_000 });
  await other.close();
});

test('a sign shows what was won, and leaves again', async ({ page }) => {
  const player = await Player.resume(page, { position: { mapId: 'inn', x: 3, y: 5, facing: 'down' }, steps: 9_999 });
  await player.step('down');
  await expect(player.spoken).toHaveText(SOLES);
  await page.waitForTimeout(THEME.time.bannerSlide * 2);
  await expect(page).toHaveScreenshot('award.png');
  await page.waitForTimeout(THEME.time.banner + THEME.time.bannerSlide);
  await expect(page).toHaveScreenshot('award-gone.png');
});

test('a game from before there were awards has already earned some of them', async ({ page }) => {
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.store(page, 'autosave', readFileSync('tests/saves/version-1-5-story.json', 'utf8'));
  await Player.open(page);
  const spoken = page.locator('#spoken');
  await expect(spoken).toHaveText('Awards: 12 of 40. Endings: 1 of 2. Continue');
  await page.keyboard.press('Enter', { delay: 50 });
  await expect(spoken).toHaveText('12 awards. The Journal has the list.', { timeout: 10_000 });
  // Whoever leaves before they could read it hears it again at the next visit, and then never again.
  await page.reload();
  await expect(spoken).toHaveText('Awards: 12 of 40. Endings: 1 of 2. Continue');
  await page.keyboard.press('Enter', { delay: 50 });
  await expect(spoken).toHaveText('12 awards. The Journal has the list.', { timeout: 10_000 });
  await page.waitForTimeout(THEME.time.banner + THEME.time.bannerSlide * 2);
  await page.reload();
  await expect(spoken).toHaveText('Awards: 12 of 40. Endings: 1 of 2. Continue');
  await page.keyboard.press('Enter', { delay: 50 });
  await page.waitForTimeout(5000);
  await expect(spoken).not.toContainText('awards');
});
