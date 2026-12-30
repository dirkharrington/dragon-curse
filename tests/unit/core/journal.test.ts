import { describe, expect, it } from 'vitest';

import { countFound, knownQuests, lastNote, type Quest } from '../../../src/core/journal/journal';
import type { Flags } from '../../../src/core/state/conditions';

const isSet = (flag: string) => ({ flag, isSet: true });

const quest = (id: string): Quest => ({
  id,
  name: id,
  from: 'Tilda',
  notes: [
    { when: [isSet(`${id}-asked`)], text: 'Go.', region: 'Here' },
    { when: [isSet(`${id}-halfway`)], text: 'Go on.', region: 'There' },
  ],
  done: [isSet(`${id}-done`)],
});

describe('the journal', () => {
  it('knows a quest as soon as someone has asked for it', () => {
    expect(knownQuests({}, [quest('hinges')])).toEqual([]);
    expect(knownQuests({ 'hinges-asked': true }, [quest('hinges')])).toMatchObject([
      { isDone: false, note: 'Go.' },
    ]);
  });

  it('says where a quest goes on', () => {
    const regionWith = (flags: Flags) => knownQuests(flags, [quest('hinges')])[0]?.region;
    expect(regionWith({ 'hinges-asked': true })).toBe('Here');
    expect(regionWith({ 'hinges-asked': true, 'hinges-halfway': true })).toBe('There');
  });

  it('says the last thing that is true', () => {
    const { notes } = quest('hinges');
    expect(lastNote({}, notes)).toBeNull();
    expect(lastNote({ 'hinges-asked': true, 'hinges-halfway': true }, notes)).toBe('Go on.');
  });

  it('puts what is done at the end', () => {
    const flags = { 'a-asked': true, 'a-done': true, 'b-asked': true, 'c-asked': true, 'c-done': true } as const;
    const entries = knownQuests(flags, ['a', 'b', 'c'].map(quest));
    expect(entries.map(({ quest: { id }, isDone }) => [id, isDone])).toEqual([
      ['b', false],
      ['a', true],
      ['c', true],
    ]);
  });

  it('counts the secrets that were found', () => {
    const secret = (found: string) => ({ id: found, name: '', place: '', about: '', found, clues: [] });
    expect(countFound({ a: true, c: true }, ['a', 'b'].map(secret))).toBe(1);
  });
});
