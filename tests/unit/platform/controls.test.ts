import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ACTIONS, ActionState } from '../../../src/platform/input/actions';
import { Controls } from '../../../src/platform/input/controls';
import { Gamepads, type PadLike } from '../../../src/platform/input/gamepads';
import { assign, USUAL } from '../../../src/platform/input/keys';

let controls: Controls;

beforeEach(() => {
  controls = new Controls();
});

describe('Controls', () => {
  it('begin with the usual keys', () => {
    expect(controls.chosen).toBe(USUAL);
    expect(controls.jobOf('keyboard', 'KeyW')).toBe('up');
    expect(controls.jobOf('gamepad', '1')).toBe('cancel');
  });

  it('come back as they were kept', () => {
    const keyboard = assign(USUAL.keyboard, 'up', 'KeyI');
    controls.choose({ ...USUAL, keyboard });
    controls.learn('KeyI', 'c');
    const next = new Controls();
    next.restore(controls.text);
    expect(next.chosen).toEqual({ ...USUAL, keyboard });
    expect(next.letters.get('KeyI')).toBe('c');
    expect(next.jobOf('keyboard', 'KeyW')).toBeUndefined();
    next.restore(null);
    expect(next.chosen).toEqual(USUAL);
  });

  it('believe the keyboard of today more than that of an earlier visit', () => {
    controls.learn('KeyW', 'z');
    controls.restore('{"letters":{"KeyW":"w","KeyA":"q"}}');
    expect([...controls.letters]).toEqual([
      ['KeyW', 'z'],
      ['KeyA', 'q'],
    ]);
  });

  it('tell whoever waits for a key about one of them', () => {
    const hear = vi.fn();
    expect(controls.hear('keyboard', 'KeyI')).toBe(false);
    controls.listen('keyboard', hear);
    expect(controls.hear('gamepad', '3')).toBe(false);
    expect(controls.hear('keyboard', 'KeyI')).toBe(true);
    expect(controls.hear('keyboard', 'KeyK')).toBe(false);
    expect(hear).toHaveBeenCalledExactlyOnceWith('KeyI');
  });

  it('can be asked again from within the answer', () => {
    const second = vi.fn();
    controls.listen('keyboard', () => {
      controls.listen('keyboard', second);
    });
    controls.hear('keyboard', 'F5');
    expect(controls.hear('keyboard', 'KeyI')).toBe(true);
    expect(second).toHaveBeenCalledExactlyOnceWith('KeyI');
  });

  it('stop telling when nobody waits any more', () => {
    const hear = vi.fn();
    controls.listen('keyboard', hear);
    controls.stopListening();
    expect(controls.hear('keyboard', 'KeyI')).toBe(false);
    expect(hear).not.toHaveBeenCalled();
  });

  it('learn letters, but not the names of keys', () => {
    controls.learn('KeyW', 'z');
    controls.learn('Enter', 'Enter');
    controls.learn('KeyQ', 'Unidentified');
    controls.learn('Semicolon', 'ö');
    expect([...controls.letters]).toEqual([
      ['KeyW', 'z'],
      ['Semicolon', 'ö'],
    ]);
  });

  it('learn that a key only puts an accent on the next letter', () => {
    controls.learn('BracketLeft', 'Dead');
    expect(controls.letters.get('BracketLeft')).toBe('');
  });

  it('ask the browser for the letters where it can tell', async () => {
    await controls.askFor({ getLayoutMap: () => Promise.resolve(new Map([['KeyW', 'z']])) });
    expect(controls.letters.get('KeyW')).toBe('z');
    await expect(controls.askFor(undefined)).resolves.toBeUndefined();
    const refusing = { getLayoutMap: () => Promise.reject(new Error('SecurityError')) };
    await expect(controls.askFor(refusing)).resolves.toBeUndefined();
  });
});

