import { describe, expect, it } from 'vitest';

import { MAX_LEVEL, newPiece, type Outfit, xpForLevel } from '../../../src/core/party/hero';
import type { Gear } from '../../../src/core/items/bag';
import { SAVE_VERSION, writeSave } from '../../../src/core/save/save';
import type { GameState } from '../../../src/core/state/state';
import { EquipmentPage } from '../../../src/game/presenters/pages/equipment';
import { ItemsPage } from '../../../src/game/presenters/pages/items';
import { MainMenuPage } from '../../../src/game/presenters/pages/mainMenu';
import { Page, PageNarrator } from '../../../src/game/presenters/pages/page';
import { SettingsPage } from '../../../src/game/presenters/pages/settings';
import { ShopPage } from '../../../src/game/presenters/pages/shop';
import { SkillsPage } from '../../../src/game/presenters/pages/skills';
import { clockTime, LoadPage, SavePage } from '../../../src/game/presenters/pages/slots';
import { TravelPage } from '../../../src/game/presenters/pages/travel';
import { SaveSlots, toTransfer } from '../../../src/game/presenters/saves';
import { Session } from '../../../src/game/presenters/session';
import { DEFAULT_SETTINGS, type Settings } from '../../../src/game/presenters/settings';
import { hero } from '../../helpers/battle';
import { facts, press, rows, sounds, table } from '../../helpers/pages';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const sessionWith = (changes: Partial<GameState> = {}): Session =>
  new Session(content, makeState(content, changes));

const wearing = (weapon: string): Outfit => ({
  weapon: newPiece(weapon),
  armour: null,
  shield: null,
  charm: null,
});

const two = (first: Partial<GameState['party'][number]> = {}) => [
  hero(content, 'rowan', 1, first),
  hero(content, 'wren'),
];

describe('the menu', () => {
  it('shows the party, the place and the gold, and opens the other pages', () => {
    const page = new MainMenuPage(sessionWith({ gold: 12 }));
    expect(page.view).toMatchObject({
      title: 'Menu',
      corner: 'Field   12 gold',
      tabs: [],
      side: { kind: 'party', cursor: null, heroes: [{ name: 'Rowan', level: 1, hp: 40 }] },
      detail: 'Use potions, and look at what is in the bag.',
    });
    expect(press(page, 'confirm')).toEqual([
      { type: 'sound', soundId: 'confirm' },
      { type: 'opened', page: 'items' },
    ]);
    expect(press(page, 'cancel')).toEqual([{ type: 'sound', soundId: 'cancel' }, { type: 'closed' }]);
    expect(page.tap('back')).toContainEqual({ type: 'closed' });
    expect(press(page, 'left')).toEqual([]);
  });

  it('asks before it goes back to the title', () => {
    const page = new MainMenuPage(sessionWith());
    press(page, 'up', 'confirm');
    expect(page.view.question?.text).toContain('will be lost');
    expect(page.view.question?.answers.selected.label).toBe('Play on');
    // Nothing behind the question can be used.
    expect(page.tap('row', 0)).toEqual([]);
    expect(sounds(press(page, 'confirm'))).toEqual(['cancel']);
    expect(page.view.question).toBeNull();

    press(page, 'confirm');
    expect(sounds(press(page, 'cancel'))).toEqual(['cancel']);
    press(page, 'confirm');
    expect(sounds(press(page, 'right'))).toEqual(['cursor']);
    expect(sounds(press(page, 'left'))).toEqual(['cursor']);
    expect(page.point('answer', 1)).toBe(true);
    expect(page.tap('answer', 1)).toEqual([{ type: 'sound', soundId: 'confirm' }, { type: 'quit' }]);
  });
});

