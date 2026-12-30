import { expect, test, type Page } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { Player } from './player';

const VILLAGE: Partial<GameState> = {
  position: { mapId: 'hearthmere', x: 28, y: 14, facing: 'down' },
  flags: { 'has-blade': true, 'cellar-open': true },
};

/** The menu stands still at its first line, and the map is four lines further down. */
const TO_THE_MAP = ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'];

test('the map learns the name of a house as soon as somebody has been inside', async ({ page }) => {
  const player = await Player.resume(page, VILLAGE);
  const { spoken } = player;
  await player.press('Escape', ...TO_THE_MAP);
  await expect(spoken).toHaveText(/^Map\. Aldermere Vale\. Here\. .+ of you\. Map of Hearthmere$/);

  /** Every line of the list, as it is read out. */
  const lines = async (): Promise<readonly string[]> => {
    const since = (await player.heard()).length;
    const heard = async (): Promise<readonly string[]> => player.heard(since);
    do {
      await player.press('ArrowDown');
    } while (new Set(await heard()).size === (await heard()).length);
    return heard();
  };
  const before = (await lines()).join(' | ');
  expect(before).toContain('Shrine');
  expect(before).toContain('Not on the map yet: Door. ');
  expect(before).not.toContain('Smithy');
  await player.press('Escape', 'Escape');

  await player.walkTo('smithy');
  await player.walkTo('hearthmere');
  await player.press('Escape', ...TO_THE_MAP);
  await expect(spoken).toContainText('Map of Hearthmere');
  expect((await lines()).join(' | ')).toContain('Hearthmere Smithy: Shop. Right beside you.');

  // The other tab knows the region, and the village in it, but tells nothing of the rest of the world.
  await player.press('ArrowRight');
  await expect(spoken).toContainText('Everywhere. Aldermere Vale');
  await player.press('Enter');
  await expect(spoken).toContainText('Hearthmere: Here. ');
  await player.press('ArrowDown');
  await expect(spoken).toContainText('Hearthmere: Here. ');
  await player.press('Escape', 'Escape', 'Escape');
  await expect(spoken).toHaveText('');

  // What was seen is kept with the game.
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
  expect(Object.keys(player.state.seen).toSorted()).toEqual(['hearthmere', 'smithy']);
});

test('the map can be read with the buttons on the screen', async ({ page, browser }) => {
  // The same page once more, on something with a touch screen.
  const { baseURL = '' } = test.info().project.use;
  const phone = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await page.close();
  const touched: Page = await phone.newPage();
  const player = await Player.resume(touched, VILLAGE);
  player.hasThumbs = true;
  await player.press('Escape', ...TO_THE_MAP);
  await expect(player.spoken).toContainText('Map of Hearthmere');
  await player.press('ArrowRight');
  await expect(player.spoken).toContainText('Everywhere. Aldermere Vale');
  await player.press('Enter');
  await expect(player.spoken).toContainText('Hearthmere: Here. ');
  await player.press('Escape');
  await expect(player.spoken).toContainText('Aldermere Vale');
  await phone.close();
});

test('the map can be read with a gamepad', async ({ page }) => {
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    const pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons };
    Object.assign(window, { pad });
    Object.assign(navigator, { getGamepads: () => [pad] });
  });
  const { spoken } = await Player.resume(page, VILLAGE);
  const [BOTTOM, RIGHT, SELECT, START, DOWN, EAST] = [0, 1, 8, 9, 13, 15] as const;
  for (const button of [START, DOWN, DOWN, DOWN, DOWN, BOTTOM]) {
    await use(page, button);
  }
  await expect(spoken).toContainText('Map of Hearthmere');
  await use(page, DOWN);
  await expect(spoken).toHaveText(/ of you\.$/);
  await use(page, EAST);
  await expect(spoken).toContainText('Everywhere. Aldermere Vale');
  await use(page, BOTTOM);
  await expect(spoken).toContainText('Hearthmere: Here. ');
  await use(page, RIGHT);
  await use(page, RIGHT);
  await expect(spoken).toContainText('Menu');
  // There is also a button for the map alone, which closes it as well.
  await use(page, RIGHT);
  await use(page, SELECT);
  await expect(spoken).toContainText('Map of Hearthmere');
  await use(page, SELECT);
  await expect(spoken).toHaveText('');
});

/** Holds a button of the gamepad for a moment. */
const use = async (page: Page, button: number): Promise<void> => {
  for (const isDown of [true, false]) {
    await page.evaluate(
      ([at, isHeld]) => {
        const { pad } = window as unknown as { pad: { buttons: { pressed: boolean }[] } };
        pad.buttons[at] = { pressed: isHeld };
      },
      [button, isDown] as const,
    );
    await page.waitForTimeout(80);
  }
};
