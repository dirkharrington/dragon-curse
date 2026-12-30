import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formAddress, ISSUES, REPORT_WORDS } from '../../src/game/presenters/report';
import { ReportBox, type ReportWays } from '../../src/platform/reportBox';
import type { Sent } from '../../src/platform/reports';

const FACTS = ['Version: 1.4.0', 'Place: Title screen'];
const SAVE = { label: 'Add my game.', text: 'eyJnYW1l' };
const { failed } = REPORT_WORDS;

let parent: HTMLElement;

beforeEach(() => {
  parent = document.createElement('div');
  document.body.append(parent);
});
afterEach(() => {
  parent.remove();
});

const dialog = (): HTMLDialogElement => parent.querySelector('dialog') as HTMLDialogElement;
const fields = (): HTMLTextAreaElement[] => Array.from(parent.querySelectorAll('textarea'));
const tick = (): HTMLInputElement => parent.querySelector('input') as HTMLInputElement;
const status = (): string => parent.querySelector('[role=status]')?.textContent ?? '';
/** What stands below the tick about copying the saved game. */
const hint = (): string => parent.querySelector('[aria-live=polite]')?.textContent ?? '';
const link = (): HTMLAnchorElement => parent.querySelector('a') as HTMLAnchorElement;

/** What can be pressed at the moment, by the words on it. */
const offered = (): string[] =>
  Array.from(parent.querySelectorAll('.buttons > *'))
    .filter((element) => element.checkVisibility())
    .map((element) => element.textContent);

const press = (words: string): void => {
  const found = Array.from(parent.querySelectorAll<HTMLElement>('.buttons > *')).find(
    (element) => element.textContent === words && element.checkVisibility(),
  );
  expect(found, words).toBeDefined();
  found?.click();
};

const make = (ways: Partial<ReportWays> = {}): ReportBox =>
  new ReportBox(parent, REPORT_WORDS, { send: null, form: formAddress, clipboard: () => undefined, ...ways });

/** A click on a link must not lead away from the tests. */
const follow = (): boolean => {
  let isFollowed = false;
  const stop = (event: Event): void => {
    isFollowed = !event.defaultPrevented;
    event.preventDefault();
  };
  parent.addEventListener('click', stop, { once: true });
  link().click();
  return isFollowed;
};

describe('a report through the service', () => {
  it('is sent as it was written, and leads to where it is', async () => {
    let answer = (_sent: Sent): void => undefined;
    const send = vi.fn(
      () =>
        new Promise<Sent>((resolve) => {
          answer = resolve;
        }),
    );
    const closed = make({ send }).open(FACTS, SAVE);
    expect(dialog().open).toBe(true);
    expect(dialog().getAttribute('aria-labelledby')).toBe(dialog().querySelector('h2')?.id);
    expect(offered()).toEqual(['Send', 'Close']);
    expect(dialog().textContent).not.toContain(REPORT_WORDS.account);
    expect(Array.from(parent.querySelectorAll('li'), (line) => line.textContent)).toEqual(FACTS);

    expect(document.activeElement).toBe(fields()[0]);
    await userEvent.keyboard('It is dark.');
    await userEvent.tab();
    await userEvent.keyboard('Light.');
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(tick().checked).toBe(true);
    press('Send');
    expect(offered()).toEqual(['Sending', 'Close']);
    // Somebody who presses twice does not send it twice.
    press('Sending');
    expect(send.mock.calls).toEqual([
      [{ happened: 'It is dark.', expected: 'Light.', facts: FACTS, save: SAVE.text }],
    ]);
    answer({ isSent: true, address: `${ISSUES}12` });
    await vi.waitFor(() => {
      expect(offered()).toEqual(['See it on GitHub', 'Close']);
    });
    expect(dialog().querySelector('h2')?.textContent).toBe('Thank you');
    // Whoever cannot see the box hears it as well.
    expect(status()).toBe(REPORT_WORDS.thanks);
    expect([link().href, link().target, link().rel]).toEqual([`${ISSUES}12`, '_blank', 'noopener']);
    expect(document.activeElement).toBe(link());
    expect(fields()[0]?.checkVisibility()).toBe(false);
    expect(follow()).toBe(true);
    press('Close');
    await closed;
  });

  it('begins anew after one has been sent', async () => {
    const box = make({ send: () => Promise.resolve({ isSent: true, address: `${ISSUES}12` }) });
    void box.open(FACTS, null);
    await userEvent.keyboard('It is dark.');
    press('Send');
    await vi.waitFor(() => {
      expect(offered()).toContain('See it on GitHub');
    });
    press('Close');
    void box.open(FACTS, null);
    expect(offered()).toEqual(['Send', 'Close']);
    expect(fields().map(({ value }) => value)).toEqual(['', '']);
    press('Close');
  });

  it('needs a few words first', async () => {
    const send = vi.fn(() => Promise.resolve<Sent>({ isSent: false, why: 'offline' }));
    void make({ send }).open(FACTS, null);
    await userEvent.tab();
    press('Send');
    expect(status()).toBe(REPORT_WORDS.empty);
    expect(document.activeElement).toBe(fields()[0]);
    expect(send).not.toHaveBeenCalled();
    await userEvent.keyboard('a');
    expect(status()).toBe('');
    press('Close');
  });

  it('stays where it is without a connection, also when the box is closed', async () => {
    const answers: Sent[] = [
      { isSent: false, why: 'offline' },
      { isSent: true, address: `${ISSUES}12` },
    ];
    const box = make({ send: () => Promise.resolve(answers.shift() as Sent) });
    const closed = box.open(FACTS, SAVE);
    await userEvent.keyboard('It is dark.');
    press('Send');
    await vi.waitFor(() => {
      expect(status()).toBe(failed.offline);
    });
    // GitHub cannot be reached either.
    expect(offered()).toEqual(['Send', 'Close']);
    await userEvent.keyboard('{Escape}');
    await closed;
    void box.open(['Version: 1.4.0'], SAVE);
    expect(status()).toBe('');
    expect(fields()[0]?.value).toBe('It is dark.');
    press('Send');
    await vi.waitFor(() => {
      expect(offered()).toContain('See it on GitHub');
    });
    press('Close');
  });

  it.each(['busy', 'trouble'] as const)('can go on to GitHub in case of %s', async (why) => {
    void make({ send: () => Promise.resolve({ isSent: false, why }) }).open(FACTS, SAVE);
    await userEvent.keyboard('It is dark.');
    tick().click();
    press('Send');
    await vi.waitFor(() => {
      expect(status()).toBe(failed[why]);
    });
    expect(hint()).toBe(REPORT_WORDS.byHand);
    expect(offered()).toEqual(['Copy the saved game', 'Go on to GitHub', 'Send', 'Close']);
    expect(new URL(link().href).searchParams.get('happened')).toBe('It is dark.');
    // Nobody should send it twice, on two ways, while it is on its way again.
    press('Send');
    expect(offered()).toEqual(['Sending', 'Close']);
    expect([status(), hint()]).toEqual(['', '']);
    await vi.waitFor(() => {
      expect(offered()).toContain('Go on to GitHub');
    });
    press('Close');
  });
});

