import { appendFileSync, cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test, type Page } from '@playwright/test';

import { addWorker, listBuild } from '../../tools/vite/offlinePlugin';
import { Player } from './player';
import { Site } from './site';

const DIST = new URL('../../dist', import.meta.url).pathname;

test.use({ serviceWorkers: 'allow' });

/** Which versions of the game are kept on the device. */
const kept = (page: Page): Promise<string[]> => page.evaluate(() => window.caches.keys());
const shelfOf = (folder: string): string => `dragon-curse/${listBuild(folder).version}`;

/** Waits until one version answers and no other is on its way. */
const untilSettled = async (page: Page): Promise<void> => {
  const workers = (): Promise<unknown[]> =>
    page.evaluate(async () => {
      const { active, waiting, installing } = await navigator.serviceWorker.ready;
      return [active?.state, waiting, installing];
    });
  await expect.poll(workers).toEqual(['activated', null, null]);
};

/** Waits until exactly this version is kept. */
const untilKept = async (page: Page, folder: string): Promise<void> => {
  await expect.poll(() => kept(page), { timeout: 20_000 }).toEqual([shelfOf(folder)]);
  await untilSettled(page);
};

/** The same game with another title in the browser's tab. */
const nextVersion = async (title: string): Promise<string> => {
  const folder = mkdtempSync(join(tmpdir(), 'dragon-curse-'));
  cpSync(DIST, folder, { recursive: true });
  const page = join(folder, 'index.html');
  writeFileSync(page, readFileSync(page, 'utf8').replace('<title>Dragon Curse', `<title>${title}`));
  await addWorker(folder);
  return folder;
};

test('the game runs in a folder of a site, and goes on without a connection', async ({ page }) => {
  const site = await Site.open(DIST);
  const address = `${site.address}?seed=7`;
  const failures: string[] = [];
  page.on('response', (response) => {
    const url = response.url();
    // Phaser makes pictures in memory, which are called blob:.
    if (!response.ok() || !(url.startsWith(site.address) || url.startsWith('blob:'))) {
      failures.push(`${response.status()} ${url}`);
    }
  });
  await Player.open(page, address);
  await untilKept(page, DIST);
  expect(failures).toEqual([]);

  await site.close();
  const isOnline = await page.evaluate(() => fetch('anything-else').then(() => true, () => false));
  expect(isOnline).toBe(false);

  const player = await Player.begin(page, address);
  await player.visit('brannoc', 1);
  await player.walkTo('hearthmere');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);

  await page.reload();
  await expect(player.spoken).toHaveText(/Continue$/);
  await page.keyboard.press('Enter', { delay: 50 });
  await expect(player.spoken).toHaveText('Hearthmere');
});

test('the game can be put on a home screen', async ({ page }) => {
  const site = await Site.open(DIST);
  await Player.open(page, site.address);
  const browser = await page.context().newCDPSession(page);
  const { url, errors, data } = await browser.send('Page.getAppManifest');
  expect(url).toBe(`${site.address}manifest.webmanifest`);
  expect(errors).toEqual([]);

  const { icons } = JSON.parse(data as string) as { icons: { src: string; sizes: string }[] };
  const shown = await page.evaluate(
    async (addresses) => {
      const sizeOf = async (address: string): Promise<string> => {
        const picture = new Image();
        picture.src = address;
        await picture.decode();
        return `${picture.naturalWidth}x${picture.naturalHeight}`;
      };
      const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel~=icon], link[rel=apple-touch-icon]')];
      return Promise.all([...links.map(({ href }) => href), ...addresses].map(sizeOf));
    },
    icons.map(({ src }) => new URL(src, url).href),
  );
  expect(shown).toEqual(['64x64', '180x180', ...icons.map(({ sizes }) => sizes)]);
  await site.close();
});

test('a new version is fetched while the old one runs, and shows at the next visit', async ({ page }) => {
  const site = await Site.open(DIST);
  await Player.open(page, site.address);
  await untilKept(page, DIST);

  site.folder = await nextVersion('The Next Version');
  await page.reload();
  await expect(page).toHaveTitle('Dragon Curse');
  await untilKept(page, site.folder);
  await expect(page).toHaveTitle('Dragon Curse');

  await page.reload();
  await expect(page).toHaveTitle('The Next Version');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  await site.close();
});

test('a version that is only half online is not kept', async ({ page }) => {
  const site = await Site.open(DIST);
  await Player.open(page, site.address);
  await untilKept(page, DIST);

  const half = await nextVersion('Half a Version');
  const asked = page.context().waitForEvent('requestfinished', {
    predicate: (request) => request.url().endsWith('title.png') && request.serviceWorker() !== null,
  });
  appendFileSync(join(half, 'assets/title.png'), 'of another version');
  site.folder = half;
  await page.reload();
  await asked;
  await untilSettled(page);

  await site.close();
  await page.reload();
  await expect(page).toHaveTitle('Dragon Curse');
  await expect(page.locator('#spoken')).toHaveText('New Game');
});
