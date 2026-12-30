import type { Page, PageSignal, PageView } from '../../src/game/presenters/pages/page';
import type { MenuAction } from '../../src/platform/input/actions';

/** Presses one button after the other and returns what the last one did. */
export const press = (page: Page, ...actions: MenuAction[]): readonly PageSignal[] =>
  actions.map((action) => page.press(action)).at(-1) ?? [];

/** The sounds that somebody makes. */
export const sounds = (signals: readonly PageSignal[]): string[] =>
  signals.flatMap((signal) => (signal.type === 'sound' ? [signal.soundId] : []));

/** The lines of the list: what they are called and what stands at the right. */
export const rows = ({ list }: PageView): [string, string | undefined][] =>
  (list?.items ?? []).map(({ label, value }) => [label, value]);

const inOne = (...parts: readonly (string | undefined)[]): string =>
  parts.filter((part) => part !== undefined).join(' ');

/** What stands at the side, in one line each. */
export const facts = ({ side }: PageView): string[] =>
  side?.kind === 'facts'
    ? side.facts.map(({ label, value, next, trend }) => inOne(label, value, next, trend))
    : [];

/** The small table at the side, in one line each, from its heads on. */
export const table = ({ side }: PageView): string[] =>
  side?.kind === 'facts' && side.table !== undefined
    ? [
        side.table.heads.join(' | '),
        ...side.table.rows.map(({ label, values, note }) =>
          [label, note ?? values.map(({ value, next, trend }) => inOne(value, next, trend))].flat().join(' | '),
        ),
      ]
    : [];
