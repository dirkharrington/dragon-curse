import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Spoken } from '../../src/platform/spoken';

const LONG = 'The mill has stood here for three hundred years and nobody has ever asked it. '.repeat(4);

let page: HTMLElement;
let element: HTMLElement;
let spoken: Spoken;

beforeEach(() => {
  page = document.createElement('div');
  element = document.createElement('p');
  element.style.cssText = 'width: 600px; height: 120px; overflow-y: auto;';
  // The page decides how large letters are. The element only makes them smaller.
  const style = document.createElement('style');
  style.textContent = '.is-large p { font: 30px/1.35 sans-serif; margin: 0; }';
  page.append(style, element);
  document.body.append(page);
  spoken = new Spoken(element, page);
});
afterEach(() => {
  // It goes on listening to the keyboard, and must not answer for the next one.
  spoken.enlarge(false);
  page.remove();
});

const sizeOf = (): number => Number.parseFloat(getComputedStyle(element).fontSize);

describe('Spoken', () => {
  it('says things to screen readers and changes nothing else', () => {
    spoken.say(LONG);
    expect(element.textContent).toBe(LONG);
    expect(page.classList.contains('is-large')).toBe(false);
    expect(element.style.fontSize).toBe('');
  });

  it('shows short texts as large as the page wants them', () => {
    spoken.enlarge(true);
    spoken.say('Hearthmere');
    expect(sizeOf()).toBe(30);
  });

  it('makes a long text smaller, but never small', () => {
    spoken.enlarge(true);
    spoken.say(LONG.slice(0, 160));
    expect(sizeOf()).toBeLessThan(30);
    expect(sizeOf()).toBeGreaterThan(20);
    expect(element.scrollHeight).toBeLessThanOrEqual(element.clientHeight);
    spoken.say(LONG);
    expect(sizeOf()).toBe(20);
    spoken.say('');
    expect(sizeOf()).toBe(30);
  });

  it('fits the words again when their place changes', async () => {
    spoken.enlarge(true);
    spoken.say(LONG.slice(0, 160));
    element.style.height = '400px';
    await vi.waitFor(() => {
      expect(sizeOf()).toBe(30);
    });
  });

  it('puts what the words belong to before them, for those who read', () => {
    spoken.say('No', 'Well?');
    expect(element.textContent).toBe('No');
    spoken.enlarge(true);
    spoken.say('Yes', 'Well?');
    expect(element.textContent).toBe('Well? Yes');
    // Listeners have heard the question already.
    expect(element.querySelector('[aria-hidden="true"]')?.textContent).toBe('Well? ');
    spoken.say('Tamsin, 40 of 40 HP', 'Rowan');
    expect(element.textContent).toBe('Rowan: Tamsin, 40 of 40 HP');
    spoken.say('Hearthmere');
    expect(element.childElementCount).toBe(0);
  });

  it('turns the pages of what is too long even so', () => {
    const press = (code: string, held: KeyboardEventInit = {}): boolean =>
      document.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true, ...held }));
    spoken.say(LONG.repeat(3));
    expect(press('PageDown')).toBe(true);
    spoken.enlarge(true);
    // The browser turns to another tab with these, for example.
    for (const held of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      expect(press('PageDown', held)).toBe(true);
    }
    expect(element.scrollTop).toBe(0);
    expect(press('PageDown')).toBe(false);
    const { scrollTop } = element;
    expect(scrollTop).toBeGreaterThan(60);
    expect(press('KeyX')).toBe(true);
    expect(element.scrollTop).toBe(scrollTop);
    press('PageUp');
    expect(element.scrollTop).toBe(0);
  });

  it('goes back to screen readers only', () => {
    spoken.enlarge(true);
    spoken.say(LONG);
    spoken.enlarge(false);
    expect(page.classList.contains('is-large')).toBe(false);
    expect(element.style.fontSize).toBe('');
  });
});
