import { readFileSync } from 'node:fs';

import { expect, test, type Locator, type Page } from '@playwright/test';

import { VIEW } from '../../src/game/presenters/view';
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
    await expect(spoken).toHaveText(/Continue$/);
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

for (const [width, height] of [[390, 664], [740, 320]] as const) {
  test(`every award can be read with a thumb and in large text, on ${width} x ${height}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await Player.store(page, 'settings', '{"textSpeed":"instant","largeText":"on"}');
    // With everything won, the words are at their longest.
    await Player.award(page);
    await Player.store(page, 'autosave', readFileSync('tests/saves/version-1-5-story.json', 'utf8'));
    await Player.open(page);
    const spoken = page.locator('#spoken');
    await page.getByRole('button', { name: 'OK' }).tap();
    await expect(spoken).not.toContainText('Continue');
    await page.waitForTimeout(900);
    for (const name of ['Menu, or back', 'Down', 'Down', 'Down', 'OK']) {
      await page.getByRole('button', { name, exact: true }).tap();
    }
    await expect(spoken).toContainText('Journal');
    // Three tabs to the right.
    for (let tab = 0; tab < 3; tab += 1) {
      await page.getByRole('button', { name: 'Right', exact: true }).tap();
    }
    await expect(spoken).toContainText('40 of 40. Awards. Somebody Had To');
    const read = new Set<string>();
    for (let line = 0; line < 40; line += 1) {
      read.add(await spoken.innerText());
      await expect(spoken).toBeInViewport({ ratio: 1 });
      const isWhole = await spoken.evaluate((element) => element.scrollHeight <= element.clientHeight);
      expect(isWhole, `there is no room for "${await spoken.innerText()}"`).toBe(true);
      await page.getByRole('button', { name: 'Down', exact: true }).tap();
      await page.waitForTimeout(60);
    }
    expect(read.size).toBe(40);
  });
}

for (const [width, height] of [[390, 664], [740, 320]] as const) {
  test(`a thumb closes the show at the end of a chapter, on ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const position = { mapId: 'vale', x: 52, y: 22, facing: 'right' } as const;
    const flags = { 'king-cursed': true, 'sent-east': true } as const;
    const player = await Player.resume(page, { position, flags }, {}, 'proven');
    player.hasThumbs = true;
    await player.step('right');
    const words = 'Award: Somebody Had To. It was only supposed to be a delivery.';
    await expect(player.spoken).toHaveText(words);
    await page.waitForTimeout(700);
    // One tap on the picture leads to the end, and one on the button closes it.
    const { x, y, width: across, height: down } = await boxOf(page.locator('#game canvas'));
    await page.touchscreen.tap(x + across / 2, y + down / 2);
    await page.waitForTimeout(300);
    await expect(player.spoken).toHaveText(words);
    await player.press('Enter');
    await expect(player.spoken).toHaveText('');
    // The hero can walk on, as far as the next part of the world.
    await player.walkTo('thornwood');
  });
}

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

const NAMES = ['Up', 'Left', 'Right', 'Down', 'Menu', 'OK'];
const TO_THE_BUTTONS = ['Up', 'OK', 'Up', 'Up', 'Up', 'OK'];

const tap = async (page: Page, ...names: readonly string[]): Promise<void> => {
  for (const name of names) {
    await page.getByRole('button', { name }).tap();
    // The game looks once for every picture whether something is pressed.
    await page.waitForTimeout(60);
  }
};

/** Every button is on the screen, large enough for a thumb, and apart from the others. */
const checkButtons = async (page: Page): Promise<void> => {
  const boxes = [];
  for (const name of NAMES) {
    const button = page.getByRole('button', { name });
    await expect(button).toBeInViewport({ ratio: 1 });
    boxes.push(await boxOf(button));
  }
  for (const [index, one] of boxes.entries()) {
    expect(Math.min(one.width, one.height)).toBeGreaterThanOrEqual(43.9);
    for (const other of boxes.slice(index + 1)) {
      const isApart =
        one.x + one.width <= other.x + 0.1 ||
        other.x + other.width <= one.x + 0.1 ||
        one.y + one.height <= other.y + 0.1 ||
        other.y + other.height <= one.y + 0.1;
      expect(isApart, JSON.stringify({ one, other })).toBe(true);
    }
  }
};