describe('items', () => {
  const full = (changes: Partial<GameState> = {}) =>
    sessionWith({
      party: two({ hp: 5 }),
      bag: { 'minor-potion': 2, antidote: 1, bitterroot: 1, feast: 1, relic: 1, scrap: 3 },
      armoury: [newPiece('vest'), { itemId: 'sword', level: 3, temper: 'keen' }],
      ...changes,
    });

  it('are sorted into potions, materials, gear and keepsakes', () => {
    const page = new ItemsPage(full());
    expect(page.view.tabs).toEqual(['Potions', 'Materials', 'Gear', 'Keepsakes']);
    expect(rows(page.view)).toEqual([
      ['Minor Potion', '2'],
      ['feast', '1'],
      ['antidote', '1'],
      ['bitterroot', '1'],
    ]);
    expect(sounds(press(page, 'right'))).toEqual(['cursor']);
    expect(rows(page.view)).toEqual([['scrap', '3']]);
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    expect(page.view.detail).toContain('A smith can use it.');
    press(page, 'right');
    expect(rows(page.view)).toEqual([
      ['sword +3', 'Weapon'],
      ['vest', 'Armour'],
    ]);
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    expect(page.view.detail).toContain('Keen: Sharp. Put it on under Equipment.');
    press(page, 'right');
    expect(rows(page.view)).toEqual([['Relic', '1']]);
    expect(page.view.detail).toBe('');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    expect(page.view.detail).toContain('cannot be used from the bag');
    press(page, 'right');
    expect(page.view.tab).toBe(0);
  });

  it('say so when there is nothing', () => {
    const page = new ItemsPage(sessionWith());
    expect(page.view.list).toBeNull();
    expect(page.view.empty).toBe('Nothing here yet.');
    expect(press(page, 'confirm', 'down')).toEqual([]);
    expect(press(page, 'confirm')).toEqual([]);
    expect(page.point('row', 0)).toBe(false);
  });

  it('are used on a hero until none are left', () => {
    const session = full();
    const page = new ItemsPage(session);
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm']);
    expect(page.view.side).toMatchObject({ kind: 'party', cursor: 0 });
    // The list waits meanwhile.
    expect(page.point('row', 1)).toBe(false);
    expect(sounds(press(page, 'confirm'))).toEqual(['heal']);
    expect(page.view.detail).toBe('Rowan recovers 35 HP.');
    expect(session.state.party[0]?.hp).toBe(40);

    expect(sounds(press(page, 'confirm'))).toEqual(['no-effect']);
    expect(page.view.detail).toBe('That would do nothing right now.');
    expect(sounds(press(page, 'down'))).toEqual(['cursor']);
    // What happened to one hero is not said of the next.
    expect(page.view.detail).toBe('Red.');
    press(page, 'up', 'confirm');
    expect(page.view.detail).toBe('That would do nothing right now.');
    page.point('hero', 1);
    expect(page.view.detail).toBe('Red.');
    expect(page.view.side).toMatchObject({ cursor: 1 });
    expect(page.point('hero', 0)).toBe(true);
    expect(page.point('hero', 0)).toBe(false);
    expect(sounds(press(page, 'up', 'cancel'))).toEqual(['cancel']);
    expect(page.view.side).toMatchObject({ cursor: null });
  });

  it('close the picker with the last one', () => {
    const page = new ItemsPage(full({ bag: { 'minor-potion': 1 } }));
    press(page, 'confirm');
    expect(sounds(page.tap('hero', 0))).toEqual(['heal']);
    expect(page.view.side).toMatchObject({ cursor: null });
    expect(page.view.list).toBeNull();
    expect(page.view.detail).toBe('Rowan recovers 35 HP.');
  });

  it('have nobody else to pick when the hero is alone', () => {
    const page = new ItemsPage(full({ party: [hero(content, 'rowan', 1, { hp: 5 })] }));
    press(page, 'confirm');
    expect(press(page, 'down')).toEqual([]);
  });

  it('for everyone need no picking, and some only help in battle', () => {
    const page = new ItemsPage(full());
    press(page, 'down');
    expect(sounds(press(page, 'confirm'))).toEqual(['heal']);
    press(page, 'up');
    expect(page.view.list?.selected.label).toBe('Minor Potion');
    page.point('row', 1);
    expect(page.view.detail).toBe(' It only helps in battle.');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
  });

  it('that keep creatures away say so', () => {
    const session = full({ bag: { bitterroot: 1 } });
    const page = new ItemsPage(session);
    press(page, 'confirm', 'confirm');
    expect(page.view.detail).toContain('The smell is terrible');
    expect(session.state.repellent).toBe(3);
  });
});

