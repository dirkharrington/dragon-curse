import { describe, expect, it } from 'vitest';

import {
  add,
  assign,
  canChoose,
  CHOOSABLE_KEYS,
  isUsual,
  jobOf,
  readControls,
  USUAL,
  writeControls,
  type Chosen,
} from '../../../src/platform/input/keys';

const { keyboard, gamepad } = USUAL;

describe('the usual keys', () => {
  it('can all be chosen, so that everything can be brought back by hand', () => {
    for (const code of Object.values(keyboard).flat()) {
      expect(canChoose('keyboard', code), code).toBe(true);
    }
    for (const button of Object.values(gamepad).flat()) {
      expect(canChoose('gamepad', button), button).toBe(true);
    }
  });

  it('are found by what they do', () => {
    expect(jobOf(keyboard, 'KeyW')).toBe('up');
    expect(jobOf(keyboard, 'KeyQ')).toBeUndefined();
    expect(jobOf(gamepad, '9')).toBe('cancel');
  });
});

describe('what can be chosen', () => {
  it.each(['F5', 'Tab', 'ControlLeft', 'AltRight', 'MetaLeft', 'CapsLock', 'Insert', 'PrintScreen', '', 'constructor'])(
    'leaves out the key "%s"',
    (code) => {
      expect(canChoose('keyboard', code)).toBe(false);
    },
  );

  it.each(['16', '32', '01', '-1', '1.5', 'KeyA', ''])(
    'leaves out the button "%s"',
    (button) => {
      expect(canChoose('gamepad', button)).toBe(false);
    },
  );

  it('has every key once', () => {
    expect(new Set(CHOOSABLE_KEYS).size).toBe(CHOOSABLE_KEYS.length);
  });
});

describe('giving a key something to do', () => {
  it('takes the place of the keys that did it before', () => {
    const keys = assign(keyboard, 'up', 'KeyI');
    expect(keys).toEqual({ ...keyboard, up: ['KeyI'] });
    expect(isUsual('keyboard', keys)).toBe(false);
    expect(isUsual('keyboard', keyboard)).toBe(true);
  });

  it('takes the key away from what it did before', () => {
    expect(assign(keyboard, 'down', 'KeyW')).toEqual({ ...keyboard, down: ['KeyW'], up: ['ArrowUp'] });
  });

  it('swaps when nothing would be left', () => {
    const keys = assign(keyboard, 'up', 'KeyI');
    expect(assign(keys, 'down', 'KeyI')).toEqual({ ...keyboard, down: ['KeyI'], up: ['ArrowDown', 'KeyS'] });
    expect(assign(gamepad, 'cancel', '0')).toEqual({ ...gamepad, confirm: ['1', '9'], cancel: ['0'] });
  });

  it('lets go of the other keys when it is one of them', () => {
    expect(assign(keyboard, 'confirm', 'Space')).toEqual({ ...keyboard, confirm: ['Space'] });
  });
});

describe('adding a key', () => {
  it('leaves the others where they are', () => {
    expect(add(keyboard, 'up', 'KeyI')).toEqual({ ...keyboard, up: ['ArrowUp', 'KeyW', 'KeyI'] });
  });

  it('takes it away from what it did before', () => {
    expect(add(keyboard, 'down', 'KeyW')).toEqual({ ...keyboard, up: ['ArrowUp'], down: ['ArrowDown', 'KeyS', 'KeyW'] });
  });

  it('changes nothing if it does that already', () => {
    expect(add(keyboard, 'up', 'KeyW')).toBe(keyboard);
  });

  it('swaps when nothing would be left', () => {
    expect(add(keyboard, 'up', 'KeyM')).toEqual({ ...keyboard, up: ['KeyM'], map: ['ArrowUp', 'KeyW'] });
  });
});

describe('controls from before there was a key for the map', () => {
  const { map: _map, textUp: _up, textDown: _down, ...old } = keyboard;
  const read = (stored: object): Chosen => readControls(JSON.stringify(stored)).chosen;

  it('stay as they are, and get the usual keys for what is new', () => {
    expect(read({ keyboard: { ...old, up: ['KeyI'] }, gamepad: { confirm: ['2'], cancel: ['1'] } })).toEqual({
      keyboard: { ...keyboard, up: ['KeyI'] },
      gamepad: { ...gamepad, confirm: ['2'], cancel: ['1'] },
    });
  });

  it('keep a key that would be the usual one for the map. It gets one that is free', () => {
    const chosen = read({ keyboard: { ...old, left: ['KeyM'] }, gamepad: { confirm: ['8'], cancel: ['4', '5'] } });
    expect(chosen.keyboard).toEqual({ ...keyboard, left: ['KeyM'], map: ['KeyA'] });
    expect(chosen.gamepad).toEqual({
      ...gamepad,
      confirm: ['8'],
      cancel: ['4', '5'],
      map: ['0'],
      textUp: ['1'],
      textDown: ['2'],
    });
  });
});

describe('controls that are kept', () => {
  const own = { keyboard: assign(keyboard, 'up', 'KeyI'), gamepad: assign(gamepad, 'confirm', '6') };

  it('are the same after they have been read', () => {
    const letters = new Map([['KeyW', 'Z']]);
    expect(readControls(writeControls(own, letters))).toEqual({ chosen: own, letters });
  });

  it('are the usual ones if there are none', () => {
    expect(readControls(null)).toEqual({ chosen: USUAL, letters: new Map() });
  });

  it.each([
    ['no text at all', '{'],
    ['nothing', 'null'],
    ['a number', '7'],
    ['no keys', '{"keyboard":null,"gamepad":3,"letters":4}'],
    ['a line without a key', JSON.stringify({ keyboard: { ...keyboard, up: [] } })],
    ['a line missing', JSON.stringify({ keyboard: { ...keyboard, up: undefined } })],
    ['every key gone', JSON.stringify({ keyboard: { up: CHOOSABLE_KEYS } })],
    ['a key with two jobs', JSON.stringify({ keyboard: { ...keyboard, up: ['KeyI'], down: ['KeyI'] } })],
    ['a key that cannot be chosen', JSON.stringify({ keyboard: { ...keyboard, up: ['Tab'] } })],
    ['something that is no key', JSON.stringify({ keyboard: { ...keyboard, up: [7] } })],
    ['a line that is no list', JSON.stringify({ keyboard: { ...keyboard, up: 'KeyI' } })],
  ])('fall back to the usual ones when they are damaged: %s', (_what, text) => {
    expect(readControls(text)).toEqual({ chosen: USUAL, letters: new Map() });
  });

  it('keep what is sound when only one device is damaged', () => {
    const text = JSON.stringify({ keyboard: 'x', gamepad: own.gamepad, letters: { KeyW: 'Z', KeyA: 5 } });
    expect(readControls(text)).toEqual({
      chosen: { keyboard, gamepad: own.gamepad },
      letters: new Map([['KeyW', 'Z']]),
    });
  });
});