describe('Gamepads', () => {
  let actions: ActionState;
  let pads: Gamepads;

  const pad = (pressed: readonly number[], axes: readonly number[] = [], mapping = 'standard'): PadLike => ({
    buttons: Array.from({ length: 17 }, (_button, index) => ({ pressed: pressed.includes(index) })),
    axes,
    mapping,
  });
  /** What is new in a frame with these gamepads. */
  const frame = (...list: readonly (PadLike | null)[]): readonly string[] => {
    actions.endFrame(16);
    pads.poll(list);
    return ACTIONS.filter((action) =>
      actions.isFresh(action),
    );
  };

  beforeEach(() => {
    actions = new ActionState();
    pads = new Gamepads(actions, controls);
  });

  it('press and let go', () => {
    expect(frame(null, pad([0, 9]))).toEqual(['confirm', 'cancel']);
    expect(frame(null, pad([0, 9]))).toEqual([]);
    expect(frame(null, pad([]))).toEqual([]);
    expect(frame(null, pad([0]))).toEqual(['confirm']);
  });

  it('keep something pressed until the last button for it is let go', () => {
    frame(pad([1, 9]));
    expect(frame(pad([9]))).toEqual([]);
    frame(pad([]));
    expect(frame(pad([9]))).toEqual(['cancel']);
  });

  it.each([
    [12, 'up'],
    [13, 'down'],
    [14, 'left'],
    [15, 'right'],
  ])('walk with button %i of the directional pad', (button, action) => {
    frame(pad([button]));
    expect(actions.direction).toBe(action);
  });

  it('walk with other buttons, if somebody has chosen them', () => {
    controls.choose({ ...USUAL, gamepad: assign(USUAL.gamepad, 'left', '6') });
    frame(pad([14]));
    expect(actions.direction).toBeNull();
    frame(pad([6]));
    expect(actions.direction).toBe('left');
  });

  it.each([
    [[0.9, 0.2], 'right'],
    [[-0.9, 0.2], 'left'],
    [[0.2, 0.9], 'down'],
    [[0.2, -0.9], 'up'],
    [[0, 0, 0.9, 0], 'right'],
    [[0.3, 0.3, 0, -0.9], 'up'],
    [[-0.9, 0, 0.9, 0], 'left'],
    [[0.3, -0.3, 0.4, 0.4], null],
    [[], null],
  ])('walk with either stick: %j is %s', (axes, action) => {
    frame(pad([], axes));
    expect(actions.direction).toBe(action);
  });

  it('do not take the triggers of an unknown gamepad for a stick', () => {
    // Some of them rest at -1.
    frame(pad([], [0, 0, -1, -1], ''));
    expect(actions.direction).toBeNull();
    frame(pad([], [-1, 0, -1, -1], ''));
    expect(actions.direction).toBe('left');
  });

  it('tell whether there is one whose buttons cannot be named', () => {
    expect(controls.hasUnknownPad).toBe(false);
    frame(pad([]), pad([], [], ''));
    expect(controls.hasUnknownPad).toBe(true);
    frame(pad([]), null);
    expect(controls.hasUnknownPad).toBe(false);
  });

  it.each([
    ['leaves a gap', [null]],
    ['disappears from the list', []],
  ])('let go of everything when one of them %s', (_how, list) => {
    frame(pad([0], [-1, 0]));
    expect(actions.direction).toBe('left');
    frame(...list);
    expect(actions.direction).toBeNull();
    expect(frame(pad([0]))).toEqual(['confirm']);
  });

  it('do what was chosen', () => {
    controls.choose({ ...USUAL, gamepad: assign(USUAL.gamepad, 'confirm', '6') });
    expect(frame(pad([0, 6]))).toEqual(['confirm']);
    expect(frame(pad([]))).toEqual([]);
    expect(frame(pad([0]))).toEqual([]);
  });

  it('hand a new button to whoever waits, and not one that is still held', () => {
    const hear = vi.fn();
    frame(pad([0]));
    controls.listen('gamepad', hear);
    frame(pad([0]));
    expect(hear).not.toHaveBeenCalled();
    expect(frame(pad([0, 1]))).toEqual([]);
    expect(hear).toHaveBeenCalledExactlyOnceWith('1');
  });

  it('do nothing with a button that has just been chosen until it is pressed again', () => {
    controls.listen('gamepad', (button) => {
      controls.choose({ ...USUAL, gamepad: assign(USUAL.gamepad, 'confirm', button) });
    });
    expect(frame(pad([6]))).toEqual([]);
    expect(frame(pad([6]))).toEqual([]);
    frame(pad([]));
    expect(frame(pad([6]))).toEqual(['confirm']);
  });

  it('end what a button began, even if it does something else by then', () => {
    frame(pad([0]));
    controls.choose({ ...USUAL, gamepad: assign(USUAL.gamepad, 'cancel', '0') });
    expect(frame(pad([0]))).toEqual([]);
    frame(pad([]));
    // Nothing is left over that would keep a new press from counting.
    controls.choose(USUAL);
    expect(frame(pad([0]))).toEqual(['confirm']);
  });
});