describe('skills', () => {
  it('are listed for each hero, with why they cannot be used', () => {
    const party = [hero(content, 'rowan', 3, { hp: 9, mp: 2 }), hero(content, 'wren', 1, { hp: 1 })];
    const session = sessionWith({ party });
    const page = new SkillsPage(session);
    expect(page.view.tabs).toEqual(['Rowan', 'Wren']);
    expect(rows(page.view).slice(0, 2)).toEqual([
      ['smash', '3 MP'],
      ['mend', '2 MP'],
    ]);
    expect(page.view.detail).toContain('only helps in battle');
    press(page, 'down');
    press(page, 'confirm');
    expect(sounds(press(page, 'down', 'confirm'))).toEqual(['heal']);
    expect(session.state.party[1]?.hp).toBeGreaterThan(1);
    // The magic is gone, so nobody can be picked any more.
    expect(page.view.side).toMatchObject({ cursor: null });
    press(page, 'up', 'down');
    expect(page.view.detail).toContain('Not enough MP.');
    press(page, 'right');
    expect(page.view.empty).toBe('No skills yet. They come with experience.');
    expect(sounds(page.tap('tab', 0))).toEqual(['cursor']);
    expect(page.tap('tab', 0)).toEqual([]);
  });

  it('cannot be used by the fallen, and may be for oneself', () => {
    const fallen = new SkillsPage(sessionWith({ party: two({ hp: 0 }) }));
    press(fallen, 'down');
    expect(fallen.view.detail).toContain('Not while fallen.');

    const session = sessionWith({ party: [hero(content, 'rowan', 3, { hp: 9 })] });
    const page = new SkillsPage(session);
    page.point('row', rows(page.view).findIndex(([label]) => label === 'breather'));
    expect(sounds(press(page, 'confirm'))).toEqual(['heal']);
    expect(session.state.party[0]?.hp).toBe(14);
  });
});

describe('equipment', () => {
  const armoury = [newPiece('sword'), newPiece('bow'), newPiece('vest')];

  it('shows what is worn, and what a change would do', () => {
    const session = sessionWith({ party: two(), armoury });
    const page = new EquipmentPage(session);
    expect(page.view.tabs).toEqual(['Rowan', 'Wren']);
    expect(rows(page.view)).toEqual([
      ['Weapon', 'hammer'],
      ['Armour', 'Empty'],
      ['Shield', 'Empty'],
      ['Charm', 'Empty'],
    ]);
    expect(facts(page.view).slice(0, 2)).toEqual([`XP to next level ${xpForLevel(2)}`, 'Attack 20']);

    expect(sounds(press(page, 'confirm'))).toEqual(['confirm']);
    expect(page.view.tabs).toEqual(['Weapon']);
    // Rowan cannot use the bow.
    expect(rows(page.view)).toEqual([
      ['sword', undefined],
      ['Take it off', undefined],
    ]);
    expect(facts(page.view)[1]).toBe('Attack 20 26 up');
    expect(press(page, 'right')).toEqual([]);
    press(page, 'down');
    expect(page.view.detail).toBe('Go without.');
    expect(facts(page.view)[1]).toBe('Attack 20 16 down');
    expect(sounds(press(page, 'up', 'confirm'))).toEqual(['equip']);
    expect(session.state.party[0]?.gear.weapon).toEqual(newPiece('sword'));
    expect(rows(page.view)[0]).toEqual(['Weapon', 'sword']);
    press(page, 'confirm', 'up', 'confirm');
    expect(session.state.party[0]?.gear.weapon).toBeNull();
  });

  it('goes back one step at a time, to the line it came from', () => {
    const page = new EquipmentPage(sessionWith({ party: two(), armoury: [] }));
    press(page, 'right', 'down', 'down', 'confirm');
    expect(page.view.empty).toBe('There is no shield to put on.');
    expect(facts(page.view)[1]).toBe('Attack 12');
    expect(press(page, 'cancel')).toEqual([{ type: 'sound', soundId: 'cancel' }]);
    expect(page.view.tab).toBe(1);
    expect(page.view.list?.selected.label).toBe('Shield');
    expect(press(page, 'cancel')).toContainEqual({ type: 'closed' });
  });

  it('says when there is nothing to change to', () => {
    const page = new EquipmentPage(sessionWith({ armoury: [] }));
    press(page, 'confirm');
    expect(rows(page.view)).toEqual([['Take it off', undefined]]);
    expect(page.view.detail).toBe('There is no other weapon. Go without?');
  });

  it('knows that nobody grows for ever', () => {
    const page = new EquipmentPage(sessionWith({ party: [hero(content, 'rowan', MAX_LEVEL)] }));
    expect(facts(page.view)[0]).toBe('XP to next level -');
  });
});

