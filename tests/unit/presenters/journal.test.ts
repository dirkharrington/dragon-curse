import { describe, expect, it } from 'vitest';

import type { Secret } from '../../../src/core/journal/journal';
import type { GameState } from '../../../src/core/state/state';
import { JournalPage } from '../../../src/game/presenters/pages/journal';
import { PageNarrator } from '../../../src/game/presenters/pages/page';
import { Session } from '../../../src/game/presenters/session';
import { facts, press, rows, sounds } from '../../helpers/pages';
import { makeContent, makeState } from '../../helpers/world';

const isSet = (flag: string) => ({ flag, isSet: true });

const secret = (id: string, clues: Secret['clues']): Secret => ({
  id,
  name: `The ${id}`,
  place: 'Field',
  about: `It was the ${id}.`,
  found: `found-${id}`,
  clues,
});

const base = makeContent();
const content = makeContent({
  quests: ['hinges', 'goose'].map((id) => ({
    id,
    name: `The ${id}`,
    from: 'Pip',
    notes: [{ when: [isSet(`${id}-asked`)], text: `Find the ${id}.` }],
    done: [isSet(`${id}-done`)],
  })),
  secrets: [
    secret('egg', [
      { when: [], text: 'Look down.' },
      { when: [isSet('told')], text: 'Look under the tree.' },
    ]),
    secret('key', [{ when: [isSet('told')], text: 'Look up.' }]),
  ],
  enemies: {
    Rat: { ...base.enemies['Rat'], about: 'It has teeth.', drop: { itemId: 'scrap', chance: 1 } } as never,
    Moth: base.enemies['Moth'] as never,
    Boss: base.enemies['Boss'] as never,
    Legend: { ...base.enemies['Boss'], id: 'Legend', isListed: false } as never,
  },
});

const open = (changes: Partial<GameState> = {}): JournalPage =>
  new JournalPage(new Session(content, makeState(content, changes)));

describe('the journal', () => {
  it('begins empty', () => {
    const { view } = open();
    expect(view).toMatchObject({
      title: 'Journal',
      tabs: ['Quests', 'Creatures', 'Secrets'],
      corner: '',
      list: null,
      side: null,
      empty: 'Nobody has asked you for anything yet.',
    });
  });

  it('lists what was asked, and what is done', () => {
    const page = open({ flags: { 'hinges-asked': true, 'hinges-done': true, 'goose-asked': true } });
    expect(page.view.corner).toBe('1 of 2 done');
    expect(rows(page.view)).toEqual([
      ['The goose', undefined],
      ['The hinges', 'Done'],
    ]);
    expect(page.view.detail).toBe('Find the goose.');
    expect(facts(page.view)).toEqual(['Asked by Pip']);
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
  });

  it('never ends a quest whose end is not written yet', () => {
    const page = new JournalPage(
      new Session(
        { ...content, quests: content.quests.map((quest) => ({ ...quest, done: null })) },
        makeState(content, { flags: { 'goose-asked': true, 'goose-done': true } }),
      ),
    );
    expect(page.view.corner).toBe('0 of 1 done');
    expect(rows(page.view)).toEqual([['The goose', undefined]]);
  });

  it('describes the creatures that were beaten, and hides the others', () => {
    const page = open({ beaten: { Rat: 3, Moth: 1 } });
    press(page, 'right');
    expect(page.view.corner).toBe('2 of 3');
    expect(rows(page.view)).toEqual([
      ['Rat', '3 beaten'],
      ['Moth', '1 beaten'],
      ['???', undefined],
    ]);
    expect(page.view.detail).toBe('It has teeth.');
    expect(facts(page.view)).toEqual(['HP 20', 'Attack 14', 'Defence 8', 'Agility 5', 'Drops scrap']);
    press(page, 'down');
    expect(facts(page.view).slice(4)).toEqual(['Weak to Fire', 'Resists Frost']);
    press(page, 'down');
    expect(page.view).toMatchObject({
      side: { title: '???', facts: [] },
      detail: 'You have not beaten one of these yet.',
    });
    expect(new PageNarrator().tell(page.view)).toBe(
      'Journal. 2 of 3. Creatures. Unknown. You have not beaten one of these yet.',
    );
  });

  it('keeps the secrets, but not the clues', () => {
    const page = open({ flags: { 'found-key': true } });
    press(page, 'left');
    expect(page.view.corner).toBe('1 of 50');
    expect(rows(page.view)).toEqual([
      ['???', undefined],
      ['The key', 'Found'],
    ]);
    expect(page.view.detail).toBe('Look down.');
    expect(facts(page.view)).toEqual(['Where Field']);
    press(page, 'down');
    expect(page.view.detail).toBe('It was the key.');

    const told = open({ flags: { told: true } });
    press(told, 'left');
    expect(told.view.detail).toBe('Look under the tree.');
    const quiet = open();
    press(quiet, 'left', 'down');
    expect(quiet.view.detail).toBe('Nobody has said a word about it.');
  });
});