/** Drags a group from the middle, between its buttons, to another place on the screen. */
const drag = async (page: Page, group: '.arrows' | '.buttons', x: number, y: number): Promise<void> => {
  const { x: left, y: top, width, height } = await boxOf(page.locator(`#pad ${group}`));
  await page.mouse.move(left + width / 2, top + height / 2);
  await page.mouse.down();
  await page.mouse.move((left + width / 2 + x) / 2, (top + height / 2 + y) / 2);
  await page.mouse.move(x, y);
  await page.mouse.up();
};

test('the buttons can be larger, on the other side and somewhere else, and stay like that', async ({ page }) => {
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.open(page);
  const spoken = page.locator('#spoken');
  const usual = await boxOf(page.getByRole('button', { name: 'OK' }));
  await tap(page, ...TO_THE_BUTTONS);
  await expect(spoken).toContainText('Touch buttons. Size: Normal');
  await tap(page, 'OK', 'OK');
  await expect(spoken).toHaveText('Size: Very large. How large the buttons are. They only grow as far as they fit. Left and right change it.');
  expect((await boxOf(page.getByRole('button', { name: 'OK' }))).width).toBeGreaterThan(usual.width * 1.3);
  await checkButtons(page);

  await tap(page, 'Down', 'OK');
  await expect(spoken).toContainText('Sides: Arrows right');
  const arrows = await boxOf(page.locator('#pad .arrows'));
  expect(arrows.x).toBeGreaterThan((await boxOf(page.locator('#pad .buttons'))).x);
  await checkButtons(page);
  await expect(page).toHaveScreenshot('phone-buttons.png');

  await tap(page, 'Down', 'Down', 'Down', 'OK');
  await expect(spoken).toContainText('Drag the arrows');
  // "Done" is on the picture, a little below its middle.
  const picture = await boxOf(page.locator('#game canvas'));
  await page.touchscreen.tap(
    picture.x + (picture.width * 145) / VIEW.width,
    picture.y + (picture.height * 127) / VIEW.height,
  );
  await expect(spoken).toContainText('Move them.');
  await tap(page, 'OK');
  await expect(spoken).toContainText('Drag the arrows');
  const { width, height } = page.viewportSize() as { width: number; height: number };
  await drag(page, '.arrows', 10, 10);
  await expect(spoken).toContainText('There they are.');
  const moved = await boxOf(page.locator('#pad .arrows'));
  expect([moved.x, moved.y]).toEqual([8, 8]);
  // Somewhere that is taken already.
  await drag(page, '.buttons', 20, 20);
  await expect(spoken).toContainText('they went back');
  await checkButtons(page);
  // What is dragged does not press anything, but a tap still does.
  await tap(page, 'OK');
  await expect(spoken).toContainText('Move them.');

  // Held sideways, everything is where it always was, apart from the sides and the size.
  await page.setViewportSize({ width: height, height: width });
  await expect.poll(async () => (await boxOf(page.locator('#pad .arrows'))).x).toBeGreaterThan(height / 2);
  await checkButtons(page);
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await boxOf(page.locator('#pad .arrows'))).y).toBe(8);

  await page.reload();
  await expect(spoken).toHaveText('New Game');
  expect(await boxOf(page.locator('#pad .arrows'))).toEqual(moved);
  await checkButtons(page);
  await tap(page, 'Down');
  await expect(spoken).toHaveText('Load');
  await tap(page, 'Up', 'OK');
  await expect(spoken).toContainText('Dawn over Hearthmere');
});

