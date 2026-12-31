import { expect, test } from '@playwright/test';

import { kept } from '../helpers/spire';
import { comeBack } from './party';
import { content, Player } from './player';

test('the book in the Study opens after an ending, and whoever loses in it loses nothing', async ({ page }) => {
  test.setTimeout(240_000);
  const start = kept(content, 'release-1-story');
  const weak = start.party.map((hero) => ({ ...hero, xp: 0, hp: 9 }));
  const player = await Player.resume(page, { ...start, party: weak });
  await player.visit('open-book');
  await page.waitForTimeout(900);
  await expect(page).toHaveScreenshot('second-edition.png');
  await player.visit('plate-tallow-ghost-empty');
  await player.walkTo('second-edition', ({ x, y }) => x === 11 && y === 12);
  await expect(page).toHaveScreenshot('second-edition-left.png');
  const { bag, gold, flags } = player.state;
  await player.visit('plate-halvard');
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('In the picture he puts down his sword');
  expect(player.state).toMatchObject({ bag, gold, flags });
  expect(player.state.party.map(({ hp }) => hp)).toEqual([9, 9, 9, 9]);
  await player.visit('ribbon');
  expect(player.state.position.mapId).toBe('spire-five');
  await comeBack(page, player, 'The Study', 'Endings: 1 of 2. ');
});

test('a boss is beaten once more, and leaves a mark in the picture and in the journal', async ({ page }) => {
  test.setTimeout(420_000);
  // With every award won there is no sign in front of the page.
  await Player.store(page, 'awards', JSON.stringify(content.awards.map(({ id }) => id)));
  const player = await Player.resume(page, kept(content, 'release-1-secrets'));
  await player.visit('open-book');
  while (player.state.flags['mark-isvarra'] !== true) {
    await player.visit('plate-isvarra');
  }
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('second-edition-won.png');
  await player.visit('plate-everybody');
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('second-edition-last.png');
  await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowLeft');
  await expect(player.spoken).toContainText('Rematches');
  await player.press('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown');
  await expect(player.spoken).toContainText('Isvarra: Won. Corrected: she cannot help it.');
  await expect(page).toHaveScreenshot('journal-rematches.png');
});
