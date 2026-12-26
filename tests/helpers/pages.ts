import type { Page, PageSignal, PageView } from '../../src/game/presenters/pages/page';
import type { Action } from '../../src/platform/input/actions';

/** Presses one button after the other and returns what the last one did. */
export const press = (page: Page, ...actions: Action[]): readonly PageSignal[] =>
  actions.map((action) => page.press(action)).at(-1) ?? [];

/** The sounds that somebody makes. */
export const sounds = (signals: readonly PageSignal[]): string[] =>
  signals.flatMap((signal) => (signal.type === 'sound' ? [signal.soundId] : []));

/** The lines of the list: what they are called and what stands at the right. */
export const rows = ({ list }: PageView): [string, string | undefined][] =>
  (list?.items ?? []).map(({ label, value }) => [label, value]);

/** What stands at the side, in one line each. */
export const facts = ({ side }: PageView): string[] =>
  side?.kind === 'facts'
    ? side.facts.map(({ label, value, next, trend }) =>
        [label, value, next, trend].filter((part) => part !== undefined).join(' '),
      )
    : [];
