import { readFileSync } from 'node:fs';

import * as fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';

import { buttonName, describeGame, keyName, reminder } from '../../../src/game/presenters/keyNames';
import { KeysPage } from '../../../src/game/presenters/pages/keys';
import { PageNarrator, type PageSignal } from '../../../src/game/presenters/pages/page';
import { measure, type FontWidths } from '../../../src/game/presenters/text';
import { THEME } from '../../../src/game/ui/theme';
import { ACTIONS, type Action, type MenuAction } from '../../../src/platform/input/actions';
import { Controls } from '../../../src/platform/input/controls';
import { add, assign, canChoose, CHOOSABLE_KEYS, LETTER_KEYS, USUAL, type Device } from '../../../src/platform/input/keys';
import { GLYPHS } from '../../../tools/art/font';
import { press, rows, sounds } from '../../helpers/pages';

const AMERICAN = new Map<string, string>();

describe('the name of a key', () => {
  it.each([
    ['KeyW', 'W'],
    ['Digit7', '7'],
    ['Numpad8', 'Numpad 8'],
    ['NumpadEnter', 'Numpad Enter'],
    ['ArrowUp', 'Arrow up'],
    ['ShiftRight', 'Right Shift'],
    ['Semicolon', 'Semicolon'],
    ['BracketLeft', 'Left bracket'],
  ])('is what stands on it: %s is %s', (code, name) => {
    expect(keyName(code, AMERICAN)).toBe(name);
  });

  it.each([
    ['KeyW', 'z', 'Z'],
    ['KeyA', 'Q', 'Q'],
    ['Semicolon', 'm', 'M'],
    ['KeyM', ',', 'Comma'],
    ['Slash', '-', 'Minus'],
    // The letters of the game do not have these.
    ['Semicolon', 'ö', 'the key right of L'],
    ['Minus', 'ß', 'the key right of 0'],
    ['BracketRight', '', 'the second key right of P'],
    // A keyboard with other letters has these as well.
    ['KeyW', 'ц', 'W'],
    ['BracketLeft', 'х', 'the key right of P'],
    // The upper row writes signs on some keyboards, and has the numbers on it all the same.
    ['Digit1', '&', '1'],
  ])('follows the keyboard: %s with "%s" is %s', (code, letter, name) => {
    expect(keyName(code, new Map([[code, letter]]))).toBe(name);
  });

  it('exists for every key that can be chosen, once, and can be drawn', () => {
    const names = CHOOSABLE_KEYS.map((code) => keyName(code, AMERICAN));
    expect(new Set(names).size).toBe(names.length);
    const undrawn = CHOOSABLE_KEYS.map((code) => keyName(code, new Map([[code, '']])));
    for (const name of [...names, ...undrawn]) {
      expect(name).toMatch(/^([A-Z0-9]|the (second |third )?key )/);
      expect(Array.from(name).every((letter) => letter === ' ' || GLYPHS.has(letter)), name).toBe(true);
    }
  });
});

describe('the name of a button', () => {
  it('says where it is', () => {
    const buttons = Array.from({ length: 32 }, (_button, index) => String(index));
    const names = buttons.filter((button) => canChoose('gamepad', button)).map((button) => buttonName(button, false));
    expect(names.slice(0, 5)).toEqual([
      'Bottom button',
      'Right button',
      'Left button',
      'Top button',
      'Left shoulder',
    ]);
    expect(new Set(names).size).toBe(names.length);
    expect(names.at(-1)).toBe('Button 32');
  });

  it('is its number when nobody knows where it is', () => {
    expect(buttonName('0', true)).toBe('Button 1');
  });
});