describe('the shop', () => {
  const open = (changes: Partial<GameState> = {}) => {
    const session = sessionWith({
      gold: 100,
      party: two(),
      script: { scriptId: 'trade', line: 0 },
      ...changes,
    });
    return { session, page: new ShopPage(session) };
  };

  it('has to be open', () => {
    expect(() => new ShopPage(sessionWith())).toThrow('No shop is open');
  });

  it('sells as many as the player can pay for and carry', () => {
    const { session, page } = open();
    expect(page.view).toMatchObject({ title: 'Stall', corner: '100 gold', tabs: ['Buy', 'Sell'] });
    expect(facts(page.view)).toEqual(['In the bag 0 of 2']);
    press(page, 'confirm');
    expect(page.view.stepper).toMatchObject({ count: 1, most: 2, total: '10 gold' });
    expect(page.point('row', 1)).toBe(false);
    expect(sounds(press(page, 'up'))).toEqual(['cursor']);
    expect(page.view.stepper?.total).toBe('20 gold');
    press(page, 'up');
    expect(page.view.stepper?.count).toBe(1);
    expect(sounds(page.tap('more'))).toEqual(['cursor']);
    expect(sounds(page.tap('accept'))).toEqual(['coin']);
    expect(session.state).toMatchObject({ gold: 80, bag: { 'minor-potion': 2 } });
    expect(page.view.detail).toBe('Bought!');
    // A dull sound is never left without a reason.
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    expect(page.view.detail).toBe('Red. You cannot carry any more.');
    expect(page.tap('less')).toEqual([]);
  });

  it('shows who can wear a piece, and changes the mind', () => {
    const { page, session } = open();
    press(page, 'down');
    expect(facts(page.view)).toEqual([
      'In the bag 0',
      'Rowan: Attack 20 26 up',
      'Wren: Attack 12 22 up',
    ]);
    press(page, 'confirm');
    expect(sounds(press(page, 'cancel'))).toEqual(['cancel']);
    expect(session.state.gold).toBe(100);
    press(page, 'confirm', 'left', 'confirm');
    expect(page.view.detail).toContain('Equipment');
    expect(session.state).toMatchObject({ gold: 0, armoury: [newPiece('sword'), newPiece('sword')] });
    expect(press(page, 'up', 'down')).not.toEqual([]);
    expect(page.view.detail).toContain('You cannot afford that.');
  });

  it('says when a piece is no better, or worse, or for somebody else', () => {
    const stall = (stock: string[]) =>
      makeContent({
        shops: { stall: { id: 'stall', name: 'Stall', stock } },
      });
    const session = new Session(
      stall(['bow', 'sword', 'vest']),
      makeState(content, {
        party: [
          hero(content, 'rowan', 1, { gear: wearing('sword') }),
          hero(content, 'wren', 1, { gear: wearing('bow') }),
        ],
        script: { scriptId: 'trade', line: 0 },
      }),
    );
    const page = new ShopPage(session);
    expect(facts(page.view)).toEqual(['In the bag 0', 'Rowan cannot use it', 'Wren: Attack 24']);
    press(page, 'down');
    expect(facts(page.view).slice(1)).toEqual(['Rowan: Attack 26', 'Wren: Attack 24 22 down']);
    press(page, 'down');
    expect(facts(page.view).slice(1, 3)).toEqual(['Rowan: Defence 8 14 up', 'Rowan: Max HP 40 50 up']);
  });

  it('names every stat that a piece is there for', () => {
    // That it makes slower wits is told on the page for equipment.
    const cloak = { ...content.items['vest'], bonus: { defence: 6, agility: 1, wisdom: -1 } } as Gear;
    const session = new Session(
      makeContent({
        items: { ...content.items, vest: cloak },
        shops: { stall: { id: 'stall', name: 'Stall', stock: ['vest'] } },
      }),
      makeState(content, { script: { scriptId: 'trade', line: 0 } }),
    );
    expect(facts(new ShopPage(session).view).slice(1)).toEqual([
      expect.stringMatching(/^Rowan: Defence \d+ \d+ up$/),
      expect.stringMatching(/^Rowan: Agility \d+ \d+ up$/),
    ]);
  });

  it('puts four heroes into a table, and says the same as in a list', () => {
    const wares = makeContent({
      shops: { stall: { id: 'stall', name: 'Stall', stock: ['bow', 'vest'] } },
    });
    const three = [
      hero(wares, 'rowan', 1, { gear: wearing('sword') }),
      hero(wares, 'wren', 1, { gear: wearing('bow') }),
      hero(wares, 'wren', 1, { gear: wearing('sword') }),
    ];
    const shopFor = (party: GameState['party']): ShopPage =>
      new ShopPage(new Session(wares, makeState(wares, { party, gold: 60, script: { scriptId: 'trade', line: 0 } })));
    const list = shopFor(three);
    expect(table(list.view)).toEqual([]);

    const page = shopFor([...three, hero(wares, 'wren')]);
    expect(facts(page.view)).toEqual(['In the bag 0']);
    expect(table(page.view)).toEqual([
      'Attack',
      'Rowan | cannot use it',
      'Wren | 24',
      'Wren | 22 24 up',
      'Wren | 12 24 up',
    ]);
    expect(new PageNarrator().tell(page.view)).toBe(
      'Stall. 60 gold. Buy. bow: 50. In the bag 0, Rowan cannot use it, ' +
        'Wren: Attack 24, Wren: Attack 22 to 24, Wren: Attack 12 to 24',
    );
    press(page, 'down');
    expect(table(page.view).slice(0, 2)).toEqual(['Defence | Max HP', 'Rowan | 8 14 up | 40 50 up']);
    press(list, 'down');
    expect(facts(list.view)).toHaveLength(7);
  });

  it('buys what the party does not need', () => {
    const { session, page } = open({
      gold: 0,
      bag: { 'minor-potion': 2, relic: 1 },
      armoury: [newPiece('hammer'), newPiece('vest')],
    });
    press(page, 'right');
    // Nobody would take the relic or the hammer.
    expect(rows(page.view)).toEqual([
      ['Minor Potion', '5'],
      ['vest', '25'],
    ]);
    press(page, 'confirm', 'up', 'confirm');
    expect(page.view.detail).toBe('Sold!');
    expect(session.state.gold).toBe(10);
    press(page, 'confirm');
    expect(page.view.stepper).toMatchObject({ most: 1 });
    expect(press(page, 'up')).toEqual([]);
    press(page, 'confirm');
    expect(session.state).toMatchObject({ gold: 35, armoury: [newPiece('hammer')] });
    expect(page.view.empty).toBe('Nothing to sell.');
    expect(page.view.side).toBeNull();
  });
});

