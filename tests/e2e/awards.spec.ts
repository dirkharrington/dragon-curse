import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { picturesAtRest, watchCard } from './card';
import { Player } from './player';

const SOLES = 'Award: New Soles';
const SOMEBODY = 'Award: Somebody Had To. It was only supposed to be a delivery.';
/** How long a sign can be seen, and a little longer. */
const SIGN_MS = 4500;
/** Until the rays of a big show stand still, once the name is there. */
const REST_MS = 3600;
/** One step to the right, and the second chapter begins. */
const AT_THE_BRIDGE = {
  position: { mapId: 'vale', x: 52, y: 22, facing: 'right' },
  flags: { 'king-cursed': true, 'sent-east': true },
} as const;
const AT_THE_DOOR = { mapId: 'hearthmere', x: 16, y: 18, facing: 'down' } as const;

test('an award stays with the player, whichever game they play and wherever they play it', async ({ page, browser }) => {
  const player = await Player.resume(page, { position: AT_THE_DOOR, steps: 9_998 }, {}, 'proven');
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
  const start = { position: { mapId: 'inn', x: 3, y: 5, facing: 'down' }, steps: 9_999 } as const;
  const player = await Player.resume(page, start, {}, 'proven');
  await player.step('down');
  await expect(player.spoken).toHaveText(SOLES);
  await expect(page).toHaveScreenshot('award.png');
  await page.waitForTimeout(SIGN_MS);
  await expect(page).toHaveScreenshot('award-gone.png');
});

test('a game from before there were awards has already earned some of them', async ({ page }) => {
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.store(page, 'autosave', readFileSync('tests/saves/version-1-5-story.json', 'utf8'));
  await Player.open(page);
  const spoken = page.locator('#spoken');
  const goOn = async (): Promise<void> => {
    await expect(spoken).toHaveText('Awards: 12 of 40. Endings: 1 of 2. Continue');
    await page.keyboard.press('Enter', { delay: 50 });
  };
  await goOn();
  await expect(spoken).toHaveText('12 awards. The Journal has the list.', { timeout: 10_000 });
  await expect(page).toHaveScreenshot('award-many.png');
  // Whoever leaves without closing it sees it again at the next visit, and then never again.
  await page.reload();
  await goOn();
  await expect(spoken).toHaveText('12 awards. The Journal has the list.', { timeout: 10_000 });
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter', { delay: 50 });
  await expect(spoken).toHaveText('');
  await page.reload();
  await goOn();
  await page.waitForTimeout(5000);
  await expect(spoken).not.toContainText('awards');
});

test('a chapter ends with a show that leaves when somebody has seen it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await watchCard(page);
  const player = await Player.resume(page, AT_THE_BRIDGE, {}, 'proven');
  await player.step('right');
  await expect(player.spoken).toHaveText(SOMEBODY);
  // Somebody who is still walking closes nothing, and the first press only leads to the end.
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter', { delay: 50 });
  await page.waitForTimeout(200);
  await expect(player.spoken).toHaveText(SOMEBODY);
  await page.keyboard.up('ArrowRight');
  // The rays come to rest, and then only the arrow blinks.
  await page.waitForTimeout(REST_MS);
  expect(await picturesAtRest(page)).toBeLessThanOrEqual(8);
  // Not the lowest part of the picture, because the arrow blinks there.
  const { x, y, width, height } = (await page.locator('canvas').boundingBox()) as { x: number; y: number; width: number; height: number };
  await expect(page).toHaveScreenshot('award-grand.png', { clip: { x, y, width, height: height * 0.85 } });
  await player.press('Enter');
  await expect(player.spoken).toHaveText('');
  // The hero can walk on, as far as the next part of the world.
  await player.walkTo('thornwood');
  expect((await player.heard()).filter((text) => text === SOMEBODY)).toHaveLength(1);
});