describe('the page with the keys', () => {
  let controls: Controls;
  let page: KeysPage;

  beforeEach(() => {
    controls = new Controls();
    page = new KeysPage(controls, (chosen) => {
      controls.choose(chosen);
    });
  });

  /** Picks a line, and presses a key for it. */
  const give = (action: Action, code: string): readonly PageSignal[] => {
    page.point('row', ACTIONS.indexOf(action));
    press(page, 'confirm');
    return page.receive(code);
  };
  const valueOf = (line: number): string | undefined => page.view.list?.items[line]?.value;

  it('shows what every key does', () => {
    expect(page.view).toMatchObject({ title: 'Keys', tabs: ['Keyboard', 'Gamepad'], tab: 0, side: null });
    expect(rows(page.view)).toEqual([
      ['Up', 'Arrow up, W'],
      ['Down', 'Arrow down, S'],
      ['Left', 'Arrow left, A'],
      ['Right', 'Arrow right, D'],
      ['OK', 'Enter, Space, Z, E'],
      ['Menu, back', 'Escape, Backspace, X'],
      ['Map', 'M'],
      ['Large text up', 'Page Up'],
      ['Large text down', 'Page Down'],
      ['Usual keys', undefined],
      ['Back', undefined],
    ]);
    expect(page.view.detail).toBe('Press OK, then the new key. Up to four can do the same.');
    controls.learn('KeyW', 'z');
    expect(valueOf(0)).toBe('Arrow up, Z');
  });

  it('has the buttons of a gamepad on a page of their own', () => {
    press(page, 'right');
    expect(rows(page.view)).toEqual([
      ['Up', 'D-pad up'],
      ['Down', 'D-pad down'],
      ['Left', 'D-pad left'],
      ['Right', 'D-pad right'],
      ['OK', 'Bottom button'],
      ['Menu, back', 'Right button, Start'],
      ['Map', 'Select'],
      ['Large text up', 'Left shoulder'],
      ['Large text down', 'Right shoulder'],
      ['Usual buttons', undefined],
      ['Back', undefined],
    ]);
    expect(page.view.detail).toBe('Press OK, then the new button. Up to four can do the same.');
    controls.hasUnknownPad = true;
    expect(valueOf(5)).toBe('Button 2, Button 10');
    page.point('row', 10);
    expect(page.view.detail).toBe('Buttons are kept as soon as you change them.');
  });

  it('waits for a new key, and uses it at once', () => {
    expect(press(page, 'confirm')).toEqual([
      { type: 'sound', soundId: 'confirm' },
      { type: 'listening', to: 'keyboard' },
    ]);
    expect(page.view.question?.text).toBe('Press the new key for Up.');
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Leave it']);
    expect(sounds(page.receive('KeyI'))).toEqual(['confirm']);
    expect(controls.jobOf('keyboard', 'KeyI')).toBe('up');
    expect(page.view.question?.text).toBe('I is for Up now. Keep Arrow up and W as well?');
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Keep them', 'Only the new one']);
    press(page, 'confirm');
    expect(page.view.question).toBeNull();
    expect(valueOf(0)).toBe('Arrow up, W, I');
    expect(page.view.detail).toBe('I is for Up now.');
    press(page, 'down');
    expect(page.view.detail).toContain('Press OK');
  });

  it('uses only the new key if somebody wants that', () => {
    give('up', 'KeyI');
    press(page, 'down', 'confirm');
    expect(valueOf(0)).toBe('I');
    expect(page.view.detail).toBe('I is for Up now.');
    give('up', 'KeyO');
    expect(page.view.question?.text).toBe('O is for Up now. Keep I as well?');
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Keep it', 'Only the new one']);
    press(page, 'cancel');
    expect(valueOf(0)).toBe('I, O');
  });

  it('has room for four keys on a line', () => {
    page.point('row', 4);
    expect(page.view.detail).toBe('Press OK, then the new key. It takes the place of these four.');
    give('confirm', 'KeyO');
    expect(page.view.question?.text).toBe('OK has four keys already. Use only O from now on?');
    press(page, 'confirm');
    expect(controls.chosen).toBe(USUAL);
    give('confirm', 'KeyO');
    press(page, 'down', 'confirm');
    expect(valueOf(4)).toBe('O');
  });

  it.each<MenuAction>(['confirm', 'cancel'])('leaves everything as it is for who presses %s elsewhere', (action) => {
    press(page, 'confirm');
    // There is only one answer, so that nothing moves.
    expect(press(page, 'down')).toEqual([]);
    expect(press(page, action)).toEqual([
      { type: 'sound', soundId: 'cancel' },
      { type: 'listening', to: null },
    ]);
    expect(page.view.question).toBeNull();
    expect(controls.chosen).toBe(USUAL);
    // A key that comes too late changes nothing.
    expect(page.receive('KeyI')).toEqual([]);
    expect(controls.chosen).toBe(USUAL);
  });

  it('goes on waiting after a key that cannot be chosen', () => {
    expect(give('left', 'F5')).toEqual([
      { type: 'sound', soundId: 'bump' },
      { type: 'listening', to: 'keyboard' },
    ]);
    expect(page.view.question?.text).toBe('This key cannot be chosen. Press another one for Left.');
    page.receive('KeyJ');
    expect(controls.jobOf('keyboard', 'KeyJ')).toBe('left');
  });

  it('asks before it takes a key away from something else', () => {
    expect(sounds(give('down', 'KeyW'))).toEqual(['confirm']);
    expect(page.view.question?.text).toBe('W is for Up. Use it for Down instead?');
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Leave it', 'Use it']);
    press(page, 'confirm');
    expect(controls.chosen).toBe(USUAL);

    give('down', 'KeyW');
    press(page, 'down', 'confirm');
    expect(page.view.question?.text).toBe('W is for Down now. Keep Arrow down and S as well?');
    press(page, 'confirm');
    expect(controls.chosen.keyboard).toEqual(add(USUAL.keyboard, 'down', 'KeyW'));
    expect([valueOf(0), valueOf(1)]).toEqual(['Arrow up', 'Arrow down, S, W']);
    expect(page.view.detail).toBe('W is for Down now.');
  });

  it('says that two lines swap when one of them would have no key left', () => {
    give('up', 'KeyI');
    press(page, 'down', 'confirm');
    give('cancel', 'KeyI');
    expect(page.view.question?.text).toBe('I is the only key for Up. Swap the keys for Up and Menu?');
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Leave it', 'Swap']);
    press(page, 'down', 'confirm');
    expect(valueOf(0)).toBe('Escape, Backspace, X');
    expect(valueOf(5)).toBe('I');
    expect(page.view.detail).toBe('I is for Menu now. Up has Escape, Backspace and X.');
  });

  it.each<[MenuAction, string, string]>([
    ['confirm', 'Enter', 'Enter is for OK already. Use nothing else for it?'],
    ['cancel', 'Escape', 'Escape is for Menu already. Use nothing else for it?'],
  ])('loses nothing when somebody presses the key of %s to leave', (action, code, text) => {
    expect(sounds(give(action, code))).toEqual(['confirm']);
    expect(page.view.question?.text).toBe(text);
    expect(page.view.question?.answers.items.map(({ label }) => label)).toEqual(['Leave it', 'Only this']);
    press(page, action);
    expect(page.view.question).toBeNull();
    expect(controls.chosen).toBe(USUAL);
  });

  it('takes one of the keys a line already has as the only one', () => {
    give('confirm', 'Space');
    press(page, 'down', 'confirm');
    expect(valueOf(4)).toBe('Space');
    expect(page.view.detail).toBe('Space is for OK now.');
    // Now it is the only one, and there is nothing to ask.
    give('confirm', 'Space');
    expect(page.view.question).toBeNull();
    expect(valueOf(4)).toBe('Space');
  });

  it('names all keys below a line that has no room for them', () => {
    controls.choose({
      ...USUAL,
      keyboard: { ...USUAL.keyboard, up: ['BracketRight', 'NumpadSubtract', 'NumpadEnter', 'ShiftRight'] },
    });
    expect(valueOf(0)).toBe('Right bracket, Numpad minus, Numpad Enter +1');
    expect(page.view.detail).toBe(
      'Right bracket, Numpad minus, Numpad Enter and Right Shift. ' +
        'Press OK, then the new key. It takes the place of these four.',
    );
  });

  it('never writes more than fits beside the name of a line', async () => {
    const widths = JSON.parse(readFileSync('public/assets/font-widths.json', 'utf8')) as FontWidths;
    const room = THEME.page.detail.width - THEME.space.window * 2 - THEME.space.cursor;
    await fc.assert(
      fc.property(fc.uniqueArray(fc.constantFrom(...CHOOSABLE_KEYS), { minLength: 1, maxLength: 4 }), fc.boolean(), (codes, isNamed) => {
        const own = new Controls();
        LETTER_KEYS.filter(() => !isNamed).forEach((code) => {
          own.learn(code, 'Dead');
        });
        const chosen = { ...USUAL, keyboard: { ...USUAL.keyboard, textDown: codes } };
        own.choose(chosen);
        const line = new KeysPage(own, () => undefined).view.list?.items[ACTIONS.indexOf('textDown')];
        expect(measure(line?.label ?? '', widths) + 16 + measure(line?.value ?? '', widths)).toBeLessThanOrEqual(room);
      }),
    );
  });

  it('says where a key is when it has no name', () => {
    controls.learn('Semicolon', 'ö');
    give('right', 'Semicolon');
    expect(page.view.question?.text).toBe('The key right of L is for Right now. Keep Arrow right and D as well?');
    press(page, 'down', 'confirm');
    expect(valueOf(3)).toBe('The key right of L');
    expect(page.view.detail).toBe('The key right of L is for Right now.');
    give('left', 'Semicolon');
    expect(page.view.question?.text).toBe(
      'The key right of L is the only key for Right. Swap the keys for Right and Left?',
    );
    expect(reminder(controls)).toEqual(['Keyboard: Right is the key right of L.']);
  });

  it('works for the buttons of a gamepad in the same way', () => {
    press(page, 'right');
    page.point('row', 4);
    expect(press(page, 'confirm')).toContainEqual({ type: 'listening', to: 'gamepad' });
    expect(page.view.question?.text).toBe('Press the new button for OK.');
    page.receive('16');
    expect(page.view.question?.text).toBe('This button cannot be chosen. Press another one for OK.');
    page.receive('9');
    expect(page.view.question?.text).toBe('Start is for Menu. Use it for OK instead?');
    press(page, 'down', 'confirm');
    expect(page.view.question?.text).toBe('Start is for OK now. Keep Bottom button as well?');
    press(page, 'confirm');
    expect(rows(page.view).slice(4, 6)).toEqual([
      ['OK', 'Bottom button, Start'],
      ['Menu, back', 'Right button'],
    ]);
    expect(controls.chosen.keyboard).toBe(USUAL.keyboard);
  });

  it('brings the usual keys back, for one device at a time', () => {
    page.point('row', 9);
    expect(page.view.detail).toBe('These are the usual keys.');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);

    give('up', 'KeyI');
    press(page, 'down', 'confirm');
    const gamepad = add(USUAL.gamepad, 'confirm', '6');
    controls.choose({ ...controls.chosen, gamepad });
    page.point('row', 9);
    expect(page.view.detail).toBe('Bring back the keys that the game began with.');
    press(page, 'confirm');
    expect(page.view.question?.text).toBe('Bring back the usual keys?');
    press(page, 'confirm');
    expect(valueOf(0)).toBe('I');
    press(page, 'confirm', 'down', 'confirm');
    expect(valueOf(0)).toBe('Arrow up, W');
    expect(controls.chosen.gamepad).toBe(gamepad);
    press(page, 'right', 'up', 'up', 'confirm', 'down', 'confirm');
    expect(controls.chosen).toEqual(USUAL);
  });

  it('leads back', () => {
    page.point('row', 10);
    expect(page.view.detail).toBe('Keys are kept as soon as you change them.');
    expect(press(page, 'confirm')).toContainEqual({ type: 'closed' });
  });

  it('can be followed by listening', () => {
    const narrator = new PageNarrator();
    expect(narrator.tell(page.view)).toBe(
      'Keys. Keyboard. Up: Arrow up, W. Press OK, then the new key. Up to four can do the same.',
    );
    press(page, 'confirm');
    expect(narrator.tell(page.view)).toBe('Press the new key for Up. Or: Leave it');
    page.receive('KeyI');
    expect(narrator.tell(page.view)).toBe('I is for Up now. Keep Arrow up and W as well? Keep them');
    press(page, 'confirm');
    expect(narrator.tell(page.view)).toBe('Up: Arrow up, W, I. I is for Up now.');
  });
});

