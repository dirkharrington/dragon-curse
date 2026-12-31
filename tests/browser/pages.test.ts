import Phaser from 'phaser';
import { afterEach, describe, expect, it } from 'vitest';

import { newPiece } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { SAVE_LABELS, type Reporter } from '../../src/game/presenters/report';
import { fromTransfer } from '../../src/game/presenters/saves';
import { SCENES } from '../../src/game/scenes/keys';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

const STATE: Partial<GameState> = {
  position: { mapId: 'smithy', x: 4, y: 5, facing: 'up' },
  flags: { 'has-blade': true },
  gold: 230,
  bag: { 'minor-potion': 4, potion: 1, antidote: 2, 'kings-blade': 1 },
  armoury: [newPiece('pot-lid'), newPiece('boar-spear')],
  party: [
    {
      id: 'rowan',
      xp: 600,
      hp: 9,
      mp: 14,
      gear: { weapon: newPiece('smiths-hammer'), armour: null, shield: null, charm: null },
    },
  ],
};

const openMenu = async (state: Partial<GameState> = {}): Promise<GameState> => {
  play = await Play.open({ state: { ...STATE, ...state } });
  await play.press('cancel');
  await play.hears('Menu');
  return play.game.session.state;
};

const now = (): GameState => play.game.session.state;

/** Everything on the page, however deep it lies in something else. */
const parts = (): ReadonlySet<Phaser.GameObjects.GameObject> => {
  const inside = (things: readonly Phaser.GameObjects.GameObject[]): readonly Phaser.GameObjects.GameObject[] =>
    things.flatMap((thing) => [thing, ...inside(thing instanceof Phaser.GameObjects.Container ? thing.list : [])]);
  return new Set(inside(play.phaser.scene.getScene(SCENES.page).children.list));
};

describe('the parts of a page', () => {
  it('stay when the cursor moves, except for what is said about the line', async () => {
    await openMenu();
    await play.press('confirm');
    await play.hears('Minor Potion');
    const before = parts();
    await play.press('down');
    await play.hears('Potion: 1');
    const after = parts();
    const isNew = [...after].filter((part) => !before.has(part));
    expect(after.size).toBeGreaterThan(40);
    expect(isNew.length).toBeGreaterThan(0);
    expect(isNew.length).toBeLessThan(6);
    // Whatever is no longer needed is gone.
    expect([...before].filter((part) => !after.has(part)).some(({ active }) => active)).toBe(false);
  });

  it('stay when somebody is picked, and show what has changed about them', async () => {
    await openMenu();
    await play.press('confirm');
    await play.hears('Minor Potion');
    const { size } = parts();
    await play.press('confirm');
    await play.hears('Rowan, 9 of');
    const before = parts();
    expect(before.size).toBe(size);
    await play.press('confirm');
    await play.hears('recovers 40 HP');
    const texts = [...parts()].map((part) => (part instanceof Phaser.GameObjects.BitmapText ? part.text : ''));
    expect(texts.some((text) => text.startsWith('HP 49/'))).toBe(true);
  });

  it('follow a mouse that moves on the line it has been on all along', async () => {
    await openMenu();
    const { canvas } = play.phaser;
    const box = canvas.getBoundingClientRect();
    const move = async (x: number): Promise<void> => {
      const at = { clientX: box.left + (x * box.width) / 384, clientY: box.top + (45 * box.height) / 216, bubbles: true };
      canvas.dispatchEvent(new MouseEvent('mousemove', at));
      await play.frames(3);
    };
    await move(60);
    await play.press('down');
    expect(play.spoken.at(-1)).not.toContain('Use potions');
    await move(62);
    expect(play.spoken.at(-1)).toContain('Use potions');
  });
});

