import { describe, expect, it } from 'vitest';

import type { Song } from '../../../src/core/music/song';
import { startScript } from '../../../src/core/script/run';
import { PageNarrator, type PageView } from '../../../src/game/presenters/pages/page';
import { SpellPage } from '../../../src/game/presenters/pages/spell';
import { Session } from '../../../src/game/presenters/session';
import { parseScripts } from '../../../tools/content/scripts';
import { press, rows, sounds } from '../../helpers/pages';
import { makeContent, makeState } from '../../helpers/world';

const note = (pitch: number): Song => ({
  loop: false,
  seconds: 1,
  voices: [{ wave: 'soft', volume: 1, notes: [{ at: 0, seconds: 1, pitch }] }],
});
const silence: Song = { loop: false, seconds: 1, voices: [] };

const content = makeContent({
  sounds: { d: note(294), f: note(349), a: note(440), silence },
  scripts: parseScripts(
    'test.yaml',
    `
name:
  - spell: ROSE
    notes: [d, f, a, d]
    hints: [It begins low., 'It smells nice. Nobody asks it why.']
  - It looks up.
mute:
  - { spell: NO, notes: [silence, silence], hints: [It is short.] }
`,
  ),
});

const open = (scriptId = 'name') => {
  const { state } = startScript(content, makeState(content), scriptId);
  const session = new Session(content, state);
  return { session, page: new SpellPage(session) };
};

/** The places, with a dot for each that is empty. */
const word = ({ side }: PageView): string =>
  side?.kind === 'word' ? side.places.map((place) => place?.letter ?? '.').join('') : '';

describe('spelling a name', () => {
  it('offers the letters by the alphabet, and says how high they sound', () => {
    const { page } = open();
    expect(page.view).toMatchObject({ title: 'A name', detail: 'It begins low.', side: { title: 'So far' } });
    expect(rows(page.view)).toEqual([
      ['E', 'lowest'],
      ['O', 'middle'],
      ['R', 'lowest'],
      ['S', 'highest'],
    ]);
    expect(word(page.view)).toBe('....');
  });

  it('sounds the note of a letter when the cursor comes to it, and when it is put down', () => {
    const { page } = open();
    expect(sounds(press(page, 'down'))).toEqual(['f']);
    expect(sounds(press(page, 'confirm'))).toEqual(['f']);
    expect(word(page.view)).toBe('O...');
    expect(page.view.side).toMatchObject({ places: [{ letter: 'O', height: 0.5 }, null, null, null] });
    // The cursor stays where it was, on the letter that has moved up.
    expect(page.cursorSound).toBe('d');
    expect(sounds(press(page, 'down', 'down'))).toEqual(['cursor']);
    expect(page.view.list?.selected.label).toBe('Take one back');
  });

  it('takes letters back, one at a time', () => {
    const { page } = open();
    expect(sounds(press(page, 'cancel'))).toEqual(['bump']);
    press(page, 'confirm', 'confirm');
    expect(word(page.view)).toBe('EO..');
    expect(press(page, 'cancel')).toEqual([{ type: 'sound', soundId: 'cancel' }]);
    expect(word(page.view)).toBe('E...');
    press(page, 'up');
    expect(sounds(press(page, 'confirm'))).toEqual(['cancel']);
    expect(word(page.view)).toBe('....');
    expect(rows(page.view)).toHaveLength(4);
  });

  it('starts over after a mistake, with a clearer hint each time', () => {
    const { page, session } = open();
    for (const hint of ['It smells nice.', 'It smells nice.']) {
      press(page, 'confirm', 'confirm', 'confirm', 'confirm');
      expect(rows(page.view).map(([label]) => label)).toEqual(['Say it', 'Take one back']);
      expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
      expect(word(page.view)).toBe('....');
      expect(page.view.detail).toContain(hint);
    }
    expect(session.state.script).not.toBeNull();
  });

  it('closes when the name is right, and hands over what happens then', () => {
    const { page, session } = open();
    const tap = (label: string) => page.tap('row', page.view.list?.items.findIndex((row) => row.label === label));
    ['R', 'O', 'S', 'E'].forEach(tap);
    expect(word(page.view)).toBe('ROSE');
    expect(tap('Say it')).toEqual([
      {
        type: 'closed',
        events: [
          { type: 'spelled', isRight: true },
          { type: 'said', speaker: null, text: 'It looks up.' },
        ],
      },
    ]);
    expect(session.state.script).toEqual({ scriptId: 'name', line: 1 });
  });

  it('can be followed by ear', () => {
    const { page } = open();
    const narrator = new PageNarrator();
    expect(narrator.tell(page.view)).toBe('A name. E: lowest. It begins low. So far, 4 to go');
    press(page, 'confirm');
    expect(narrator.tell(page.view)).toBe('O: middle. It begins low. So far, E, 3 to go');
  });

  it('works without a tune', () => {
    expect(rows(open('mute').page.view)).toEqual([
      ['N', 'lowest'],
      ['O', 'lowest'],
    ]);
  });

  it('needs something to spell', () => {
    expect(() => new SpellPage(new Session(content, makeState(content)))).toThrow('nothing to spell');
  });
});
