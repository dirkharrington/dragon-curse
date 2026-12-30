import { readFileSync } from 'node:fs';

import { expect, test, type Locator, type Page } from '@playwright/test';

import { Player } from './player';

const boxOf = async (locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> => {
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
  await expect(spoken).toHaveText('Load');
  await page.getByRole('button', { name: 'Up' }).tap();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot('phone-title.png');
  await page.getByRole('button', { name: 'OK' }).tap();
  await expect(spoken).toContainText('Dawn over Hearthmere');
});

test('a thumb is enough to learn how to fight', async ({ page }) => {
  const player = await Player.begin(page);
  player.hasThumbs = true;
  await player.visit('brannoc');
  expect(player.battles).toBe(2);
  expect(player.state.bag['kings-blade']).toBe(1);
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

/** Opens the opening of the story with large text, and makes sure that nothing covers anything else. */
const readLargeText = async (page: Page): Promise<number> => {
  await Player.store(page, 'settings', '{"textSpeed":"instant","largeText":"on"}');
  await Player.open(page);
  await page.getByRole('button', { name: 'OK' }).tap();
  const spoken = page.locator('#spoken');
  await expect(spoken).toContainText('Dawn over Hearthmere');
  await expect(spoken).toBeInViewport({ ratio: 1 });
  const words = await boxOf(spoken);
  const things = [page.locator('#game canvas'), ...(await page.locator('#pad button').all())];
  for (const thing of things) {
    const { x, y, width, height } = await boxOf(thing);
    const isApart =
      x + width <= words.x || x >= words.x + words.width || y + height <= words.y + 1 || y >= words.y + words.height;
    expect(isApart, `the words cover ${await thing.evaluate((element) => element.outerHTML)}`).toBe(true);
  }
  expect(await spoken.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(true);
  return spoken.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
};

test('large text stands between the picture and the buttons', async ({ page }) => {
  expect(await readLargeText(page)).toBeGreaterThan(24);
});

test('held sideways, large text stands below the picture', async ({ page }) => {
  await page.setViewportSize({ width: 839, height: 412 });
  expect(await readLargeText(page)).toBeGreaterThanOrEqual(20);
});

test('held sideways, large text leaves the buttons of the text field in sight', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 320 });
  await Player.store(page, 'settings', '{"textSpeed":"instant","largeText":"on"}');
  await page.goto('/?seed=7');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  await page.getByRole('button', { name: 'Down' }).tap();
  await expect(page.locator('#spoken')).toHaveText('Load');
  await page.getByRole('button', { name: 'OK' }).tap();
  await page.getByRole('button', { name: 'Up' }).tap();
  await expect(page.locator('#spoken')).toContainText('Import');
  await page.getByRole('button', { name: 'OK' }).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  for (const button of await page.getByRole('dialog').getByRole('button').all()) {
    await expect(button).toBeInViewport({ ratio: 1 });
  }
});

test('a box stays open when the finger that opened it is lifted', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can hold a finger down in a test');
  // Here the box has its button for closing right where the one for OK was.
  await page.setViewportSize({ width: 360, height: 640 });
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await page.goto('/?seed=7');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  const finger = await context.newCDPSession(page);
  const press = async (name: string): Promise<void> => {
    const { x, y, width, height } = await boxOf(page.getByRole('button', { name, exact: true }));
    const touchPoints = [{ x: x + width / 2, y: y + height / 2 }];
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
    // A real finger stays for a moment.
    await page.waitForTimeout(110);
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(110);
  };
  for (const name of ['Up', 'OK', 'Up', 'Up', 'OK']) {
    await press(name);
  }
  const box = page.getByRole('dialog');
  await expect(box).toBeVisible();
  await press('Close');
  await expect(box).toBeHidden();
  // The game hears the next touch as usual.
  await press('Down');
  await expect(page.locator('#spoken')).toContainText('Back');
});

