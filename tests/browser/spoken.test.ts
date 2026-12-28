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

  it('goes back to screen readers only', () => {
    spoken.enlarge(true);
    spoken.say(LONG);
    spoken.enlarge(false);
    expect(page.classList.contains('is-large')).toBe(false);
    expect(element.style.fontSize).toBe('');
  });
});
