import { describe, expect, it } from 'vitest';

import { newPiece, type GearPiece } from '../../../src/core/party/hero';
import type { GameState } from '../../../src/core/state/state';
import { pieceName, pieceWords } from '../../../src/game/presenters/gear';
import { ForgePage } from '../../../src/game/presenters/pages/forge';
import { PageNarrator } from '../../../src/game/presenters/pages/page';
import { Session } from '../../../src/game/presenters/session';
import { hero } from '../../helpers/battle';
import { facts, press, rows, sounds } from '../../helpers/pages';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const NOTHING_ELSE = { armour: null, shield: null, charm: null };
const piece = (itemId: string, level: number, temper: GearPiece['temper'] = null): GearPiece => ({
  itemId,
  level,
  temper,
});

const open = (weapon: GearPiece, changes: Partial<GameState> = {}, rules = content) => {
  const session = new Session(
    rules,
    makeState(content, {
      party: [hero(content, 'rowan', 1, { gear: { ...NOTHING_ELSE, weapon } })],
      armoury: [newPiece('vest')],
      bag: { scrap: 7, fang: 1 },
      gold: 100,
      script: { scriptId: 'anvil', line: 0 },
      ...changes,
    }),
  );
  return { session, page: new ForgePage(session) };
};

describe('the names of gear', () => {
  it('have the level and the temper in them', () => {
    expect(pieceName(content, newPiece('sword'))).toBe('sword');
    expect(pieceName(content, piece('sword', 2))).toBe('sword +2');
    expect(pieceWords(content, piece('sword', 3, 'keen'))).toBe(' Keen: Sharp.');
    expect(pieceWords(content, piece('vest', 5))).toBe(' Last Breath: Holds once.');
    expect(pieceWords(content, piece('sword', 5, 'keen'))).toBe('Keen: Sharp. First Blow: Begins well.');
  });
});