describe('travel', () => {
  const open = (flags: GameState['flags'] = {}) => {
    const session = sessionWith({ flags, script: { scriptId: 'journey', line: 0 } });
    return { session, page: new TravelPage(session) };
  };

  it('lists where the party has been, in the order of the story', () => {
    expect(rows(open().page.view)).toEqual([['Field', 'Here']]);
    const { page } = open({ found: true });
    expect(page.view).toMatchObject({ title: 'Travel', tabs: [], corner: '' });
    expect(rows(page.view)).toEqual([
      ['Field', 'Here'],
      ['Shed', undefined],
    ]);
    press(page, 'down');
    expect(page.view.side).toMatchObject({ title: 'Shed' });
    expect(facts(page.view)).toEqual(['Region There']);
    expect(page.view.detail).toBe('Boards.');
  });

  it('begins where the party is, and does not go there again', () => {
    const flags = { found: true } as const;
    const session = sessionWith({
      flags,
      position: { mapId: 'shed', x: 1, y: 1, facing: 'up' },
      script: { scriptId: 'journey', line: 0 },
    });
    const page = new TravelPage(session);
    expect(new PageNarrator().tell(page.view)).toBe('Travel. Shed: Here. Boards. You are here. Region There');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    expect(session.state.position.mapId).toBe('shed');
  });

  it('is empty in a world without shrines', () => {
    const world = makeContent({ travel: [] });
    const page = new TravelPage(new Session(world, makeState(world)));
    expect(page.view).toMatchObject({ list: null, side: null, empty: 'Nothing here yet.' });
  });

  it('goes there without asking, and closes', () => {
    const { page, session } = open({ found: true });
    expect(press(page, 'down', 'confirm')).toEqual([{ type: 'sound', soundId: 'shrine' }, { type: 'closed' }]);
    expect(session.state).toMatchObject({ position: { mapId: 'shed', x: 1, y: 1 }, script: null });
  });

  it('can be left', () => {
    const { page, session } = open({ found: true });
    expect(press(page, 'cancel')).toEqual([{ type: 'sound', soundId: 'cancel' }, { type: 'closed' }]);
    expect(session.state.position.mapId).toBe('field');
  });
});