describe('a report without a service', () => {
  it("goes on to GitHub's own form with everything filled in", async () => {
    void make().open(FACTS, null);
    expect(dialog().textContent).toContain(REPORT_WORDS.account);
    expect(offered()).toEqual(['Go on to GitHub', 'Close']);
    expect(tick().checkVisibility()).toBe(false);
    expect(follow()).toBe(false);
    expect(status()).toBe(REPORT_WORDS.empty);
    await userEvent.keyboard('It is dark.');
    expect(follow()).toBe(true);
    const query = Object.fromEntries(new URL(link().href).searchParams);
    expect(query).toMatchObject({ happened: 'It is dark.', about: FACTS.join('\n') });
    press('Close');
  });

  it('has the saved game copied by hand', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    void make({ clipboard: () => ({ writeText }) }).open(FACTS, SAVE);
    expect(tick().closest('label')?.textContent).toBe(SAVE.label);
    tick().click();
    expect(hint()).toBe(REPORT_WORDS.byHand);
    expect(offered()).toEqual(['Copy the saved game', 'Go on to GitHub', 'Close']);
    press('Copy the saved game');
    await vi.waitFor(() => {
      expect(status()).toBe(REPORT_WORDS.copied);
    });
    expect(writeText).toHaveBeenCalledWith(SAVE.text);
    tick().click();
    expect([status(), hint()]).toEqual(['', '']);
    expect(offered()).toEqual(['Go on to GitHub', 'Close']);
    press('Close');
  });

  it.each([
    ['is missing', () => undefined],
    ['refuses', () => ({ writeText: () => Promise.reject(new Error('NotAllowedError')) })],
  ])('says so when the clipboard %s', async (_what, clipboard) => {
    void make({ clipboard }).open(FACTS, SAVE);
    tick().click();
    press('Copy the saved game');
    await vi.waitFor(() => {
      expect(status()).toBe(REPORT_WORDS.notCopied);
    });
    press('Close');
  });

  it('keeps the keys to itself', async () => {
    const heard = vi.fn();
    window.addEventListener('keydown', heard);
    void make().open(FACTS, null);
    await userEvent.keyboard('was');
    expect(fields()[0]?.value).toBe('was');
    expect(heard).not.toHaveBeenCalled();
    window.removeEventListener('keydown', heard);
    press('Close');
  });
});
