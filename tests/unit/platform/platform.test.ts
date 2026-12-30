import { describe, expect, it } from 'vitest';

import { ActionState } from '../../../src/platform/input/actions';
import { Store } from '../../../src/platform/store';

describe('Store', () => {
  it('keeps texts under its own names', () => {
    const kept = new Map<string, string>();
    const store = new Store(
      () => ({
        getItem: (name) => kept.get(name) ?? null,
        setItem: (name, text) => {
          kept.set(name, text);
        },
      }),
      'game/',
    );
    expect(store.read('a')).toBeNull();
    expect(store.write('a', '1')).toBe(true);
    expect(store.read('a')).toBe('1');
    expect([...kept.keys()]).toEqual(['game/a']);
  });

  it('carries on where storage is forbidden', () => {
    const store = new Store(() => {
      throw new Error('SecurityError');
    }, 'game/');
    expect(store.read('a')).toBeNull();
    expect(store.write('a', '1')).toBe(false);
  });
});

describe('ActionState', () => {
  it('goes where the last key points, and back when it is let go', () => {
    const state = new ActionState();
    expect(state.direction).toBeNull();
    state.press('a', 'up');
    state.press('b', 'left');
    state.endFrame(16);
    expect(state.direction).toBe('left');
    state.release('b', 'left');
    expect(state.direction).toBe('up');
    state.releaseAll();
    expect(state.direction).toBeNull();
  });

  it('holds an action until every device has let go', () => {
    const state = new ActionState();
    state.press('key', 'up');
    state.press('key', 'up');
    state.press('pad', 'up');
    state.endFrame(16);
    state.release('key', 'up');
    expect(state.direction).toBe('up');
    state.release('pad', 'up');
    expect(state.direction).toBeNull();
    state.release('pad', 'up');
    state.release('pad', 'confirm');
  });

  it('knows what is held down', () => {
    const state = new ActionState();
    expect(state.isHeld('confirm')).toBe(false);
    state.press('key', 'confirm');
    state.press('finger', 'confirm');
    state.endFrame(16);
    state.release('key', 'confirm');
    expect(state.isHeld('confirm')).toBe(true);
    state.release('finger', 'confirm');
    expect(state.isHeld('confirm')).toBe(false);
  });

  it('is fresh for one frame only', () => {
    const state = new ActionState();
    state.press('key', 'confirm');
    expect(state.isFresh('confirm')).toBe(true);
    state.endFrame(16);
    expect(state.isFresh('confirm')).toBe(false);
  });

  it('notices a tap that is shorter than a frame', () => {
    const state = new ActionState();
    state.press('touch', 'down');
    state.release('touch', 'down');
    expect(state.direction).toBe('down');
    expect(state.cursor).toBe('down');
    state.endFrame(16);
    expect(state.direction).toBeNull();
    expect(state.cursor).toBeNull();
  });

  it('repeats the cursor while a direction is held', () => {
    const state = new ActionState();
    state.press('key', 'down');
    const moves: number[] = [];
    for (let time = 0; time < 700; time += 20) {
      if (state.cursor === 'down') moves.push(time);
      state.endFrame(20);
    }
    expect(moves[0]).toBe(0);
    expect(moves[1]).toBe(340);
    expect(moves.length).toBeGreaterThan(3);
  });

  it('keeps a direction held for walking away from the cursor until it is pressed again', () => {
    const state = new ActionState();
    state.press('key', 'down');
    state.endFrame(20);
    state.stopRepeating();
    for (let time = 0; time < 700; time += 20) {
      expect(state.cursor).toBeNull();
      expect(state.direction).toBe('down');
      state.endFrame(20);
    }
    state.release('key', 'down');
    state.press('key', 'down');
    expect(state.cursor).toBe('down');
    state.endFrame(400);
    expect(state.cursor).toBe('down');
  });
});
