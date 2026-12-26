import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ActionState } from '../../src/platform/input/actions';
import { connectKeyboard, connectTouchPad, pollGamepads } from '../../src/platform/input/devices';

const key = (type: string, code: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent(type, { code, cancelable: true, bubbles: true, ...more });
  window.dispatchEvent(event);
  return event;
};

describe('the keyboard', () => {
  let actions: ActionState;
  let disconnect: () => void;

  beforeEach(() => {
    actions = new ActionState();
    disconnect = connectKeyboard(window, actions);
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

  it('can be disconnected', () => {
    disconnect();
    key('keydown', 'ArrowLeft');
    expect(actions.direction).toBeNull();
  });
});

describe('gamepads', () => {
  it('press and let go', () => {
    const actions = new ActionState();
    const pad = (isDown: boolean) => ({ buttons: [{ pressed: isDown }], axes: [] });
    pollGamepads([null, pad(true)], actions);
    expect(actions.isFresh('confirm')).toBe(true);
    actions.endFrame(16);
    pollGamepads([null, pad(true)], actions);
    expect(actions.isFresh('confirm')).toBe(false);
    pollGamepads([null, pad(false)], actions);
    pollGamepads([null, pad(true)], actions);
    expect(actions.isFresh('confirm')).toBe(true);
  });
});

describe('a gamepad that is unplugged', () => {
  const held = { buttons: [], axes: [-1, 0] };

  it.each([
    ['leaves a gap', [null]],
    ['disappears from the list', []],
  ])('lets go of everything when it %s', (_how, pads) => {
    const actions = new ActionState();
    pollGamepads([held], actions);
    actions.endFrame(16);
    expect(actions.direction).toBe('left');
    pollGamepads(pads, actions);
    expect(actions.direction).toBeNull();
  });
});

describe('the touch buttons', () => {
  let pad: HTMLElement;
  let actions: ActionState;
  let disconnect: () => void;

  const touch = (type: string, name: string | null, pointerId = 1): Event => {
    const button = name === null ? null : pad.querySelector(`[data-action="${name}"]`);
    const box = button?.getBoundingClientRect() ?? { left: 500, top: 300, width: 0, height: 0 };
    const event = new PointerEvent(type, {
      pointerId,
      bubbles: true,
      cancelable: true,
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
    });
    (button ?? pad).dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    pad = document.createElement('div');
    pad.style.cssText = 'position: fixed; inset: 0 auto auto 0;';
    pad.innerHTML = ['up', 'down', 'confirm', 'nonsense']
      .map((name) => `<button data-action="${name}" style="width: 50px; height: 50px">x</button>`)
      .join('');
    document.body.append(pad);
    actions = new ActionState();
    disconnect = connectTouchPad(pad, actions);
  });
  afterEach(() => {
    disconnect();
    pad.remove();
  });

  it('press and let go', () => {
    touch('pointerdown', 'up');
    actions.endFrame(16);
    expect(actions.direction).toBe('up');
    touch('pointerup', 'up');
    expect(actions.direction).toBeNull();
  });

  it('follow a thumb that slides', () => {
    touch('pointermove', 'up');
    expect(actions.direction).toBeNull();
    touch('pointerdown', 'up');
    touch('pointermove', 'up');
    touch('pointermove', 'down');
    actions.endFrame(16);
    expect(actions.direction).toBe('down');
    // Off the buttons, the last one stays held.
    touch('pointermove', null);
    expect(actions.direction).toBe('down');
    touch('pointercancel', null);
    expect(actions.direction).toBeNull();
  });

  it('tell two thumbs apart', () => {
    touch('pointerdown', 'up', 1);
    touch('pointerdown', 'confirm', 2);
    touch('pointerup', 'confirm', 2);
    actions.endFrame(16);
    expect(actions.direction).toBe('up');
  });

  it('ignore buttons without a known action', () => {
    touch('pointerdown', 'nonsense');
    touch('pointerup', 'nonsense');
    expect(actions.isFresh('confirm')).toBe(false);
  });

  it('work for screen readers, which click without touching', () => {
    pad.querySelector<HTMLElement>('[data-action="confirm"]')?.click();
    expect(actions.isFresh('confirm')).toBe(true);
    actions.endFrame(16);
    pad.querySelector<HTMLElement>('[data-action="confirm"]')?.click();
    expect(actions.isFresh('confirm')).toBe(true);
  });

  it('do not count a touch twice when the browser adds a click', () => {
    const button = pad.querySelector('[data-action="confirm"]');
    button?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    pad.querySelector<HTMLElement>('[data-action="nonsense"]')?.click();
    pad.click();
    expect(actions.isFresh('confirm')).toBe(false);
  });

  it('do not open the menu of the browser', () => {
    const event = new Event('contextmenu', { cancelable: true });
    pad.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
