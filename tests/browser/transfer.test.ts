import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TRANSFER_WORDS } from '../../src/game/presenters/transfer';
import { TransferBox } from '../../src/platform/transfer';

let parent: HTMLElement;

beforeEach(() => {
  parent = document.createElement('div');
  document.body.append(parent);
});
afterEach(() => {
  parent.remove();
});

const box = (): HTMLDialogElement => parent.querySelector('dialog') as HTMLDialogElement;
const field = (): HTMLTextAreaElement => parent.querySelector('textarea') as HTMLTextAreaElement;
const textOf = (selector: string): string | undefined => parent.querySelector(selector)?.textContent;
const button = (index: number): HTMLButtonElement =>
  parent.querySelectorAll('button')[index] as HTMLButtonElement;
const help = (): string | undefined => textOf('p');

describe('TransferBox', () => {
  it('shows a text and copies it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const transfer = new TransferBox(parent, TRANSFER_WORDS, () => ({ writeText }));
    const closed = transfer.show('my save');
    expect(box().open).toBe(true);
    expect(textOf('h2')).toBe(TRANSFER_WORDS.showTitle);
    expect([field().value, field().readOnly]).toEqual(['my save', true]);
    button(0).click();
    await vi.waitFor(() => {
      expect(help()).toBe(TRANSFER_WORDS.copied);
    });
    expect(writeText).toHaveBeenCalledWith('my save');
    button(1).click();
    await closed;
    expect(box().open).toBe(false);
  });

  it.each([
    ['is missing', () => undefined],
    ['refuses', () => ({ writeText: () => Promise.reject(new Error('NotAllowedError')) })],
  ])('says so when the clipboard %s', async (_what, clipboard) => {
    const transfer = new TransferBox(parent, TRANSFER_WORDS, clipboard);
    const closed = transfer.show('my save');
    button(0).click();
    await vi.waitFor(() => {
      expect(help()).toBe(TRANSFER_WORDS.notCopied);
    });
    button(1).click();
    await closed;
  });

  it('takes a text, and keeps the keys to itself', async () => {
    const heard = vi.fn();
    window.addEventListener('keydown', heard);
    const transfer = new TransferBox(parent, TRANSFER_WORDS, () => undefined);
    const answer = transfer.ask();
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard('was');
    expect(field().value).toBe('was');
    // The same when the cursor is no longer in the field, such as after a click on the words.
    field().blur();
    await userEvent.keyboard('w');
    expect(heard).not.toHaveBeenCalled();
    button(0).click();
    expect(await answer).toBe('was');
    await userEvent.keyboard('w');
    expect(heard).toHaveBeenCalledOnce();
    window.removeEventListener('keydown', heard);
  });

  it('lets the game know when a key is let go that was pressed before it opened', async () => {
    const letGo = vi.fn<(code: string) => void>();
    const hear = (event: KeyboardEvent): void => {
      letGo(event.code);
    };
    window.addEventListener('keyup', hear);
    await userEvent.keyboard('{Enter>}');
    const closed = new TransferBox(parent, TRANSFER_WORDS, () => undefined).show('my save');
    await userEvent.keyboard('{/Enter}');
    expect(letGo).toHaveBeenCalledWith('Enter');
    window.removeEventListener('keyup', hear);
    button(1).click();
    await closed;
  });

  it('does not let clicks and taps through to what is behind it', async () => {
    const felt = vi.fn();
    const types = ['pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchcancel'];
    for (const type of types) {
      window.addEventListener(type, felt);
    }
    const closed = new TransferBox(parent, TRANSFER_WORDS, () => undefined).show('my save');
    for (const type of types) {
      field().dispatchEvent(new Event(type, { bubbles: true }));
    }
    expect(felt).not.toHaveBeenCalled();
    for (const type of types) {
      window.removeEventListener(type, felt);
    }
    button(1).click();
    await closed;
  });

  it('is not closed by the finger that opened it', async () => {
    const answer = new TransferBox(parent, TRANSFER_WORDS, () => undefined).show('my save');
    const isOpen = (): boolean => (parent.querySelector('dialog') as HTMLDialogElement).open;
    // The finger went down on the button for OK, and comes up where the box has put its own.
    const lift = (): boolean => button(1).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    lift();
    expect(isOpen()).toBe(true);
    button(1).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    lift();
    expect(isOpen()).toBe(false);
    await answer;
  });

  it('gives nothing when it is closed', async () => {
    const transfer = new TransferBox(parent, TRANSFER_WORDS, () => undefined);
    const answer = transfer.ask();
    expect(field().value).toBe('');
    await userEvent.keyboard('{Escape}');
    expect(await answer).toBeNull();
  });
});