test('a report can be written with a thumb, and its buttons stay in sight', async ({ page, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'A form' }));
  await page.goto('/');
  for (const [width, height, largeText] of [[360, 640, 'off'], [740, 320, 'off'], [740, 320, 'on']] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate((settings) => {
      localStorage.setItem('dragon-curse/settings', settings);
    }, JSON.stringify({ textSpeed: 'instant', largeText }));
    await page.goto('/?seed=7');
    const spoken = page.locator('#spoken');
    await expect(spoken).toHaveText('New Game');
    await page.getByRole('button', { name: 'Up' }).tap();
    await page.getByRole('button', { name: 'OK' }).tap();
    await page.getByRole('button', { name: 'Up' }).tap();
    await page.getByRole('button', { name: 'Up' }).tap();
    await expect(spoken).toContainText('Report a problem');
    await page.getByRole('button', { name: 'OK' }).tap();
    const box = page.getByRole('dialog');
    // An iPhone makes the whole page larger as soon as somebody writes in smaller letters.
    await expect(box.getByLabel('What happened?')).toHaveCSS('font-size', largeText === 'on' ? '22px' : '16px');
    await expect(box.getByRole('checkbox')).toBeHidden();
    // Even with the least room, there is some left to write in while the box has something to say.
    await box.getByRole('link').tap();
    await expect(box.getByRole('status')).toHaveText('First say what happened.');
    const field = await boxOf(box.getByLabel('What happened?'));
    const form = await boxOf(box.locator('.form'));
    expect(Math.min(field.y + field.height, form.y + form.height) - Math.max(field.y, form.y)).toBeGreaterThan(50);
    await box.getByLabel('What happened?').tap();
    await box.getByLabel('What happened?').fill('It is dark.');
    await box.getByLabel('What should have happened?').fill('Light.');
    for (const control of [box.getByRole('link'), box.getByRole('button', { name: 'Close' })]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
    const [next] = await Promise.all([context.waitForEvent('page'), box.getByRole('link').tap()]);
    expect(new URL(next.url()).searchParams.get('expected')).toBe('Light.');
    await next.close();
  }
});

test('with a saved game to copy, there is still room for a report', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((save) => {
    localStorage.setItem('dragon-curse/settings', JSON.stringify({ textSpeed: 'instant', largeText: 'on' }));
    localStorage.setItem('dragon-curse/autosave', save);
  }, readFileSync('tests/saves/chapter-2-story.json', 'utf8'));
  for (const [width, height] of [[360, 640], [320, 568], [740, 320]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/?seed=7');
    const spoken = page.locator('#spoken');
    await expect(spoken).toHaveText('Continue');
    await page.getByRole('button', { name: 'Up' }).tap();
    await page.getByRole('button', { name: 'OK' }).tap();
    await page.getByRole('button', { name: 'Up' }).tap();
    await page.getByRole('button', { name: 'Up' }).tap();
    await expect(spoken).toContainText('Report a problem');
    await page.getByRole('button', { name: 'OK' }).tap();
    const box = page.getByRole('dialog');
    await box.getByRole('checkbox').tap();
    await expect(box.getByText('paste it into the last field')).toBeInViewport();
    for (const name of ['Copy the saved game', 'Close']) {
      await expect(box.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }
    await expect(box.getByRole('link')).toBeInViewport({ ratio: 1 });
    expect((await boxOf(box.locator('.form'))).height).toBeGreaterThan(90);
  }
});

test('a tablet held sideways gives the words what the picture leaves over', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  expect(await readLargeText(page)).toBeGreaterThan(28);
  const picture = await boxOf(page.locator('#game canvas'));
  expect((await boxOf(page.locator('#spoken'))).height).toBeGreaterThan(300);
  expect(picture.width).toBeGreaterThan(700);
});

test('without a game there are no buttons for it', async ({ page }) => {
  await page.route('**/tiles.json', (route) => route.abort());
  await page.goto('/?seed=7');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button')).toHaveText(['Try again']);
});

test('a mistake in somebody else’s script takes nothing away', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        throw new Error('This is not from the game');
      });
    });
  });
  await page.goto('/?seed=7');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  await expect(page.getByRole('alert')).toBeHidden();
  await page.getByRole('button', { name: 'Down' }).tap();
  await expect(page.locator('#spoken')).toHaveText('Load');
});

test('on the narrowest phones no button touches another', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?seed=7');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  const right = await boxOf(page.getByRole('button', { name: 'Right' }));
  const menu = await boxOf(page.getByRole('button', { name: 'Menu' }));
  expect(menu.x - (right.x + right.width)).toBeGreaterThanOrEqual(8);
});
