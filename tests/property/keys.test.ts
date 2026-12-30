import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { ACTIONS, type Action } from '../../src/platform/input/actions';
import {
  add,
  assign,
  CHOOSABLE_BUTTONS,
  CHOOSABLE_KEYS,
  jobOf,
  readControls,
  USUAL,
  writeControls,
  type Jobs,
} from '../../src/platform/input/keys';

const LINES = {
  keyboard: { actions: ACTIONS, parts: CHOOSABLE_KEYS },
  gamepad: { actions: ACTIONS, parts: CHOOSABLE_BUTTONS },
} as const;

/** Any row of changes a player could make to the usual keys. */
const changed = (device: 'keyboard' | 'gamepad'): fc.Arbitrary<Jobs> =>
  fc
    .array(
      fc.tuple(
        fc.constantFrom<Action>(...LINES[device].actions),
        fc.constantFrom(...LINES[device].parts),
        fc.constantFrom(assign, add),
      ),
    )
    .map((changes) => changes.reduce<Jobs>((jobs, [action, part, give]) => give(jobs, action, part), USUAL[device]));

describe.each(['keyboard', 'gamepad'] as const)('own keys on a %s', (device) => {
  it('always leave a key for everything, and never two jobs for a key', async () => {
    await fc.assert(
      fc.property(changed(device), (jobs) => {
        const parts = LINES[device].actions.map((action) => jobs[action]);
        expect(parts.every(({ length }) => length > 0)).toBe(true);
        expect(new Set(parts.flat()).size).toBe(parts.flat().length);
      }),
    );
  });

  it('do what they were chosen for', async () => {
    const { actions, parts } = LINES[device];
    await fc.assert(
      fc.property(
        changed(device),
        fc.constantFrom<Action>(...actions),
        fc.constantFrom(...parts),
        (jobs, action, part) => {
          expect(jobOf(assign(jobs, action, part), part)).toBe(action);
          expect(jobOf(add(jobs, action, part), part)).toBe(action);
        },
      ),
    );
  });
});

describe('controls that are kept', () => {
  it('read back the same', async () => {
    await fc.assert(
      fc.property(changed('keyboard'), changed('gamepad'), (keyboard, gamepad) => {
        const chosen = { keyboard, gamepad };
        expect(readControls(writeControls(chosen, new Map())).chosen).toEqual(chosen);
      }),
    );
  });

  it('can always be used, whatever somebody has written there', async () => {
    const line = fc.array(fc.oneof(fc.constantFrom(...CHOOSABLE_KEYS), fc.string()), { maxLength: 3 });
    const keyboard = fc.record({ up: line, down: line, left: line, right: line, confirm: line, cancel: line });
    const text = fc.oneof(fc.string(), fc.json(), fc.record({ keyboard }).map((value) => JSON.stringify(value)));
    await fc.assert(
      fc.property(text, (written) => {
        const { chosen } = readControls(written);
        const parts = ACTIONS.map((action) => chosen.keyboard[action]);
        expect(parts.every(({ length }) => length > 0)).toBe(true);
        expect(new Set(parts.flat()).size).toBe(parts.flat().length);
      }),
    );
  });
});
