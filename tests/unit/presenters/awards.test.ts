import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { Award } from '../../../src/core/awards/awards';
import type { GameContent } from '../../../src/content/types';
import { perform } from '../../../src/core/engine';
import { newPiece } from '../../../src/core/party/hero';
import type { Command } from '../../../src/core/state/events';
import { AwardShelf } from '../../../src/game/presenters/awards';
import type { TextStore } from '../../../src/game/presenters/saves';
import { Session } from '../../../src/game/presenters/session';
import { hero, battleWith } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const award = (id: string, proof: Award['proof'], more: Partial<Award> = {}): Award => ({
  id,
  name: id.toUpperCase(),
  kind: 'skill',
  task: 'Go.',
  about: 'Oh.',
  proof,
  ...more,
});

const AWARDS = [
  award('found', { type: 'flags', flags: ['found'] }),
  award('rich', { type: 'count', of: 'gold', least: 100 }),
  award('walked', { type: 'count', of: 'steps', least: 2 }),
  award('fists', { type: 'feat', feat: 'bare-hands' }),
  award('second', { type: 'chapter', chapter: 1 }, { isGrand: true }),
];

const content: GameContent = makeContent({ awards: AWARDS });

/** A browser that keeps things, or one that refuses to. */
const browser = (kept: Record<string, string> = {}, isKeeping = true): TextStore & { kept: Record<string, string> } => ({
  kept,
  read: (name) => (isKeeping ? (kept[name] ?? null) : null),
  write: (name, text) => {
    if (isKeeping) kept[name] = text;
    return isKeeping;
  },
});

const save = (changes: Parameters<typeof makeState>[1], awards?: readonly string[]) => ({
  state: makeState(content, changes),
  seconds: 0,
  savedAt: 0,
  ...(awards === undefined ? {} : { awards }),
});

describe('AwardShelf', () => {
  it('is empty at first, and has room for all of them', () => {
    const shelf = new AwardShelf(content, browser());
    expect(shelf.note).toBe('');
    expect(shelf.won).toEqual([]);
    expect(shelf.nextSign()).toBeNull();
  });

  it('counts at once what a save proves, and what comes with it', () => {
    const store = browser();
    const shelf = new AwardShelf(content, store);
    shelf.add(save({ gold: 250 }, ['fists']));
    expect(shelf.won).toEqual(['rich', 'fists']);
    expect(shelf.has('rich')).toBe(true);
    expect(shelf.has('found')).toBe(false);
    expect(shelf.note).toBe('Awards: 2 of 5');
    // It is there on the next visit, without any save.
    expect(new AwardShelf(content, store).won).toEqual(['rich', 'fists']);
  });

  it('never takes one away again', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.add(save({ gold: 250 }));
    shelf.add(save({ gold: 0 }));
    expect(shelf.won).toEqual(['rich']);
  });

  it('loses only what is damaged', () => {
    const shelf = (text: string) => new AwardShelf(content, browser({ awards: text })).won;
    expect(shelf('["rich", 7, null, {"a": 1}, "found"]')).toEqual(['found', 'rich']);
    expect(shelf('{"rich": true}')).toEqual([]);
    expect(shelf('["rich"')).toEqual([]);
    expect(shelf('null')).toEqual([]);
  });

  it('does not trust what comes with a save, either', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.add({ ...save({}), awards: { length: 3 } as unknown as readonly string[] });
    expect(shelf.won).toEqual([]);
  });

  it('keeps what a later version has added, and does not count it', () => {
    const store = browser({ awards: '["from-tomorrow"]' });
    const shelf = new AwardShelf(content, store);
    expect(shelf.note).toBe('');
    shelf.add(save({ gold: 250 }));
    expect(shelf.note).toBe('Awards: 1 of 5');
    expect(JSON.parse(store.kept['awards'] as string)).toEqual(['from-tomorrow', 'rich']);
  });

  it('does not forget what another window has won meanwhile', () => {
    const store = browser();
    const [one, other] = [new AwardShelf(content, store), new AwardShelf(content, store)];
    one.add(save({ gold: 250 }));
    other.add(save({ flags: { found: true } }));
    expect(new AwardShelf(content, store).won).toEqual(['found', 'rich']);
  });

  it('remembers for this visit what the browser refuses to keep', () => {
    const shelf = new AwardShelf(content, browser({}, false));
    shelf.add(save({ gold: 250 }));
    expect(shelf.won).toEqual(['rich']);
    expect(shelf.note).toBe('Awards: 1 of 5');
  });

  it('writes nothing as long as there is nothing new', () => {
    let writes = 0;
    const store = { read: () => '["rich"]', write: () => (writes += 1) > 0 };
    const shelf = new AwardShelf(content, store);
    shelf.add(save({ gold: 250 }, ['rich']));
    shelf.see(makeState(content, { gold: 300 }), []);
    expect(writes).toBe(0);
  });
});

