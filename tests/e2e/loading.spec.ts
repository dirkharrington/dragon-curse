import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { expect, test } from '@playwright/test';

import { Player } from './player';

const DIST = new URL('../../dist', import.meta.url).pathname;
const TEXTS = ['.css', '.html', '.js', '.json', '.xml'];
const MOST_BYTES = 2_000_000;

test('the page says that it is loading until the title appears', async ({ page }) => {
  let arrive = (): void => undefined;
  const isHere = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  await page.route('**/sprites.png', async (route) => {
    await isHere;
    await route.continue();
  });
  await page.goto('/?seed=7');
  const note = page.getByRole('status');
  await expect(note).toHaveText('Loading');
  await expect(note).toBeInViewport();
  arrive();
  await expect(page.locator('#spoken')).toHaveText('New Game');
  await expect(note).toBeHidden();
});

test('when nothing arrives any more, the page offers to try again', async ({ page }) => {
  let isStalled = true;
  await page.clock.install();
  await page.route('**/sprites.png', async (route) => {
    if (!isStalled) {
      await route.continue();
    }
  });
  await page.goto('/?seed=7');
  const again = page.getByRole('button', { name: 'Try again' });
  await page.clock.runFor(19_000);
  await expect(page.getByRole('status')).toHaveText('Loading');
  await expect(again).toBeHidden();
  await page.clock.runFor(2000);
  await expect(page.getByText('This is taking longer than usual.')).toBeVisible();
  await expect(page.getByText('Loading', { exact: true })).toBeVisible();
  isStalled = false;
  await page.clock.resume();
  await again.click();
  await expect(page.locator('#spoken')).toHaveText('New Game');
});

const FILES = [
  ...['sprites.png', 'others.bin', 'pictures.json', 'tiles.json', 'font.xml', 'index-*.js', 'index-*.css'],
  ...['maps-*.json', 'story-*.json', 'music-*.json'],
];

for (const file of FILES.map((name) => `assets/${name}`)) {
  test(`without ${file} the page says what to do, and trying again helps`, async ({ page }) => {
    const address = `**/${file}`;
    await page.route(address, (route) => route.abort());
    await page.goto('/?seed=7');
    await expect(page.getByRole('alert')).toContainText('Check your connection, then try again.');
    await expect(page.getByText('Loading', { exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
    await page.unroute(address);
    await page.keyboard.press('Enter');
    await expect(page.locator('#spoken')).toHaveText('New Game');
    await expect(page.getByRole('alert')).toBeHidden();
  });
}

test('pictures arrive on the screen the right way up, in every browser', async ({ page }) => {
  await Player.open(page);
  await expect(page.getByRole('status')).toBeHidden();
  /** How much of the left edge of the title looks as it was drawn, from 0 to 1. */
  const alike = async (): Promise<number> => {
    const shot = (await page.locator('canvas').screenshot()).toString('base64');
    return page.evaluate(async (screen) => {
      const [width, height, x] = [384, 216, 4];
      const edgeOf = async (address: string): Promise<Uint8ClampedArray> => {
        const image = new Image();
        image.src = address;
        await image.decode();
        const canvas = document.createElement('canvas');
        Object.assign(canvas, { width, height });
        const context = canvas.getContext('2d') as CanvasRenderingContext2D;
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, width, height);
        return context.getImageData(x, 0, 1, height).data;
      };
      const [seen, drawn] = await Promise.all([edgeOf(`data:image/png;base64,${screen}`), edgeOf('assets/title.png')]);
      const isNear = (value: number, index: number): boolean => Math.abs(value - (drawn[index] ?? 0)) < 12;
      return [...seen].filter(isNear).length / seen.length;
    }, shot);
  };
  await expect.poll(alike).toBeGreaterThan(0.95);
});

test('the game stays small enough for a phone on the road', () => {
  const sizes = readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    // Servers shrink texts on the way. Pictures are as small as they get.
    .map((path) => (TEXTS.includes(extname(path)) ? gzipSync(readFileSync(path)).length : statSync(path).size));
  expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(MOST_BYTES);
});

test('large text shows below the picture what is said', async ({ page }) => {
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.open(page);
  const spoken = page.locator('#spoken');
  const picture = page.locator('#game canvas');
  const heightOf = async (): Promise<number> => (await picture.boundingBox())?.height ?? 0;
  expect(await heightOf()).toBe(648);

  await page.keyboard.press('ArrowUp', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await page.keyboard.press('ArrowDown', { delay: 40 });
  await page.keyboard.press('ArrowDown', { delay: 40 });
  await expect(spoken).toContainText('Large text: Off');
  await page.keyboard.press('ArrowRight', { delay: 40 });
  await expect(spoken).toContainText('Large text: On');
  await expect(spoken).toBeInViewport({ ratio: 1 });
  await expect.poll(heightOf).toBe(432);

  await page.keyboard.press('Escape', { delay: 40 });
  await expect(spoken).toHaveText('Settings');
  await page.keyboard.press('ArrowDown', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await expect(spoken).toContainText('Dawn over Hearthmere');
  const { size, isWhole } = await spoken.evaluate((element) => ({
    size: Number.parseFloat(getComputedStyle(element).fontSize),
    isWhole: element.scrollHeight <= element.clientHeight,
  }));
  expect(size).toBeGreaterThanOrEqual(20);
  expect(isWhole).toBe(true);

  await page.reload();
  await expect(spoken).toBeInViewport({ ratio: 1 });
});