test('one tap brings the usual buttons back', async ({ page }) => {
  await Player.open(page);
  const before = await Promise.all(NAMES.map((name) => boxOf(page.getByRole('button', { name }))));
  await page.evaluate(() => {
    localStorage.setItem(
      'dragon-curse/settings',
      '{"textSpeed":"instant","touchSize":"small","touchArrows":"right","touchSeeThrough":"a lot"}',
    );
    localStorage.setItem('dragon-curse/touch', '{"upright":{"round":[0.5,0.1]}}');
  });
  await page.reload();
  const spoken = page.locator('#spoken');
  await expect(spoken).toHaveText('New Game');
  await expect(page.locator('#pad .buttons')).toHaveCSS('opacity', '0.4');
  await checkButtons(page);
  await tap(page, ...TO_THE_BUTTONS, 'Up', 'Up', 'OK');
  await expect(spoken).toContainText('These are the usual buttons.');
  expect(await Promise.all(NAMES.map((name) => boxOf(page.getByRole('button', { name }))))).toEqual(before);
});

test('what lies under a button does not feel the thumb', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.store(page, 'touch', '{"upright":{"arrows":[0.5,0.2]}}');
  await Player.open(page);
  const spoken = page.locator('#spoken');
  await tap(page, 'Up', 'OK');
  await expect(spoken).toContainText('Settings. Text speed');
  // The button is over another line of the list, far below the one that the cursor goes to.
  const picture = await boxOf(page.locator('#game canvas'));
  const down = await boxOf(page.getByRole('button', { name: 'Down' }));
  const at = ((down.y + down.height / 2 - picture.y) / picture.height) * VIEW.height;
  expect(at).toBeGreaterThan(90);
  expect(at).toBeLessThan(130);
  await tap(page, 'Down');
  await page.waitForTimeout(200);
  await expect(spoken).toContainText('Battle speed');
});

test('over the picture, the buttons leave it the whole screen', async ({ page }) => {
  await page.setViewportSize({ width: 839, height: 412 });
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.open(page);
  const canvas = page.locator('#game canvas');
  const before = await boxOf(canvas);
  await tap(page, ...TO_THE_BUTTONS, 'Down', 'Down', 'Down', 'OK');
  await expect(page.locator('#spoken')).toContainText('Held sideways: Over the picture');
  await expect.poll(async () => (await boxOf(canvas)).height).toBeGreaterThan(411);
  expect((await boxOf(canvas)).width).toBeGreaterThan(before.width);
  await checkButtons(page);
  await tap(page, 'Menu', 'Menu', 'Up', 'OK');
  await expect(page.locator('#spoken')).toContainText('Slot 1');
});

test('a finger drags the buttons without moving the page', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can move a finger in a test');
  await page.setViewportSize({ width: 839, height: 412 });
  await Player.store(page, 'settings', '{"textSpeed":"instant"}');
  await Player.open(page);
  await tap(page, ...TO_THE_BUTTONS, 'Down', 'Down', 'Down', 'Down', 'OK');
  await expect(page.locator('#spoken')).toContainText('Drag the arrows');
  const finger = await context.newCDPSession(page);
  const { x, y, width, height } = await boxOf(page.locator('#pad .arrows'));
  const send = async (type: string, ...touchPoints: { x: number; y: number }[]): Promise<void> => {
    await finger.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints });
    await page.waitForTimeout(30);
  };
  await send('touchStart', { x: x + width / 2, y: y + height / 2 });
  for (const step of [20, 60, 120, 180]) {
    await send('touchMove', { x: x + width / 2 + step, y: y + height / 2 - step / 2 });
  }
  await send('touchEnd');
  await expect(page.locator('#spoken')).toContainText('There they are.');
  const after = await boxOf(page.locator('#pad .arrows'));
  expect([after.x, after.y]).toEqual([x + 180, y - 90]);
});

test('on the narrowest phones no button touches another', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?seed=7');
  await expect(page.locator('#spoken')).toHaveText('New Game');
  const right = await boxOf(page.getByRole('button', { name: 'Right' }));
  const menu = await boxOf(page.getByRole('button', { name: 'Menu' }));
  expect(menu.x - (right.x + right.width)).toBeGreaterThanOrEqual(8);
});