describe('the menu', () => {
  it('uses a potion on a hero', async () => {
    const before = await openMenu();
    await play.press('confirm');
    await play.hears('Items. Potions. Minor Potion: 4');
    await play.press('confirm');
    await play.hears('Rowan, 9 of');
    // Tapping a hero uses it as well.
    await play.click(260, 50);
    await play.hears('recovers 40 HP');
    expect(now().party[0]?.hp).toBe((before.party[0]?.hp ?? 0) + 40);
    await play.press('cancel', 'right', 'right');
    await play.hears('Gear.');
    // The tabs can be clicked too.
    await play.click(245, 20);
    await play.hears('Keepsakes');
    await play.press('cancel');
    await play.hears('Menu');
  });

  it('goes back when the arrow is tapped, wherever a long list has scrolled to', async () => {
    const pieces = ['pot-lid', 'boar-spear', 'iron-sword', 'padded-coat', 'oak-shield'];
    await openMenu({ armoury: [...pieces, ...pieces].map(newPiece) });
    await play.press('confirm', 'right', 'right', 'up');
    await play.hears('Oak Shield');
    // The lines that have scrolled away must not lie in front of the title.
    await play.click(42, 20);
    await play.hears('Menu');
    await play.press('confirm');
    await play.hears('Items');
    await play.click(20, 20);
    await play.hears('Menu');
  });

  it('shows the rest of a long list with a mouse', async () => {
    const pieces = ['pot-lid', 'boar-spear', 'iron-sword', 'padded-coat', 'oak-shield'];
    await openMenu({ armoury: [...pieces, ...pieces].map(newPiece) });
    await play.press('confirm', 'right', 'right');
    await play.hears('Boar Spear');
    // A click on what is in sight never moves the list away.
    await play.click(80, 132);
    await play.hears('Pot Lid');
    await play.click(80, 118);
    await play.hears('Padded Coat');
    // The arrows at its ends do.
    await play.click(100, 146);
    await play.hears('Oak Shield');
    await play.click(80, 48);
    await play.hears('Iron Sword');
    await play.click(100, 38);
    await play.hears('Boar Spear');
  });

  it('changes the gear', async () => {
    await openMenu();
    await play.press('down', 'confirm');
    await play.hears('Weapon');
    await play.press('confirm');
    await play.hears('Boar Spear');
    await play.press('confirm');
    expect(now().party[0]?.gear.weapon).toEqual(newPiece('boar-spear'));
    await play.click(60, 75);
    await play.hears('Pot Lid');
  });

  it('uses a skill', async () => {
    await openMenu();
    await play.press('down', 'down', 'confirm');
    await play.hears('Hammer Blow');
    await play.press('down', 'confirm', 'confirm');
    await play.hears('recovers');
  });

  it('saves into a slot and hands over a text', async () => {
    await openMenu();
    await play.press('down', 'down', 'down', 'down', 'down', 'confirm');
    await play.hears('Slot 1: Empty');
    await play.press('confirm');
    await play.hears('Saved.');
    expect(play.kept.has('save-1')).toBe(true);
    await play.press('confirm');
    await play.hears('Replace what is in Slot 1?');
    await play.click(200, 118);
    expect(play.isActive(SCENES.page)).toBe(true);

    // While the box is open, the page waits.
    let close = (): void => undefined;
    play.transfer.show.mockReturnValue(
      new Promise((resolve) => {
        close = resolve;
      }),
    );
    await play.press('cancel', 'confirm', 'up', 'confirm');
    await play.hears('Export');
    await play.press('cancel');
    await play.hears('Export');
    close();
    await play.frames(2);
    await play.press('cancel');
    await play.hears('Menu');
  });

  it('takes a report from the middle of a game, and waits until the box is closed', async () => {
    await openMenu();
    let close = (): void => undefined;
    play.report.mockReturnValue(
      new Promise((resolve) => {
        close = resolve;
      }),
    );
    await play.press('up', 'up', 'confirm', 'up', 'up', 'confirm');
    const { name } = play.game.field.map;
    const { mapId, x, y } = play.game.session.state.position;
    const [facts, save] = play.report.mock.lastCall as Parameters<Reporter['open']>;
    expect(facts[1]).toBe(`Place: ${name} (${mapId}, ${x}, ${y})`);
    expect(save?.label).toBe(SAVE_LABELS.now);
    expect(fromTransfer(play.services.content, save?.text ?? '')).toMatchObject({
      isOk: true,
      save: { state: play.game.session.state },
    });
    // Neither a key nor a click does anything behind the box.
    await play.press('cancel');
    await play.click(60, 131);
    await play.frames(2);
    expect(play.spoken.at(-1)).toContain('Report a problem');
    close();
    await play.frames(2);
    await play.press('cancel');
    await play.hears('Settings');
  });

  it('goes back to the title after asking', async () => {
    await openMenu();
    await play.press('up', 'confirm');
    await play.hears('Stop playing?');
    await play.press('confirm');
    await play.press('confirm', 'down', 'confirm');
    await play.hears('Continue');
    expect(play.services.game).toBeNull();
    expect(play.isActive(SCENES.field)).toBe(false);
    // A second game starts from the beginning.
    await play.press('down', 'confirm');
    await play.hears('Dawn over Hearthmere');
    expect(play.game.session.state.gold).toBe(0);
  });

  it('closes with the button that opened it', async () => {
    await openMenu();
    await play.press('cancel');
    expect(play.isActive(SCENES.page)).toBe(false);
    expect(play.isActive(SCENES.field)).toBe(true);
    expect(play.phaser.scene.isActive(SCENES.hud)).toBe(true);
  });
});

describe('a shop', () => {
  it('buys and sells with the keys and with a mouse', async () => {
    play = await Play.open({ state: STATE });
    await play.press('confirm');
    await play.hears('Brannoc');
    await play.press('confirm');
    await play.hears('Show me');
    await play.press('confirm');
    await play.hears('Hearthmere Smithy. 230 gold. Buy. Boar Spear');
    await play.press('confirm');
    await play.hears('Buy Boar Spear: 1');
    // The arrows and the button of the stepper can be clicked.
    await play.click(204, 101);
    await play.hears('Buy Boar Spear: 2');
    // A finger is not as exact as a mouse.
    await play.click(171, 106);
    await play.hears('Buy Boar Spear: 1');
    // There is a way out besides the arrow, which lies in the dark behind.
    await play.click(162, 128);
    await play.hears('Boar Spear: 60');
    expect(now()).toMatchObject({ gold: 230 });
    await play.press('confirm');
    await play.click(222, 128);
    await play.hears('Bought!');
    expect(now()).toMatchObject({ gold: 170 });
    expect(now().armoury).toHaveLength(3);

    await play.press('right');
    await play.hears('Sell');
    await play.press('confirm', 'confirm');
    expect(now()).toMatchObject({ gold: 175 });
    await play.press('cancel');
    await play.hears('Brannoc: Look after it');
    await play.readOn();
    await play.until(() => play.game.field.isFree);
  });
});

