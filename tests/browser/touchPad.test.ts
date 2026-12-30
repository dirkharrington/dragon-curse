import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { ActionState } from '../../src/platform/input/actions';
import { USUAL_PLACES, type TouchLook, type TouchPlaces } from '../../src/platform/input/touchLayout';
import { TouchPad, type Fingers } from '../../src/platform/input/touchPad';

const NORMAL: TouchLook = { size: 'normal', arrows: 'left', seeThrough: 'off', sideways: 'beside' };

describe('the touch buttons', () => {
  let stage: HTMLElement;
  let pad: HTMLElement;
  let words: HTMLElement;
  let actions: ActionState;
  const addEventListener = vi.fn<(name: string, change: () => void) => void>();
  let fingers: { matches: boolean; addEventListener: Fingers['addEventListener'] };
  let touchPad: TouchPad;

  const part = (name: string): HTMLElement => stage.querySelector(name) as HTMLElement;
  const at = (name: string): number[] => {
    const { left, top, width, height } = part(name).getBoundingClientRect();
    return [left, top, width, height];
  };

  const send = (type: string, to: Element, clientX: number, clientY: number, pointerId = 1): Event => {
    const event = new PointerEvent(type, { pointerId, bubbles: true, cancelable: true, clientX, clientY });
    to.dispatchEvent(event);
    return event;
  };

  const touch = (type: string, name: string | null, pointerId = 1): Event => {
    const button = name === null ? null : pad.querySelector(`[data-action="${name}"]`);
    const box = button?.getBoundingClientRect() ?? { left: 390, top: 10, width: 0, height: 0 };
    return send(type, button ?? pad, box.left + box.width / 2, box.top + box.height / 2, pointerId);
  };

  /** Drags a group by some pixels, from the middle of one of its buttons. */
  const drag = (name: string, x: number, y: number, last = 'pointerup'): void => {
    const button = pad.querySelector(`[data-action="${name}"]`) as Element;
    const { left, top, width, height } = button.getBoundingClientRect();
    const [fromX, fromY] = [left + width / 2, top + height / 2];
    send('pointerdown', button, fromX, fromY);
    send('pointermove', button, fromX + x / 2, fromY + y / 2);
    send('pointermove', button, fromX + x, fromY + y);
    send(last, button, fromX + x, fromY + y);
  };

  beforeEach(async () => {
    await page.viewport(414, 896);
    // A phone of 400 by 700 pixels, with the buttons at its lower edge.
    stage = document.createElement('main');
    stage.style.cssText = 'position: fixed; inset: 0 auto auto 0; width: 400px; height: 700px;';
    stage.innerHTML = `
      <div class="pad">
        <div class="arrows" style="position: absolute; left: 16px; bottom: 16px; width: var(--arrows, 168px); height: var(--arrows, 168px)">
          <button data-action="up" style="width: 50px; height: 50px">x</button>
          <button data-action="down" style="width: 50px; height: 50px">x</button>
          <button data-action="nonsense" style="width: 50px; height: 50px">x</button>
        </div>
        <div class="buttons" style="position: absolute; right: 16px; bottom: 16px; width: 158px; height: var(--round, 72px)">
          <button data-action="confirm" style="width: 50px; height: 50px">x</button>
        </div>
      </div>
      <p style="position: absolute; margin: 0; left: 0; top: 300px; width: 400px; height: 100px"></p>`;
    document.body.append(stage);
    pad = part('.pad');
    words = part('p');
    actions = new ActionState();
    addEventListener.mockClear();
    fingers = { matches: true, addEventListener: addEventListener as Fingers['addEventListener'] };
    touchPad = new TouchPad({ stage, pad, words }, actions, fingers);
  });
  afterEach(() => {
    touchPad.disconnect();
    stage.remove();
    document.body.classList.remove('is-large');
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

  it('do not press what comes to lie under a thumb because they have moved', () => {
    touch('pointerdown', 'confirm');
    touchPad.show({ ...NORMAL, arrows: 'right' }, USUAL_PLACES);
    touch('pointermove', 'up');
    expect([actions.isHeld('confirm'), actions.isHeld('up')]).toEqual([true, false]);
    // Nor while they are being moved, or that would be over at once.
    touchPad.move(vi.fn());
    touch('pointermove', 'up');
    touch('pointerup', 'up');
    expect([actions.isHeld('confirm'), actions.isFresh('up')]).toEqual([false, false]);
    // The next touch slides as always.
    touchPad.move(null);
    touch('pointerdown', 'up');
    touch('pointermove', 'down');
    expect(actions.direction).toBe('down');
  });

  it('still follow a thumb after a setting that has nothing to do with them', () => {
    touch('pointerdown', 'up');
    touchPad.show({ ...NORMAL }, USUAL_PLACES);
    touch('pointermove', 'down');
    expect(actions.direction).toBe('down');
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

  it('are only there for fingers, and take their places as soon as there are some', () => {
    fingers.matches = false;
    expect(touchPad.isThere).toBe(false);
    touchPad.show({ ...NORMAL, size: 'very large' }, USUAL_PLACES);
    expect(at('.arrows')).toEqual([16, 516, 168, 168]);
    fingers.matches = true;
    expect(touchPad.isThere).toBe(true);
    const [name, change] = addEventListener.mock.calls[0] ?? ['', () => undefined];
    expect(name).toBe('change');
    change();
    expect(at('.arrows')).toEqual([16, 432, 252, 252]);
  });

  it('look as somebody has chosen, and say so to the picture', () => {
    const onResize = vi.fn();
    window.addEventListener('resize', onResize, { once: true });
    touchPad.show({ size: 'large', arrows: 'right', seeThrough: 'a lot', sideways: 'over' }, USUAL_PLACES);
    expect(onResize).toHaveBeenCalledOnce();
    expect([...stage.classList].sort()).toEqual(['is-over', 'is-stacked', 'is-swapped']);
    expect(pad.dataset['seeThrough']).toBe('a lot');
    expect(stage.style.getPropertyValue('--arrows')).toBe('210px');
    expect(stage.style.getPropertyValue('--round')).toBe('90px');
    touchPad.show(NORMAL, USUAL_PLACES);
    expect(stage.classList).toHaveLength(0);
    expect(pad.dataset['seeThrough']).toBe('off');
    expect(stage.style.getPropertyValue('--arrows')).toBe('');
  });

  it('leave large text its place', () => {
    const places: TouchPlaces = { ...USUAL_PLACES, upright: { round: [0, 0.5] } };
    touchPad.show(NORMAL, places);
    expect(at('.buttons')).toEqual([8, 314, 158, 72]);
    document.body.classList.add('is-large');
    touchPad.show(NORMAL, places);
    expect(at('.buttons')).toEqual([226, 612, 158, 72]);
  });

  it('can be dragged, and stay where they are dropped', () => {
    const onDrop = vi.fn((places: TouchPlaces | null) => {
      if (places !== null) {
        touchPad.show(NORMAL, places);
      }
    });
    touchPad.move(onDrop);
    expect(stage.classList.contains('is-moving')).toBe(true);
    drag('up', 50, -200);
    expect(onDrop).toHaveBeenCalledOnce();
    expect(at('.arrows')).toEqual([66, 316, 168, 168]);
    expect(at('.buttons')).toEqual([226, 612, 158, 72]);
    // Not beyond the edge.
    drag('confirm', 500, -2000);
    expect(at('.buttons')).toEqual([234, 8, 158, 72]);
    // Nothing has been pressed by that.
    expect([actions.direction, actions.isFresh('confirm'), actions.isFresh('up')]).toEqual([null, false, false]);

    touchPad.move(null);
    expect(stage.classList.contains('is-moving')).toBe(false);
    drag('up', 50, 50);
    expect(onDrop).toHaveBeenCalledTimes(2);
    expect(at('.arrows')).toEqual([66, 316, 168, 168]);
  });

  it('follow the finger that holds them, and go back where something else is', () => {
    const onDrop = vi.fn();
    touchPad.move(onDrop);
    const up = pad.querySelector('[data-action="up"]') as Element;
    send('pointerdown', up, 40, 540);
    send('pointermove', up, 140, 540);
    expect(at('.arrows')).toEqual([116, 516, 168, 168]);
    // A second finger does nothing.
    const ok = pad.querySelector('[data-action="confirm"]') as Element;
    send('pointerdown', ok, 250, 640, 2);
    send('pointermove', ok, 250, 100, 2);
    send('pointerup', ok, 250, 100, 2);
    expect(at('.buttons')).toEqual([226, 612, 158, 72]);
    send('pointerup', up, 140, 540);
    expect(onDrop).toHaveBeenCalledExactlyOnceWith(null);
    expect(at('.arrows')).toEqual([16, 516, 168, 168]);
  });

  it('still press while they can be moved, for a tap', () => {
    const onDrop = vi.fn();
    touchPad.move(onDrop);
    // A finger never stays completely still.
    drag('confirm', 4, -5);
    expect([actions.isFresh('confirm'), actions.isHeld('confirm')]).toEqual([true, false]);
    expect(at('.buttons')).toEqual([226, 612, 158, 72]);
    actions.endFrame(16);
    // Between the buttons there is nothing to press.
    const arrows = part('.arrows');
    send('pointerdown', arrows, 180, 680);
    send('pointerup', arrows, 180, 680);
    // Nor does a finger mean it that the device takes away.
    touch('pointerdown', 'confirm');
    touch('pointercancel', 'confirm');
    expect([actions.direction, actions.isFresh('confirm')]).toEqual([null, false]);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('do not move when the device takes the finger away', () => {
    const onDrop = vi.fn();
    touchPad.move(onDrop);
    drag('up', 0, -300, 'pointercancel');
    // Nor from between them.
    send('pointerdown', pad, 390, 690);
    send('pointermove', pad, 390, 10);
    send('pointerup', pad, 390, 10);
    expect(at('.arrows')).toEqual([16, 516, 168, 168]);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('begin again when the device is turned while somebody drags them', () => {
    const onDrop = vi.fn();
    touchPad.move(onDrop);
    const up = pad.querySelector('[data-action="up"]') as Element;
    send('pointerdown', up, 40, 540);
    send('pointermove', up, 40, 240);
    stage.style.width = '700px';
    stage.style.height = '400px';
    window.dispatchEvent(new Event('resize'));
    send('pointermove', up, 40, 100);
    send('pointerup', up, 40, 100);
    expect(at('.arrows')).toEqual([16, 216, 168, 168]);
    expect(onDrop).not.toHaveBeenCalled();
  });
});
