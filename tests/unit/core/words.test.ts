import { describe, expect, it } from 'vitest';

import { perform } from '../../../src/core/engine';
import { continueScript, startScript } from '../../../src/core/script/run';
import type { GameState } from '../../../src/core/state/state';
import { parseScripts } from '../../../tools/content/scripts';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent({
  scripts: parseScripts(
    'test.yaml',
    `
gap:
  - ask: What do you say?
    options:
      - { label: BRIDGE, when: has-bridge, then: [It holds.] }
      - { label: LAMP, when: [has-lamp, '!is-day'], then: [It shines.] }
      - { label: Nothing, then: [You keep quiet.] }
name:
  - spell: REX
    notes: [door, door, door]
    hints: [Try again., It begins with an R.]
  - It looks up.
fight:
  - battle: [Rat]
    background: cellar
    music: calm
    helper: { enemy: Boss, side: party, every: 2, nears: It breathes in. }
end:
  - credits: roll
  - Once more.
`,
  ),
});
const start = (scriptId: string, flags: GameState['flags'] = {}) =>
  startScript(content, makeState(content, { flags }), scriptId);

describe('answers that are not always there', () => {
  const optionsWith = (flags: GameState['flags']) => {
    const [, asked] = start('gap', flags).events;
    return asked?.type === 'asked' ? asked.options : [];
  };

  it('are offered when their time has come', () => {
    expect(optionsWith({})).toEqual(['Nothing']);
    expect(optionsWith({ 'has-lamp': true })).toEqual(['LAMP', 'Nothing']);
    expect(optionsWith({ 'has-lamp': true, 'is-day': true, 'has-bridge': true })).toEqual(['BRIDGE', 'Nothing']);
  });

  it('are counted as they are shown', () => {
    const pick = (flags: GameState['flags'], option: number) =>
      perform(content, start('gap', flags).state, { type: 'choose', option }).events;
    expect(pick({}, 0)).toEqual([{ type: 'said', speaker: null, text: 'You keep quiet.' }]);
    expect(pick({}, 1)).toEqual([]);
    expect(pick({ 'has-lamp': true }, 0)).toEqual([{ type: 'said', speaker: null, text: 'It shines.' }]);
  });
});

describe('spelling a name', () => {
  const spell = (state: GameState, word: string) => perform(content, state, { type: 'spell', word });

  it('waits until it is right, and costs nothing until then', () => {
    const { state, events } = start('name');
    expect(events.at(-1)).toEqual({ type: 'spellOpened' });
    expect(continueScript(content, state)).toEqual({ state, events: [] });
    expect(spell(state, 'XER')).toEqual({ state, events: [{ type: 'spelled', isRight: false }] });
    const { state: after, events: heard } = spell(state, 'REX');
    expect(heard).toEqual([
      { type: 'spelled', isRight: true },
      { type: 'said', speaker: null, text: 'It looks up.' },
    ]);
    expect(after.script).toEqual({ scriptId: 'name', line: 1 });
  });

  it('is nothing to do at any other time', () => {
    for (const state of [makeState(content), start('gap').state, { ...start('name').state, battle: {} as never }]) {
      expect(spell(state, 'REX')).toEqual({ state, events: [] });
    }
  });
});

describe('a battle with somebody at your side', () => {
  it('is set up by a script, with a song of its own', () => {
    expect(start('fight').state.battle?.formation).toEqual({
      foes: ['Rat'],
      background: 'cellar',
      canFlee: false,
      music: 'calm',
      helper: { enemyId: 'Boss', side: 'party', every: 2, nears: 'It breathes in.' },
    });
  });
});

describe('the credits', () => {
  it('roll, and then the script goes on', () => {
    const { state, events } = start('end');
    expect(events.at(-1)).toEqual({ type: 'creditsBegan' });
    expect(continueScript(content, state).events).toEqual([{ type: 'said', speaker: null, text: 'Once more.' }]);
  });
});
