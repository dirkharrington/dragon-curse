import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ActionState } from '../../src/platform/input/actions';
import { Controls } from '../../src/platform/input/controls';
import { connectKeyboard } from '../../src/platform/input/devices';
import { assign, USUAL } from '../../src/platform/input/keys';

const key = (type: string, code: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent(type, { code, cancelable: true, bubbles: true, ...more });
  window.dispatchEvent(event);
  return event;
};

describe('the keyboard', () => {
  let actions: ActionState;
  let controls: Controls;
  let disconnect: () => void;

  beforeEach(() => {
    actions = new ActionState();
    controls = new Controls();
    disconnect = connectKeyboard(window, actions, controls);
  });
  afterEach(() => {
    disconnect();
  });

  it('presses and lets go', () => {
    expect(key('keydown', 'KeyW').defaultPrevented).toBe(true);
    actions.endFrame(16);
    expect(actions.direction).toBe('up');
    key('keyup', 'KeyW');
    expect(actions.direction).toBeNull();
  });

  it('ignores other keys, shortcuts and repeats', () => {
    expect(key('keydown', 'KeyQ').defaultPrevented).toBe(false);
    key('keyup', 'KeyQ');
    expect(key('keydown', 'KeyS', { ctrlKey: true }).defaultPrevented).toBe(false);
    key('keydown', 'Enter', { repeat: true });
    expect(actions.isFresh('confirm')).toBe(false);
    expect(actions.direction).toBeNull();
  });

  it('lets go of everything when the window loses focus', () => {
    key('keydown', 'ArrowLeft');
    window.dispatchEvent(new Event('blur'));
    expect(actions.direction).toBeNull();
  });

  it('does what was chosen', () => {
    controls.choose({ ...USUAL, keyboard: assign(USUAL.keyboard, 'up', 'KeyI') });
    key('keydown', 'KeyW');
    expect(actions.direction).toBeNull();
    key('keydown', 'KeyI');
    expect(actions.direction).toBe('up');
  });

  it('ends what a key began, even if it does something else by then', () => {
    key('keydown', 'KeyW');
    actions.endFrame(16);
    controls.choose({ ...USUAL, keyboard: assign(USUAL.keyboard, 'down', 'KeyW') });
    key('keyup', 'KeyW');
    expect(actions.direction).toBeNull();
  });

  it('forgets what a key began when the window loses focus', () => {
    key('keydown', 'KeyW');
    window.dispatchEvent(new Event('blur'));
    actions.endFrame(16);
    actions.press('touch', 'up');
    // This belongs to the time before.
    key('keyup', 'KeyW');
    actions.endFrame(16);
    expect(actions.direction).toBe('up');
  });

  it('hands a key to whoever waits, instead of using it', () => {
    const hear = vi.fn();
    controls.listen('keyboard', hear);
    // The key that opened the question may still be held.
    expect(key('keydown', 'Enter', { repeat: true }).defaultPrevented).toBe(true);
    // The browser does what it always does with its shortcuts.
    expect(key('keydown', 'KeyS', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(hear).not.toHaveBeenCalled();
    expect(key('keydown', 'Escape').defaultPrevented).toBe(true);
    expect(hear).toHaveBeenCalledExactlyOnceWith('Escape');
    expect(actions.isFresh('cancel')).toBe(false);
    key('keyup', 'Escape');
    key('keydown', 'Escape');
    expect(actions.isFresh('cancel')).toBe(true);
  });

  it.each([
    ['F5', {}],
    ['ControlLeft', { ctrlKey: true }],
    ['AltRight', { altKey: true }],
    ['MetaLeft', { metaKey: true }],
  ])('hands over %s as well, and leaves it to the browser', (code, held) => {
    const hear = vi.fn();
    controls.listen('keyboard', hear);
    expect(key('keydown', code, held).defaultPrevented).toBe(false);
    expect(hear).toHaveBeenCalledExactlyOnceWith(code);
  });

  it('learns letters from what is typed, but not from other signs on the same key', () => {
    key('keydown', 'KeyW', { key: 'z' });
    key('keydown', 'Semicolon', { key: ':', shiftKey: true });
    key('keydown', 'KeyQ', { key: '@', altKey: true });
    key('keydown', 'KeyA', { key: 'Q', shiftKey: true });
    expect([...controls.letters]).toEqual([
      ['KeyW', 'z'],
      ['KeyA', 'Q'],
    ]);
  });

  it('can be disconnected', () => {
    disconnect();
    key('keydown', 'ArrowLeft');
    expect(actions.direction).toBeNull();
  });
});
