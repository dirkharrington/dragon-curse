import { expect, test } from '@playwright/test';

import { listBuild } from '../../tools/vite/offlinePlugin';
import { Player } from './player';

/** The address of the game on the internet. GitHub sets it after putting a version online. */
const LIVE = process.env['LIVE_SITE'];
const DIST = new URL('../../dist', import.meta.url).pathname;

test.use({ serviceWorkers: 'allow' });
test.skip(LIVE === undefined, 'needs LIVE_SITE');

test('the game that is online is this one, and goes on without a connection', async ({ page, context }) => {
  test.setTimeout(300_000);
  // Without this, an empty address would quietly test the copy on this computer.
  expect(LIVE).toMatch(/^https?:\/\/.+\/$/);
  const address = `${LIVE as string}?seed=7`;
  // It can take a while until every machine that serves the site has the new version.
  await expect(async () => {
    await Player.open(page, address);
    const kept = await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      return window.caches.keys();
    });
    expect(kept).toEqual([`dragon-curse/${listBuild(DIST).version}`]);
  }).toPass({ timeout: 240_000, intervals: [5_000] });

  await context.setOffline(true);
  const player = await Player.begin(page, address);
  await player.visit('brannoc', 1);
  await player.walkTo('hearthmere');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});
