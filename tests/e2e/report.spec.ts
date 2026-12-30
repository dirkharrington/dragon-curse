import { expect, test, type Page } from '@playwright/test';

import { Player } from './player';

const typed = async (page: Page, ...keys: string[]): Promise<void> => {
  for (const key of keys) {
    await page.keyboard.press(key, { delay: 40 });
    await page.waitForTimeout(40);
  }
};

test("a problem is told in the game, and GitHub's form has everything in it", async ({ page, context }) => {
  // Nothing in a test may reach the real GitHub.
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'A form' }));
  const player = await Player.resume(page, {});
  await player.press('Escape', 'ArrowUp', 'ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp');
  await expect(player.spoken).toContainText('Report a problem');
  await player.press('Enter');

  const box = page.getByRole('dialog', { name: 'Report a problem' });
  const happened = box.getByLabel('What happened?');
  await expect(happened).toBeFocused();
  await expect(box.getByRole('listitem').first()).toHaveText(/^Version: \d+\.\d+\.\d+$/);
  await expect(box.getByRole('listitem').last()).toHaveText(/^Browser: \w+ \d+ on \w+$/);
  // The arrows and letters that walk around in the game write here.
  await page.keyboard.type('The goose swam away.');
  await typed(page, 'ArrowLeft', 'ArrowLeft');
  await expect(happened).toHaveValue('The goose swam away.');
  await box.getByRole('checkbox').check();
  await expect(box.getByText('paste it into the last field')).toBeVisible();
  // The box uses the font of the device, so a picture of it would look different on every machine.
  for (const name of ['Copy the saved game', 'Close']) {
    await expect(box.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
  await expect(box.getByRole('link')).toBeInViewport({ ratio: 1 });
  // Nothing cuts off the frame around the field that somebody writes in.
  await happened.focus();
  const roomAround = await happened.evaluate((field) => {
    const { outlineWidth, outlineOffset } = getComputedStyle(field);
    const [inner, outer] = [field, field.closest('.form') as Element].map((part) => part.getBoundingClientRect());
    return (inner as DOMRect).left - (outer as DOMRect).left - parseFloat(outlineWidth) - parseFloat(outlineOffset);
  });
  expect(roomAround).toBeGreaterThanOrEqual(0);

  const [form] = await Promise.all([context.waitForEvent('page'), box.getByRole('link').click()]);
  const { origin, pathname, searchParams } = new URL(form.url());
  expect(origin + pathname).toBe('https://github.com/dirkharrington/dragon-curse/issues/new');
  expect(Object.fromEntries(searchParams)).toMatchObject({
    template: 'problem.yml',
    happened: 'The goose swam away.',
  });
  expect(searchParams.get('about')).toMatch(/^Version: .+\nPlace: .+\nDifficulty: Normal\nBrowser: .+$/);
  await form.close();

  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
  // One press is enough to open it again, and what was written is still there.
  await player.press('Enter');
  await expect(happened).toHaveValue('The goose swam away.');
  // A click on the words takes the cursor out of the field. The keys are still not for the game.
  await box.getByRole('heading').click();
  await page.keyboard.press('Escape', { delay: 40 });
  await expect(box).toBeHidden();
  await expect(player.spoken).toContainText('Report a problem');
  // The game goes on where it was.
  await player.press('Escape', 'Escape');
  await expect(player.spoken).toHaveText('');
});

test('sends nothing anywhere unless somebody asks for it', async ({ page, baseURL }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await Player.open(page);
  await typed(page, 'ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter');
  await page.getByRole('dialog').getByLabel('What happened?').fill('It is dark.');
  // There is no saved game yet, so nobody is asked about it.
  await expect(page.getByRole('dialog').getByRole('checkbox')).toBeHidden();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  expect(asked.length).toBeGreaterThan(5);
  expect(asked.filter((address) => !address.startsWith(baseURL as string) && !/^(data|blob):/.test(address))).toEqual([]);
});