describe('saves', () => {
  const formatDate = (time: number): string => `day ${time}`;
  const setUp = (isKeeping = true) => {
    const kept = new Map<string, string>();
    const slots = new SaveSlots(content, {
      read: (name) => kept.get(name) ?? null,
      write: (name, text) => {
        if (isKeeping) {
          kept.set(name, text);
        }
        return isKeeping;
      },
    });
    const session = new Session(content, makeState(content, { party: two() }), 3720);
    return {
      kept,
      slots,
      session,
      saving: new SavePage(session, slots, formatDate, () => 5),
      loading: new LoadPage(content, slots, formatDate),
    };
  };

  it('go into an empty slot at once, and into a full one after a question', () => {
    const { saving, slots, session } = setUp();
    expect(rows(saving.view)).toEqual([
      ['Slot 1', 'Empty'],
      ['Slot 2', 'Empty'],
      ['Slot 3', 'Empty'],
      ['Export', undefined],
    ]);
    expect(facts(saving.view)).toEqual(['Empty ']);
    expect(sounds(press(saving, 'confirm'))).toEqual(['save']);
    expect(saving.view.detail).toBe('Saved.');
    expect(facts(saving.view)).toEqual([
      'Chapter 1',
      'Level 1',
      'Place Field',
      'Time played 1:02',
      'Saved day 5',
    ]);
    session.pass(60_000);
    press(saving, 'confirm');
    expect(saving.view.question?.text).toBe('Replace what is in Slot 1?');
    press(saving, 'down', 'confirm');
    const reading = slots.read('save-1');
    expect(reading?.isOk === true ? reading.save.seconds : 0).toBe(3780);
  });

  it('are read out without saying anything twice', () => {
    const { saving } = setUp();
    const narrator = new PageNarrator();
    expect(narrator.tell(saving.view)).toBe('Save. Slot 1: Empty. Save the game here.');
    press(saving, 'confirm');
    expect(narrator.tell(saving.view)).toBe(
      'Slot 1: Level 1. Saved. Chapter 1, Level 1, Place Field, Time played 1:02, Saved day 5',
    );
  });

  it('warn when the browser keeps nothing', () => {
    const { saving, slots } = setUp(false);
    press(saving, 'confirm');
    expect(saving.view.detail).toContain('Export the game to keep it');
    // It is still there until the page is closed.
    expect(slots.read('save-1')?.isOk).toBe(true);
  });

  it('can leave as text and come back', () => {
    const { saving, loading, session } = setUp();
    const signals = press(saving, 'up', 'confirm');
    expect(facts(saving.view)).toHaveLength(4);
    const text = signals.flatMap((signal) => (signal.type === 'exported' ? [signal.text] : []))[0] ?? '';
    expect(Math.max(...text.split('\n').map((line) => line.length))).toBe(64);

    press(loading, 'up');
    expect(facts(loading.view)).toEqual(['From a text you have copied ']);
    expect(press(loading, 'confirm')).toContainEqual({ type: 'importing' });
    expect(loading.receive(`  ${text}\n`)).toEqual([
      { type: 'sound', soundId: 'confirm' },
      { type: 'loaded', save: { state: session.state, seconds: 3720, savedAt: 5, awards: [] } },
    ]);
    expect(sounds(loading.receive('Hello?'))).toEqual(['bump']);
    expect(sounds(loading.receive(text.slice(9)))).toEqual(['bump']);
    expect(loading.view.detail).toContain('is not a saved game');
    const newer = writeSave(session.toSave(5)).replace(`"version":${SAVE_VERSION}`, '"version":99');
    expect(sounds(loading.receive(btoa(newer)))).toEqual(['bump']);
    expect(loading.view.detail).toContain('newer version');
    // Other pages have no use for a text.
    expect(saving.receive(text)).toEqual([]);
  });

  it('are loaded from a slot, unless something is wrong with it', () => {
    const { kept, loading, saving, slots, session } = setUp();
    slots.write('autosave', session.toSave(9));
    const good = kept.get('autosave') as string;
    kept.set('save-2', good.replace('Field', 'x').slice(3));
    kept.set('save-3', good.replace(`"version":${SAVE_VERSION}`, '"version":99'));
    expect(rows(loading.view)).toEqual([
      ['Slot 1', 'Empty'],
      ['Slot 2', 'Damaged'],
      ['Slot 3', 'Too new'],
      ['Autosave', 'Level 1'],
      ['Import', undefined],
    ]);
    // Someone about to save over it should know why.
    press(saving, 'down');
    expect(saving.view.detail).toMatch(/damaged .*Save the game here\.$/);
    press(saving, 'down');
    expect(saving.view.detail).toContain('newer version');
    expect(loading.view.detail).toBe('There is nothing in this slot.');
    press(loading, 'down');
    expect(loading.view.detail).toContain('damaged');
    expect(facts(loading.view)).toEqual(['Damaged ']);
    press(loading, 'down');
    expect(loading.view.detail).toContain('newer version');
    expect(sounds(press(loading, 'confirm'))).toEqual(['bump']);
    expect(press(loading, 'down', 'confirm')).toContainEqual({
      type: 'loaded',
      save: session.toSave(9),
    });
  });

  it('know which one is the newest', () => {
    const { slots, session, kept } = setUp();
    expect(slots.isEmpty).toBe(true);
    expect(slots.newest).toBeNull();
    kept.set('save-3', 'rubbish');
    expect(slots.isEmpty).toBe(false);
    expect(slots.newest).toBeNull();
    slots.write('save-1', session.toSave(4));
    slots.write('save-2', session.toSave(9));
    slots.write('autosave', session.toSave(7));
    expect(slots.newest?.savedAt).toBe(9);
    expect(slots.isKeeping).toBe(true);
  });

  it('survive names with unusual letters', () => {
    const { session } = setUp();
    const save = session.toSave(1);
    expect(toTransfer({ ...save, state: { ...save.state, flags: { 'zoë-is-here': true } } })).toMatch(
      /^[\w+/=\n]+$/,
    );
  });

  it('write times like a clock', () => {
    expect([0, 59, 60, 3600, 36_061].map(clockTime)).toEqual(['0:00', '0:00', '0:01', '1:00', '10:01']);
  });
});