describe('the forge', () => {
  it('upgrades and tempers with a mouse', async () => {
    const hammer = { itemId: 'smiths-hammer', level: 2, temper: null };
    const gear = { weapon: hammer, armour: null, shield: null, charm: null };
    play = await Play.open({
      state: {
        ...STATE,
        position: { mapId: 'royal-forge', x: 7, y: 3, facing: 'left' },
        flags: { 'has-blade': true, 'met-orla': true },
        gold: 300,
        bag: { 'old-steel': 2, 'sharp-fang': 4 },
        party: [{ id: 'rowan', xp: 600, hp: 9, mp: 14, gear }],
      },
    });
    await play.press('confirm');
    await play.hears('Hot enough');
    await play.press('confirm');
    await play.hears('To the forge');
    await play.press('confirm');
    await play.hears("Forge. 300 gold. Upgrade. Smith's Hammer +2: Rowan");
    await play.click(80, 50);
    await play.hears('Forge it?');
    await play.press('down', 'confirm');
    await play.hears("Done: Smith's Hammer +3.");
    expect(now()).toMatchObject({ gold: 160, bag: { 'sharp-fang': 3 } });

    // The second tab, the first piece, the first temper.
    await play.click(155, 20);
    await play.hears('Temper');
    await play.click(80, 50);
    await play.hears('Keen');
    await play.click(80, 50);
    await play.hears('Temper it?');
    await play.press('down', 'confirm');
    await play.hears('is tempered with Keen.');
    expect(now()).toMatchObject({ gold: 40, bag: {} });
    expect(now().party[0]?.gear.weapon).toEqual({ ...hammer, level: 3, temper: 'keen' });
    await play.press('cancel');
    await play.hears('Orla: Strike while');
    await play.readOn();
    await play.until(() => play.game.field.isFree);
  });
});

describe('the journal', () => {
  it('can be read from the menu', async () => {
    await openMenu({ beaten: { 'cellar-rat': 3 }, flags: { 'has-blade': true } });
    await play.press('down', 'down', 'down', 'confirm');
    await play.hears('Journal. 0 of 1 done. Quests. A Sword for the King');
    await play.press('right');
    await play.hears('Creatures. Cellar Rat: 3');
    await play.press('down');
    await play.hears('Unknown');
    await play.press('right');
    await play.hears('0 of 50');
    await play.press('cancel');
    await play.hears('Menu');
  });

  it('has arrows that lead on to the tabs there is no room for', async () => {
    /** Taps the arrow at the given place in the bar. The first one leads back to the menu. */
    const tapArrow = async (place: number): Promise<void> => {
      const arrows = [...parts()]
        .filter((part) => part instanceof Phaser.GameObjects.Image)
        .filter(({ frame }) => frame.name === 'ui/back')
        .map((arrow) => arrow.getBounds())
        .filter(({ y }) => y < 30)
        .sort((a, b) => a.x - b.x);
      const { centerX, centerY } = arrows[place] as Phaser.Geom.Rectangle;
      await play.click(centerX, centerY);
    };
    /** Where a finger can hit something in the bar, from left to right. */
    const reaches = (): readonly Phaser.Geom.Rectangle[] =>
      [...parts()]
        .filter((part) => part instanceof Phaser.GameObjects.Zone)
        .map((zone) => zone.getBounds())
        .filter(({ y }) => y < 20)
        .sort((a, b) => a.x - b.x);
    const overlaps = (): readonly unknown[] =>
      reaches().filter(({ left }, index, all) => index > 0 && left < (all[index - 1] as Phaser.Geom.Rectangle).right - 0.01);
    await openMenu({ flags: { 'has-blade': true, 'saw-an-ending': true, 'seen-tune': true } });
    await play.press('down', 'down', 'down', 'confirm');
    await play.hears('Quests.');
    // Nobody hits the arrow who means the tab next to it.
    expect(reaches()).toHaveLength(6);
    expect(overlaps()).toEqual([]);
    // All that fits is in sight. The arrow turns to the first tab that does not.
    await tapArrow(1);
    await play.hears('Endings.');
    expect(overlaps()).toEqual([]);
    // Now there are more of them on both sides.
    await tapArrow(2);
    await play.hears('Rematches.');
    expect(overlaps()).toEqual([]);
    await tapArrow(1);
    // From here on, the first tab is in sight again.
    await play.hears('Creatures.');
    expect(overlaps()).toEqual([]);
    await tapArrow(0);
    await play.hears('Menu');
  });
});