describe('what tells about the keys elsewhere', () => {
  const own = (device: Device, action: Action, part: string): Controls => {
    const controls = new Controls();
    controls.choose({ ...USUAL, [device]: assign(USUAL[device], action, part) });
    return controls;
  };

  it('says nothing about the usual ones', () => {
    expect(reminder(new Controls())).toEqual([]);
  });

  it('names what has changed', () => {
    expect(reminder(own('keyboard', 'up', 'KeyI'))).toEqual(['Keyboard: Up is I.']);
    expect(reminder(own('keyboard', 'down', 'KeyW'))).toEqual(['Keyboard: Up is Arrow up; Down is W.']);
    expect(reminder(own('keyboard', 'up', 'KeyE'))).toEqual(['Keyboard: Up is E; OK is Enter, Space or Z.']);
    expect(reminder(own('gamepad', 'cancel', '6'))).toEqual(['Gamepad: Menu is Left trigger.']);
    const both = own('gamepad', 'confirm', '6');
    both.choose({ ...both.chosen, keyboard: own('keyboard', 'confirm', 'KeyO').chosen.keyboard });
    expect(reminder(both)).toEqual(['Keyboard: OK is O.', 'Gamepad: OK is Left trigger.']);
  });

  it('only names the lines if everything would be too long', () => {
    const controls = own('keyboard', 'up', 'KeyI');
    expect(reminder(controls, 18)).toEqual(['Keyboard: Up is I.']);
    expect(reminder(controls, 17)).toEqual(['Keyboard: You have chosen your own for Up.']);
    controls.choose({ ...controls.chosen, keyboard: assign(controls.chosen.keyboard, 'confirm', 'KeyO') });
    expect(reminder(controls, 20)).toEqual(['Keyboard: You have chosen your own for Up and OK.']);
  });

  it('describes the game with the usual keys as the page itself does', () => {
    expect(readFileSync('index.html', 'utf8')).toContain(`aria-label="${describeGame(new Controls())}"`);
  });

  it('describes the game with other keys', () => {
    expect(describeGame(own('keyboard', 'up', 'KeyI'))).toBe(
      'Dragon Curse. Move up with I, down with Arrow down, left with Arrow left and right with Arrow right, ' +
        'and confirm with Enter. Escape opens the menu and goes back. M opens the map.',
    );
    expect(describeGame(own('keyboard', 'cancel', 'KeyO'))).toBe(
      'Dragon Curse. Move with the arrow keys and confirm with Enter. O opens the menu and goes back. M opens the map.',
    );
    const nameless = own('keyboard', 'cancel', 'Semicolon');
    nameless.learn('Semicolon', 'ö');
    expect(describeGame(nameless)).toContain('with Enter. The key right of L opens the menu');
  });
});