describe('settings', () => {
  const make = (settings: Settings = DEFAULT_SETTINGS, hasTouch = false) => {
    const holder = {
      settings,
      changeSettings: (next: Settings): void => {
        holder.settings = next;
      },
    };
    return { holder, page: new SettingsPage(holder, hasTouch) };
  };

  it('are changed with left and right, as far as they go', () => {
    const { holder, page } = make({ ...DEFAULT_SETTINGS, textSpeed: 'fast', sound: 0 });
    expect(rows(page.view)).toEqual([
      ['Text speed', 'Fast'],
      ['Battle speed', 'Normal'],
      ['Large text', 'Off'],
      ['Battles', 'Normal'],
      ['Difficulty', 'Normal'],
      ['Effects', 'Full'],
      ['Music', '6'],
      ['Sounds', 'Off'],
      ['Keys', undefined],
      ['Report a problem', undefined],
      ['Back', undefined],
    ]);
    expect(sounds(press(page, 'right'))).toEqual(['cursor']);
    expect(holder.settings.textSpeed).toBe('instant');
    expect(press(page, 'right')).toEqual([]);
    expect(sounds(press(page, 'confirm'))).toEqual(['cursor']);
    expect(holder.settings.textSpeed).toBe('slow');
    // The cursor stays where it was, although the list has changed.
    expect(page.view.list?.index).toBe(0);
    expect(page.view.side).toBeNull();
    press(page, 'up');
    expect(press(page, 'left')).toEqual([]);
    expect(press(page, 'confirm')).toContainEqual({ type: 'closed' });
  });

  it('lead to the keys, which are not changed with left and right', () => {
    const { page } = make();
    press(page, 'up', 'up', 'up');
    expect(page.view.detail).toBe('Choose which keys and buttons do what.');
    expect(press(page, 'left')).toEqual([]);
    expect(press(page, 'confirm')).toEqual([
      { type: 'sound', soundId: 'confirm' },
      { type: 'opened', page: 'keys' },
    ]);
  });

  it('lead to the buttons on the screen, where there are any', () => {
    const { page } = make(DEFAULT_SETTINGS, true);
    press(page, 'up', 'up', 'up');
    expect(page.view.detail).toBe('Choose how large the buttons on the screen are, and where.');
    expect(press(page, 'right')).toEqual([]);
    expect(press(page, 'confirm')).toEqual([
      { type: 'sound', soundId: 'confirm' },
      { type: 'opened', page: 'touch' },
    ]);
    press(page, 'up');
    expect(page.view.detail).toBe('Choose which keys and buttons do what.');
  });

  it('lead to the box for reports', () => {
    const { page } = make();
    press(page, 'up', 'up');
    expect(page.view.detail).toBe('Is something wrong with the game? Say so here.');
    expect(press(page, 'right')).toEqual([]);
    expect(press(page, 'confirm')).toEqual([{ type: 'sound', soundId: 'confirm' }, { type: 'reporting' }]);
  });
});

