import { describe, expect, it } from 'vitest';

import type { Ending, Rematch } from '../../../src/core/journal/journal';
import { writeSave } from '../../../src/core/save/save';
import type { GameState } from '../../../src/core/state/state';
import { AwardShelf } from '../../../src/game/presenters/awards';
import { creditsOf, creditsWords } from '../../../src/game/presenters/credits';
import { titleLook } from '../../../src/game/presenters/endings';
import { JournalPage } from '../../../src/game/presenters/pages/journal';
import { SaveSlots } from '../../../src/game/presenters/saves';
import { Session } from '../../../src/game/presenters/session';
import { facts, press, rows } from '../../helpers/pages';
import { makeContent, makeState } from '../../helpers/world';

const ending = (id: string, more: Partial<Ending> = {}): Ending => ({
  id,
  name: `The ${id}`,
  about: `It went ${id}.`,
  clue: `It could go ${id}.`,
  seen: `seen-${id}`,
  now: `now-${id}`,
  ...more,
});

const isSet = (flag: string) => ({ flag, isSet: true });
const content = makeContent({
  endings: [ending('well', { picture: 'morning' }), ending('badly')],
  awards: ['tea', 'goose'].map((id) => ({
    id,
    name: id,
    kind: 'story' as const,
    task: 'Go.',
    about: 'Oh.',
    proof: { type: 'flags' as const, flags: [id] },
  })),
  credits: [{ title: 'Thanks to', lines: [{ label: 'Pip', value: 'the tea' }, { label: 'And you.' }] }],
  quests: ['tea', 'goose'].map((id) => ({
    id,
    name: id,
    from: 'Pip',
    notes: [{ when: [], text: 'Go.', region: 'Here' }],
    done: [isSet(id)],
  })),
});

const slotsWith = (...games: GameState['flags'][]): SaveSlots => {
  const kept = games.map((flags, index) =>
    writeSave({ state: makeState(content, { flags }), seconds: 0, savedAt: index }),
  );
  const names = ['save-1', 'autosave', 'save-2'];
  return new SaveSlots(content, { read: (name) => kept[names.indexOf(name)] ?? null, write: () => true });
};

const look = (slots: SaveSlots, awards = new AwardShelf(content)) => titleLook(content, slots, awards);

describe('the title', () => {
  it('counts the awards above the endings, from the first one on', () => {
    const shelf = new AwardShelf(content);
    shelf.add({ state: makeState(content, { flags: { tea: true } }), seconds: 0, savedAt: 0 });
    expect(look(slotsWith(), shelf).notes).toEqual(['Awards: 1 of 2']);
    expect(look(slotsWith({ 'seen-well': true }), shelf).notes).toEqual(['Awards: 1 of 2', 'Endings: 1 of 2']);
  });

  it('stays as it is until somebody has seen an ending', () => {
    expect(look(slotsWith())).toEqual({ picture: 'title', notes: [] });
    expect(look(slotsWith({ tea: true }))).toEqual({ picture: 'title', notes: [] });
  });

  it('changes for good after some endings, and not after others', () => {
    expect(look(slotsWith({ 'seen-badly': true }))).toEqual({
      picture: 'title',
      notes: ['Endings: 1 of 2'],
    });
    // A new game does not make it forget.
    expect(look(slotsWith({ 'seen-well': true }, {}, { 'seen-badly': true }))).toEqual({
      picture: 'morning',
      notes: ['Endings: 2 of 2'],
    });
  });
});

describe('the journal after an ending', () => {
  const open = (flags: GameState['flags']) =>
    new JournalPage(new Session(content, makeState(content, { flags })));

  it('has a page for the endings, and says nothing of it before', () => {
    expect(open({}).view.tabs).toEqual(['Quests', 'Creatures', 'Secrets', 'Awards']);
    const page = open({ 'seen-badly': true });
    expect(page.view.tabs).toEqual(['Quests', 'Creatures', 'Secrets', 'Awards', 'Endings', 'Rematches']);
    press(page, 'left', 'left');
    expect(page.view).toMatchObject({ corner: '1 of 2', detail: 'It could go well.' });
    expect(rows(page.view)).toEqual([
      ['???', undefined],
      ['The badly', 'Seen'],
    ]);
    press(page, 'down');
    expect(page.view).toMatchObject({ detail: 'It went badly.', side: { title: 'The badly', facts: [] } });
  });
});

describe('the rematches in the journal', () => {
  const again = (id: string, enemyId: string | null, open: Rematch['open']): Rematch => ({
    id,
    name: `${id} again`,
    about: `${id} has learned something.`,
    clues: [
      { when: [], text: `Somebody has heard of ${id}.` },
      { when: [isSet('book')], text: `There is no ${id} yet.` },
    ],
    enemyId,
    open,
    won: `won-${id}`,
  });
  const book = makeContent({
    endings: [ending('well')],
    rematches: [again('Rat', 'Rat', []), again('Moth', 'Moth', [isSet('met-moth')]), again('all', null, [isSet('won-Rat')])],
  });
  const open = (flags: GameState['flags']) => {
    const page = new JournalPage(new Session(book, makeState(book, { flags: { 'seen-well': true, ...flags } })));
    press(page, 'left');
    return page;
  };

  it('say what is different, and hide what cannot be fought yet', () => {
    const page = open({});
    expect(page.view.corner).toBe('0 of 3');
    expect(rows(page.view)).toEqual([['Rat again', undefined], ['???', undefined], ['???', undefined]]);
    expect(page.view.detail).toBe('Rat has learned something.');
    // How strong it is remains to be found out.
    expect(facts(page.view)).toEqual([]);
    press(page, 'down');
    // The last thing that is known counts, as with secrets.
    expect(page.view.detail).toBe('Somebody has heard of Moth.');
    const later = open({ book: true });
    press(later, 'down');
    expect(later.view.detail).toBe('There is no Moth yet.');
  });

  it('keep a mark of everything that was won, and what is known about it since', () => {
    const page = open({ 'won-Rat': true, 'won-all': true });
    expect(page.view.corner).toBe('2 of 3');
    expect(rows(page.view)).toEqual([['Rat again', 'Won'], ['???', undefined], ['all again', 'Won']]);
    expect(facts(page.view)).toContain('HP 20');
    press(page, 'up');
    expect(facts(page.view)).toEqual([]);
  });
});

describe('the credits', () => {
  it('say how it ended, what the player did, and who made it', () => {
    const state = makeState(content, {
      flags: { 'now-badly': true, 'seen-well': true, tea: true },
      beaten: { Rat: 3, Moth: 2 },
    });
    const cards = creditsOf(new Session(content, state, 3720));
    expect(cards.map(creditsWords)).toEqual([
      'The badly. It went badly.',
      'Your journey. Time played: 1:02. Level: 1. Secrets: 0 of 50. Quests: 1 of 2. Creatures beaten: 5.',
      'Thanks to. Pip: the tea. And you.',
    ]);
  });
});
