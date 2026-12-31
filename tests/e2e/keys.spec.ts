import { expect, test, type Page } from '@playwright/test';

import { VIEW } from '../../src/game/presenters/view';
import { THEME } from '../../src/game/ui/theme';
import { MENU_ACTIONS } from '../../src/platform/input/actions';
import { USUAL, writeControls } from '../../src/platform/input/keys';
import { Player, type OwnKeys } from './player';

/** One hand on I, J, K and L, with the two keys above and beside them. */
const OWN: OwnKeys = {
  ArrowUp: 'KeyI',
  ArrowDown: 'KeyK',
  ArrowLeft: 'KeyJ',
  ArrowRight: 'KeyL',
  Enter: 'KeyO',
  Escape: 'KeyP',
};
const TELLING = 'Keyboard: Up is I; Down is K; Left is J; Right is L; OK is O; Menu is P.';

const type = async (page: Page, ...keys: string[]): Promise<void> => {
  for (const key of keys) {
    await page.keyboard.press(key, { delay: 40 });
    await page.waitForTimeout(40);
  }
};

test('somebody chooses their own keys with the keyboard alone, and plays with them', async ({ page }) => {
  await Player.open(page);
  const spoken = page.locator('#spoken');
  const game = page.locator('#game');
  await expect(game).toHaveAttribute('aria-label', /Move with the arrow keys and confirm with Enter/);
  await type(page, 'ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  await expect(spoken).toContainText('Up: Arrow up, W');

  // What cannot be chosen, and what is taken and better left alone.
  await type(page, 'Enter', 'F9');
  await expect(spoken).toHaveText('This key cannot be chosen. Press another one for Up. Or: Leave it');
  await type(page, 'KeyS');
  await expect(spoken).toHaveText('S is for Down. Use it for Up instead? Leave it');
  await type(page, 'Enter');
  await expect(spoken).toContainText('Up: Arrow up, W');

  // Who presses Enter to leave loses nothing.
  await type(page, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(spoken).toHaveText('Enter is for OK already. Use nothing else for it? Leave it');
  await type(page, 'Enter');
  await expect(spoken).toContainText('OK: Enter, Space, Z, E');
  await type(page, 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp');
  await expect(spoken).toContainText('Up: Arrow up, W');

  // A new key can stand beside the old ones, or take their place.
  await type(page, 'Enter', 'KeyT');
  await expect(spoken).toHaveText('T is for Up now. Keep Arrow up and W as well? Keep them');
  await type(page, 'Enter');
  await expect(spoken).toHaveText('Up: Arrow up, W, T. T is for Up now.');
  await type(page, 'ArrowDown', 'KeyT', 'Enter', 'KeyI', 'ArrowDown', 'Enter');
  await expect(spoken).toHaveText('Up: I. I is for Up now.');

  // Every key works from the moment it is chosen, for choosing the next one as well.
  await type(page, 'ArrowDown', 'Enter', 'KeyK', 'KeyK', 'Enter');
  await type(page, 'KeyK', 'Enter', 'KeyJ', 'KeyK', 'Enter');
  await type(page, 'KeyK', 'Enter', 'KeyL', 'KeyK', 'Enter');
  await type(page, 'KeyK', 'Enter', 'KeyO');
  await expect(spoken).toHaveText('OK has four keys already. Use only O from now on? Leave it');
  await type(page, 'KeyK', 'Enter');
  await expect(spoken).toHaveText('OK: O. O is for OK now.');
  await type(page, 'KeyK', 'KeyO', 'KeyP', 'KeyK', 'KeyO');
  await expect(spoken).toHaveText('Menu, back: P. P is for Menu now.');
  await type(page, 'KeyP', 'KeyP');
  await expect(spoken).toHaveText(`${TELLING} Settings`);

  // The next visit begins with a walk that would end somewhere else if an old key did anything.
  const player = await Player.resume(page, {}, OWN);
  expect(await player.heard()).toContain(`Awards: 40 of 40. ${TELLING} Continue`);
  await expect(game).toHaveAttribute('aria-label', /Move up with I, .+ and confirm with O\. P opens the menu/);
  await type(page, 'ArrowLeft', 'KeyA', 'ArrowDown', 'KeyS', 'Escape', 'Enter');
  await player.walkTo('smithy');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
  await player.press('Escape');
  await expect(spoken).toContainText('Menu');
  await player.press('ArrowDown');
  await expect(spoken).toContainText('Equipment');
});

test('a mouse alone brings the usual keys back', async ({ page }) => {
  const own = Object.values(OWN);
  const changes = Object.fromEntries(MENU_ACTIONS.map((action, index) => [action, [own[index] as string]]));
  const keyboard = { ...USUAL.keyboard, ...changes };
  await Player.store(page, 'controls', writeControls({ ...USUAL, keyboard }, new Map()));
  await Player.open(page);
  const spoken = page.locator('#spoken');
  await expect(spoken).toHaveText(`${TELLING} New Game`);

  const canvas = page.locator('#game canvas');
  const box = await canvas.boundingBox();
  if (box === null) {
    throw new Error('There is no picture');
  }
  const scale = box.width / VIEW.width;
  const click = async (x: number, y: number): Promise<void> => {
    // A hand gets there first, and then clicks.
    await page.mouse.move(box.x + x * scale, box.y + y * scale);
    await page.waitForTimeout(60);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(60);
  };
  const top = THEME.page.list.y + THEME.space.window;
  /** One of the lines in sight on a page. */
  const line = (row: number): Promise<void> => click(60, top + row * 14 + 4);
  /** The arrow below them. */
  const more = (): Promise<void> => click(60, top + 101);

  await click(150, 184);
  await expect(spoken).toContainText('Text speed');
  await more();
  await expect(spoken).toContainText('Back');
  await line(4);
  await expect(spoken).toContainText('Up: I');
  await more();
  await line(5);
  await expect(spoken).toContainText('Bring back the usual keys?');
  // The second answer of the question in the middle of the screen.
  await click(120, 119);
  await expect(spoken).toContainText('Usual keys');
  // The arrow beside the title.
  await click(14, 20);
  await expect(spoken).toContainText('Keys. Choose which');
  await type(page, 'Escape');
  await expect(spoken).toHaveText('Settings');
  await page.reload();
  await expect(spoken).toHaveText('New Game');
});

test('a gamepad can have its own buttons, and either stick walks', async ({ page }) => {
  await page.addInitScript(() => {
    const pad = {
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    };
    Object.assign(window, { pad });
    Object.assign(navigator, { getGamepads: () => [null, pad] });
  });
  /** Holds a button for a moment, or pushes a stick. */
  const use = async (part: 'buttons' | 'axes', index: number): Promise<void> => {
    for (const isDown of [true, false]) {
      await page.evaluate(
        ([kind, at, isHeld]) => {
          const { pad } = window as unknown as { pad: { axes: number[]; buttons: { pressed: boolean }[] } };
          if (kind === 'axes') {
            pad.axes[at] = isHeld ? 1 : 0;
          } else {
            pad.buttons[at] = { pressed: isHeld };
          }
        },
        [part, index, isDown] as const,
      );
      await page.waitForTimeout(80);
    }
  };
  const press = async (...buttons: number[]): Promise<void> => {
    for (const button of buttons) {
      await use('buttons', button);
    }
  };
  const [BOTTOM, RIGHT, TRIGGER, START, UP, DOWN, EAST, SYSTEM] = [0, 1, 6, 9, 12, 13, 15, 16] as const;

  await Player.open(page);
  const spoken = page.locator('#spoken');
  await press(UP, BOTTOM, UP, UP, UP, BOTTOM, EAST);
  await expect(spoken).toContainText('Gamepad. Up: D-pad up.');
  await press(DOWN, DOWN, DOWN, DOWN, BOTTOM);
  await expect(spoken).toHaveText('Press the new button for OK. Or: Leave it');
  await press(SYSTEM);
  await expect(spoken).toContainText('This button cannot be chosen.');
  await press(TRIGGER);
  await expect(spoken).toHaveText('Left trigger is for OK now. Keep Bottom button as well? Keep it');
  await press(DOWN, TRIGGER);
  await expect(spoken).toHaveText('OK: Left trigger. Left trigger is for OK now.');
  // The old one does nothing any more.
  await press(BOTTOM);
  await expect(spoken).toHaveText('OK: Left trigger. Left trigger is for OK now.');
  await press(DOWN, TRIGGER);
  await expect(spoken).toHaveText('Press the new button for Menu. Or: Leave it');
  // One of the two that were there already.
  await press(START);
  await expect(spoken).toHaveText('Start is for Menu already. Use nothing else for it? Leave it');
  await press(DOWN, TRIGGER);
  await expect(spoken).toHaveText('Menu, back: Start. Start is for Menu now.');
  await press(RIGHT);
  await expect(spoken).toHaveText('Menu, back: Start. Start is for Menu now.');
  await press(START);
  await expect(spoken).toContainText('Keys. Choose which');

  await page.reload();
  await expect(spoken).toHaveText('Gamepad: OK is Left trigger; Menu is Start. New Game');
  await use('axes', 3);
  await expect(spoken).toHaveText('Load');
  await press(TRIGGER);
  await expect(spoken).toContainText('Slot 1');
  await press(START);
  await expect(spoken).toHaveText('Load');
});

test('keys are called what the keyboard writes, where the browser can tell', async ({ page }) => {
  await page.addInitScript(() => {
    const letters = new Map([['KeyW', 'z'], ['KeyA', 'q'], ['KeyZ', 'w'], ['Semicolon', 'ö']]);
    Object.defineProperty(navigator, 'keyboard', {
      value: { getLayoutMap: () => Promise.resolve(letters) },
    });
  });
  await Player.open(page);
  const spoken = page.locator('#spoken');
  await type(page, 'ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  await expect(spoken).toContainText('Up: Arrow up, Z');
  await type(page, 'ArrowDown', 'ArrowDown');
  await expect(spoken).toContainText('Left: Arrow left, Q');
});