describe('the forge', () => {
  it('shows all gear, with what comes of an upgrade and what it takes', () => {
    const { page } = open(piece('sword', 1));
    expect(page.view).toMatchObject({ title: 'Forge', corner: '100 gold', tabs: ['Upgrade', 'Temper'] });
    expect(rows(page.view)).toEqual([
      ['sword +1', 'Rowan'],
      ['vest', undefined],
    ]);
    expect(page.view.side).toMatchObject({ title: 'sword +1' });
    expect(facts(page.view)).toEqual(['Attack 12 14 up', 'Gold 20', 'scrap 3 of 3, 4 left']);
    press(page, 'down');
    expect(facts(page.view)).toEqual([
      'Defence 6 8 up',
      'Max HP 10 12 up',
      'Gold 10',
      'scrap 2 of 2, 5 left',
    ]);
  });

  it('asks first, and then makes the piece better', () => {
    const { page, session } = open(piece('sword', 1));
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm']);
    expect(page.view.question?.text).toBe('Forge it? That takes 20 gold and 3 scrap.');
    expect(sounds(press(page, 'confirm'))).toEqual(['cancel']);
    expect(session.state.gold).toBe(100);
    press(page, 'confirm', 'down');
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm', 'hammer']);
    expect(page.view.detail).toBe('Done: sword +2.');
    expect(session.state).toMatchObject({ gold: 80, bag: { scrap: 4, fang: 1 } });
    expect(rows(page.view)[0]).toEqual(['sword +2', 'Rowan']);
    press(page, 'confirm');
    expect(page.view.question?.text).toBe('Forge it? That takes 30 gold, 1 scrap and 1 fang.');
  });

  it('says what is missing', () => {
    const { page } = open(piece('sword', 2), { bag: {}, gold: 10 });
    expect(page.view.list?.selected.reason).toBe(' You still need 20 gold, 1 scrap and 1 fang.');
    expect(facts(page.view)).toEqual(['Attack 14 16 up', 'Gold 30 down', 'scrap 0 of 1 down', 'fang 0 of 1 down']);
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    const { page: poor } = open(piece('sword', 1), { gold: 0 });
    expect(poor.view.detail).toBe(' You still need 20 gold.');
  });

  it('speaks of several things the way people do', () => {
    const fangs = makeContent({
      items: { ...content.items, scrap: { ...content.items['scrap'], plural: 'scraps' } as never },
    });
    const { page } = open(piece('sword', 1), {}, fangs);
    press(page, 'confirm');
    expect(page.view.question?.text).toBe('Forge it? That takes 20 gold and 3 scraps.');
    const { page: single } = open(piece('sword', 2), {}, fangs);
    press(single, 'confirm');
    expect(single.view.question?.text).toBe('Forge it? That takes 30 gold, 1 scrap and 1 fang.');
  });

  it('says where to look for what is found in one place only', () => {
    const rare = makeContent({
      items: {
        ...content.items,
        scrap: { ...content.items['scrap'], foundIn: 'the Woods' } as never,
        fang: { ...content.items['fang'], foundIn: 'the Desert' } as never,
      },
    });
    const { page } = open(piece('sword', 2), { bag: {}, gold: 0 }, rare);
    expect(page.view.detail).toBe(' You still need 30 gold, 1 scrap from the Woods and 1 fang from the Desert.');
    const { page: near } = open(piece('sword', 2), { bag: { fang: 1 } }, rare);
    expect(near.view.detail).toBe(' You still need 1 scrap from the Woods.');
    const { page: ready } = open(piece('sword', 2), {}, rare);
    press(ready, 'confirm');
    expect(ready.view.question?.text).toBe('Forge it? That takes 30 gold, 1 scrap and 1 fang.');
    const { page: poor } = open(piece('sword', 2), { gold: 0 }, rare);
    expect(poor.view.detail).toBe(' You still need 30 gold.');
  });

  it('knows when a piece is as good as it gets', () => {
    const { page } = open(piece('sword', 5));
    expect(page.view.detail).toContain('This is as good as it gets.');
    expect(facts(page.view)).toEqual(['Attack 20', 'Mark First Blow']);
    expect(new PageNarrator().tell(page.view)).toContain('sword +5: Rowan');
  });

  it('names the mark of the smith before it is made, and says that it is there', () => {
    const { page, session } = open(piece('sword', 4, 'ember'));
    expect(facts(page.view)).toEqual(['Attack 18 20 up', 'Mark None First Blow up', 'Gold 50']);
    expect(page.view.detail).toBe('With its next level it bears a mark. First Blow: Begins well.');
    press(page, 'confirm');
    expect(page.view.question?.text).toBe(
      "Forge it? That takes 50 gold. It will bear Rowan's mark. First Blow: Begins well.",
    );
    press(page, 'down', 'confirm');
    expect(page.view.detail).toBe('Done: sword +5. Rowan has put his mark on it.');
    expect(session.state.party[0]?.gear.weapon).toEqual(piece('sword', 5, 'ember'));
    press(page, 'down', 'up');
    expect(facts(page.view)).toEqual(['Attack 20', 'Mark First Blow']);
    expect(page.view.detail).toBe(' First Blow: Begins well. This is as good as it gets.');
    press(page, 'right');
    expect(facts(page.view)).toEqual(['Attack 20', 'Mark First Blow', 'Temper Ember']);
  });

  it('tempers what is good enough', () => {
    const { page, session } = open(piece('sword', 3, 'ember'));
    press(page, 'right');
    expect(facts(page.view)).toEqual(['Attack 16', 'Temper Ember']);
    expect(page.view.list?.items[1]?.reason).toContain('Only gear from +3 on can be tempered.');
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm']);
    expect(page.view.tabs).toEqual(['sword +3']);
    expect(rows(page.view)).toEqual([
      ['Keen', undefined],
      ['Ember', 'Now'],
    ]);
    expect(page.view.side).toMatchObject({ title: 'Keen' });
    expect(facts(page.view)).toEqual(['Gold 5', 'fang 1 of 1']);
    press(page, 'down');
    expect(page.view.detail).toBe('Hot. It is tempered like that already.');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);

    press(page, 'up', 'confirm');
    expect(page.view.question?.text).toBe('Temper it? That takes 5 gold and 1 fang. Ember will be lost.');
    press(page, 'down');
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm', 'hammer']);
    expect(session.state.party[0]?.gear.weapon).toEqual(piece('sword', 3, 'keen'));
    expect(page.view).toMatchObject({ tabs: ['Upgrade', 'Temper'], tab: 1 });
    expect(page.view.detail).toBe('Done: sword +3 is tempered with Keen.');
  });

  it('goes back from the tempers to the piece', () => {
    const { page } = open(piece('sword', 1), { armoury: [piece('vest', 3), piece('sword', 3)] });
    press(page, 'right', 'down');
    expect(page.view.detail).toContain('Nobody knows how to temper this.');
    press(page, 'down', 'confirm', 'down', 'confirm');
    expect(page.view.question?.text).toBe('Temper it? That takes 5 gold.');
    press(page, 'cancel');
    expect(press(page, 'cancel')).toEqual([{ type: 'sound', soundId: 'cancel' }]);
    expect(page.view).toMatchObject({ tab: 1, list: { index: 2 } });
    expect(press(page, 'cancel')).toContainEqual({ type: 'closed' });
  });

  it('says so when there is nothing to work on', () => {
    const { page } = open(newPiece('sword'), { party: [], armoury: [] });
    expect(page.view).toMatchObject({ list: null, side: null, empty: 'You have no gear to work on.' });
  });
});