describe('the signs', () => {
  const texts = (shelf: AwardShelf): readonly string[] => {
    const found: string[] = [];
    for (let sign = shelf.nextSign(); sign !== null; sign = shelf.nextSign()) {
      found.push(sign.words);
      shelf.wasShown(sign, 1);
    }
    return found;
  };

  it('come one after the other, each only once', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.see(makeState(content, { gold: 100, flags: { found: true } }), ['bare-hands']);
    shelf.see(makeState(content, { gold: 100, flags: { found: true } }), ['bare-hands']);
    expect(shelf.nextSign()).toMatchObject({ name: 'FOUND', awards: [{ id: 'found' }], isGrand: false });
    expect(texts(shelf)).toEqual(['Award: FOUND', 'Award: RICH', 'Award: FISTS']);
    expect(shelf.nextSign()).toBeNull();
  });

  it('are one big one when there are more than three', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.add(save({ gold: 100, steps: 2, flags: { found: true } }, ['fists']));
    expect(shelf.nextSign()).toMatchObject({
      name: '4 awards',
      about: 'The Journal has the list.',
      words: '4 awards. The Journal has the list.',
      total: '4 of 5',
      isGrand: true,
    });
    expect(texts(shelf)).toHaveLength(1);
  });

  it('are big for some awards even when they are alone', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.add(save({ chapter: 2 }));
    expect(shelf.nextSign()).toMatchObject({
      name: 'SECOND',
      about: 'Oh.',
      words: 'Award: SECOND. Oh.',
      total: '1 of 5',
      isGrand: true,
    });
  });

  it('take the small ones along when there is a big one among them', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.add(save({ gold: 100, chapter: 2, flags: { found: true } }));
    expect(shelf.nextSign()).toMatchObject({
      name: '3 awards',
      about: 'FOUND, RICH and SECOND',
      words: '3 awards. FOUND, RICH and SECOND',
      isGrand: true,
    });
    expect(texts(shelf)).toHaveLength(1);
  });

  it('come again when something got in the way before anybody could read them', () => {
    const shelf = new AwardShelf(content, browser());
    shelf.add(save({ gold: 100, flags: { found: true } }));
    const sign = shelf.nextSign();
    if (sign === null) throw new Error('no sign');
    expect(shelf.wasShown(sign, 0.4)).toBe(false);
    expect(shelf.nextSign()).toEqual(sign);
    expect(shelf.wasShown(sign, 0.6)).toBe(true);
    expect(texts(shelf)).toEqual(['Award: RICH']);
  });

  it('wait for the next visit when somebody leaves before they come', () => {
    const store = browser();
    new AwardShelf(content, store).add(save({ gold: 100, flags: { found: true } }));
    const next = new AwardShelf(content, store);
    const sign = next.nextSign();
    if (sign === null) throw new Error('no sign');
    next.wasShown(sign, 1);
    expect(texts(new AwardShelf(content, store))).toEqual(['Award: RICH']);
    expect(texts(new AwardShelf(content, store))).toEqual([]);
  });

  it('tell what was won in another window that is gone', () => {
    const store = browser();
    const shelf = new AwardShelf(content, store);
    new AwardShelf(content, store).add(save({ gold: 100, flags: { found: true } }));
    const other = new AwardShelf(content, store);
    const sign = other.nextSign();
    if (sign === null) throw new Error('no sign');
    other.wasShown(sign, 1);
    // By now FOUND was told over there, and RICH was not. Both count here as well.
    shelf.see(makeState(content), ['bare-hands']);
    expect(shelf.won).toEqual(['found', 'rich', 'fists']);
    expect(texts(shelf)).toEqual(['Award: RICH', 'Award: FISTS']);
    expect(store.kept['awards-untold']).toBe('[]');
  });

  it('leave alone what another window still has to tell', () => {
    const store = browser();
    const shelf = new AwardShelf(content, store);
    shelf.see(makeState(content), ['bare-hands']);
    new AwardShelf(content, store).add(save({ gold: 100 }));
    expect(texts(shelf)).toEqual(['Award: FISTS']);
    expect(texts(new AwardShelf(content, store))).toEqual(['Award: RICH']);
  });

  it('are not for something that nobody has won', () => {
    const shelf = new AwardShelf(content, browser({ awards: '["rich"]', 'awards-untold': '["rich", "found", "moon"]' }));
    expect(texts(shelf)).toEqual(['Award: RICH']);
    expect(texts(new AwardShelf(content, browser({ awards: '["rich"]', 'awards-untold': '{' })))).toEqual([]);
  });

  it('do not come for what was won on an earlier visit', () => {
    expect(new AwardShelf(content, browser({ awards: '["rich"]' })).nextSign()).toBeNull();
  });
});

describe('a game with awards', () => {
  it('sees what a game proves after every step, and keeps it at once', () => {
    const store = browser();
    const session = new Session(content, makeState(content), 0, new AwardShelf(content, store));
    session.do({ type: 'move', direction: 'down', encounterRate: 0 });
    expect(store.kept).toEqual({});
    session.do({ type: 'move', direction: 'right', encounterRate: 0 });
    expect(session.awards.won).toEqual(['walked']);
    expect(store.kept['awards']).toBe('["walked"]');
    expect(session.toSave(5)).toMatchObject({ savedAt: 5, awards: ['walked'] });
  });

  it('remembers from one order to the next what happens in a battle', () => {
    const shelf = new AwardShelf(content, browser());
    const nobody = { weapon: null, armour: newPiece('vest'), shield: null, charm: null };
    const state = battleWith(content, ['Rat'], { party: [hero(content, 'rowan', 30, { gear: nobody })] });
    const session = new Session(content, state, 0, shelf);
    for (let round = 0; round < 20 && !shelf.has('fists'); round += 1) {
      session.do({ type: 'fight', orders: [{ type: 'skill', skillId: 'attack', target: 0 }], difficulty: 'normal' });
    }
    expect(shelf.won).toEqual(['fists']);
  });

  it('goes on exactly like one without', async () => {
    const ways = fc.constantFrom('up', 'down', 'left', 'right');
    const step = ways.map((direction): Command => ({ type: 'move', direction, encounterRate: 0 }));
    await fc.assert(
      fc.property(fc.array(fc.oneof(step, fc.constant<Command>({ type: 'interact' })), { maxLength: 40 }), (commands) => {
        const start = makeState(content);
        const session = new Session(content, start);
        let state = start;
        for (const command of commands) {
          const result = perform(content, state, command);
          expect(session.do(command)).toEqual(result.events);
          state = result.state;
        }
        expect(session.state).toEqual(state);
      }),
    );
  });
});