describe('a page with nothing on it', () => {
  class BarePage extends Page {
    protected readonly title = 'Bare';
    protected rows(): [] {
      return [];
    }
    protected side(): null {
      return null;
    }
    protected pick(): [] {
      return [];
    }
  }

  it('does nothing', () => {
    const page = new BarePage();
    expect(press(page, 'right')).toEqual([]);
    expect(page.view).toMatchObject({ list: null, corner: '', detail: '' });
    expect(new PageNarrator().tell(page.view)).toBe('Bare. Nothing here yet.');
  });
});

describe('PageNarrator', () => {
  it('counts lines that say the same', () => {
    const narrator = new PageNarrator();
    const twins = [newPiece('vest'), newPiece('vest'), newPiece('vest')];
    const page = new ItemsPage(sessionWith({ armoury: twins }));
    press(page, 'right', 'right');
    expect(narrator.tell(page.view)).toContain('vest');
    press(page, 'down');
    expect(narrator.tell(page.view)).toMatch(/^vest.* 2 of 3$/);
    press(page, 'down');
    expect(narrator.tell(page.view)).toMatch(/^vest.* 3 of 3$/);
    expect(narrator.tell(page.view)).toBeNull();
  });

  it('says only what is new', () => {
    const narrator = new PageNarrator();
    const session = sessionWith({ party: two({ hp: 5 }), bag: { 'minor-potion': 2 } });
    const page = new ItemsPage(session);
    expect(narrator.tell(page.view)).toBe(
      'Items. Potions. Minor Potion: 2. Red. Rowan, level 1, 5 of 40 HP, 10 of 10 MP. Wren, level 1, 30 of 30 HP, 0 of 0 MP',
    );
    expect(narrator.tell(page.view)).toBeNull();
    press(page, 'confirm');
    expect(narrator.tell(page.view)).toBe('Rowan, 5 of 40 HP, 10 of 10 MP. Red.');
    press(page, 'cancel', 'right');
    expect(narrator.tell(page.view)).toBe('Materials. Nothing here yet.');
  });

  it('reads out questions, numbers and facts', () => {
    const narrator = new PageNarrator();
    const menu = new MainMenuPage(sessionWith());
    expect(narrator.tell(menu.view)).toBe(
      'Menu. Field. 0 gold. Items. Use potions, and look at what is in the bag. Rowan, level 1, 40 of 40 HP, 10 of 10 MP',
    );
    press(menu, 'down');
    expect(narrator.tell(menu.view)).toBe('Equipment. Change weapons, armour, shields and charms.');
    press(menu, 'up', 'up', 'confirm');
    expect(narrator.tell(menu.view)).toContain('Stop playing? Play on');
    expect(narrator.about).toBe('');
    press(menu, 'down');
    expect(narrator.tell(menu.view)).toBe('Stop');
    expect(narrator.about).toBe('Anything since your last save will be lost. Stop playing?');
    press(menu, 'cancel');
    narrator.tell(menu.view);
    expect(narrator.about).toBe('');

    const session = sessionWith({ gold: 60, script: { scriptId: 'trade', line: 0 } });
    const shop = new ShopPage(session);
    press(shop, 'down');
    expect(narrator.tell(shop.view)).toBe(
      'Stall. 60 gold. Buy. sword: 50. In the bag 0, Rowan: Attack 20 to 26',
    );
    press(shop, 'confirm');
    expect(narrator.tell(shop.view)).toBe('Buy sword: 1. 50 gold');
  });

  it('reads out what a hero can do once, and what each change would do', () => {
    const narrator = new PageNarrator();
    const page = new EquipmentPage(sessionWith({ armoury: [newPiece('sword'), newPiece('sword')] }));
    expect(narrator.tell(page.view)).toMatch(
      /^Equipment\. Rowan\. Weapon: hammer\. .*Level 1, XP to next level \d+, Attack 20, /,
    );
    press(page, 'down');
    expect(narrator.tell(page.view)).toBe('Armour: Empty. Nothing here.');
    press(page, 'up', 'confirm');
    // The other stats stay as they are, and were read out already.
    expect(narrator.tell(page.view)).toBe('Weapon. sword. Attack 20 to 26');
    press(page, 'down', 'down');
    expect(narrator.tell(page.view)).toBe('Take it off. Go without. Attack 20 to 16');
    press(page, 'cancel');
    expect(narrator.tell(page.view)).toBe('Rowan. Weapon: hammer');
  });
});
