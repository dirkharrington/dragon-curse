import loadContent from 'virtual:content';
import Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { writeSave } from '../../src/core/save/save';
import { newGame } from '../../src/core/state/state';
import { SAVE_LABELS, type Reporter } from '../../src/game/presenters/report';
import { fromTransfer } from '../../src/game/presenters/saves';
import { SCENES } from '../../src/game/scenes/keys';
import { Label } from '../../src/game/ui/label';
import { Window } from '../../src/game/ui/window';
import { THEME } from '../../src/game/ui/theme';
import { ACTIONS } from '../../src/platform/input/actions';
import { add, assign, readControls, USUAL, writeControls, type Chosen } from '../../src/platform/input/keys';
import { Play } from './play';

const content = await loadContent();

let play: Play;

afterEach(async () => {
  await play.close();
});

describe('the title screen', () => {
  it('offers to go on only when there is something to go on with', async () => {
    play = await Play.open({ isCalm: false });
    await play.hears('New Game');
    await play.press('up');
    await play.hears('Settings');
    await play.press('cancel');
    expect(play.isActive(SCENES.title)).toBe(true);
  });

  it('goes on with the newest game', async () => {
    play = await Play.open({ state: { gold: 77 } });
    expect(play.game.session.state.gold).toBe(77);
    expect(play.game.session.seconds).toBeGreaterThanOrEqual(60);
  });

  it('says first how many endings have been seen, and only once', async () => {
    play = await Play.open({ isNew: true, state: { flags: { [content.endings[0]?.seen as string]: true } } });
    // The first ending is an award as well.
    expect(play.spoken[0]).toBe('Awards: 1 of 40. Endings: 1 of 2. Continue');
    expect(play.spoken.filter((text) => text.includes('Endings'))).toHaveLength(1);
  });

  it('opens the settings and comes back', async () => {
    play = await Play.open();
    await play.press('up', 'left', 'confirm');
    await play.hears('Text speed: Instant');
    await play.press('confirm');
    await play.hears('Text speed: Slow');
    await play.press('right');
    await play.hears('Text speed: Normal');
    await play.press('up');
    await play.hears('Back');
    await play.press('confirm');
    await play.hears('Settings');
    expect(play.isActive(SCENES.page)).toBe(false);
    expect(play.kept.get('settings')).toContain('"textSpeed":"normal"');
  });

  it('has every setting in sight, and the way back below them', async () => {
    play = await Play.open();
    await play.press('up', 'confirm', 'down', 'down', 'down', 'down');
    await play.hears('Difficulty: Normal. How hard enemies hit.');
    await play.press('left');
    await play.hears('Difficulty: Easy');
    expect(play.kept.get('settings')).toContain('"difficulty":"easy"');
    await play.press('down', 'down', 'down', 'down', 'down', 'down');
    await play.hears('Back');
    await play.press('confirm');
    await play.hears('Settings');
  });

  it('shows large text as soon as somebody wants it, and at the next visit', async () => {
    play = await Play.open();
    expect(play.isLarge).toBe(false);
    await play.press('up', 'confirm', 'down', 'down');
    await play.hears('Large text: Off');
    await play.press('right');
    await play.hears('Large text: On');
    expect(play.isLarge).toBe(true);
    await play.close();
    play = await Play.open({ settings: { largeText: 'on' } });
    expect(play.isLarge).toBe(true);
  });

  it('moves large text on every screen', async () => {
    play = await Play.open();
    await play.press('textDown', 'textUp', 'up', 'confirm');
    await play.hears('Text speed');
    await play.press('textDown');
    expect(play.turned).toEqual([1, -1, 1]);
  });

  it('says so when a picture does not arrive', async () => {
    play = await Play.open();
    await play.close();
    // Nothing answers at this address.
    await expect(Play.open({ assets: 'http://localhost:1/' })).rejects.toThrow('broken');
    play = await Play.open();
  });

  it('makes a sound only when a setting really changes', async () => {
    play = await Play.open();
    await play.press('up', 'confirm');
    await play.hears('Left and right change it');
    const sound = vi.spyOn(play.services, 'playSound');
    await play.press('right');
    expect(sound).not.toHaveBeenCalled();
    await play.press('left');
    expect(sound).toHaveBeenCalledExactlyOnceWith('cursor');
  });

  it('takes reports, with the newest saved game if there is one', async () => {
    play = await Play.open();
    await play.press('up', 'confirm', 'up', 'up');
    await play.hears('Report a problem');
    await play.press('confirm');
    const facts = ['Version: 1.2.3', 'Place: Title screen', 'Difficulty: Normal', 'Browser: Firefox 140 on Linux'];
    expect(play.report.mock.calls).toEqual([[facts, null]]);
    await play.close();

    play = await Play.open({ settings: { difficulty: 'hard' }, controls: writeControls({ ...USUAL, keyboard: assign(USUAL.keyboard, 'confirm', 'KeyJ') }, new Map()), state: {} });
    await play.press('cancel');
    await play.hears('Items');
    await play.press('up', 'confirm');
    await play.hears('Stop playing?');
    await play.press('down', 'confirm');
    await play.hears('Continue');
    await play.press('up', 'confirm', 'up', 'up', 'confirm');
    const [more, save] = play.report.mock.lastCall as Parameters<Reporter['open']>;
    expect(more).toContain('Difficulty: Hard');
    expect(more).toContainEqual(expect.stringMatching(/^Keyboard: .*OK is J/));
    expect(save?.label).toBe(SAVE_LABELS.newest);
    expect(fromTransfer(play.services.content, save?.text ?? '')).toMatchObject({ isOk: true });
  });

  it('can be used with a mouse', async () => {
    play = await Play.open();
    await play.click(150, 184);
    await play.hears('Text speed');
    // The title of a page leads back.
    await play.click(40, 20);
    await play.hears('Settings');
  });

  it('grows with the page', async () => {
    play = await Play.open();
    const { scale } = play.phaser;
    expect(scale.zoom).toBe(2);
    play.parent.style.width = '384px';
    play.parent.style.height = '216px';
    window.dispatchEvent(new Event('resize'));
    await play.until(() => scale.zoom === 1);
  });

  it('fits the picture once for every frame, however often the page changes', async () => {
    play = await Play.open();
    const { scale } = play.phaser;
    const fitted = vi.spyOn(scale, 'setZoom');
    for (const width of [1000, 900, 700, 500, 384]) {
      play.parent.style.width = `${width}px`;
      window.dispatchEvent(new Event('resize'));
    }
    expect(fitted).not.toHaveBeenCalled();
    await play.frames(3);
    expect(fitted).toHaveBeenCalledOnce();
    expect(scale.zoom).toBe(1);
  });
});

describe('own keys', () => {
  const OWN = { ...USUAL, keyboard: assign(USUAL.keyboard, 'up', 'KeyI') };

  it('are chosen on a page of the settings, used at once and kept', async () => {
    play = await Play.open();
    expect(play.description).toContain('Move with the arrow keys');
    await play.press('up', 'confirm', 'up', 'up', 'up');
    await play.hears('Keys. Choose which');
    await play.press('confirm');
    await play.hears('Up: Arrow up, W');
    await play.press('confirm');
    await play.hears('Press the new key for Up. Or: Leave it');
    play.controls.hear('keyboard', 'KeyI');
    await play.hears('I is for Up now. Keep Arrow up and W as well? Keep them');
    await play.press('down', 'confirm');
    await play.hears('Up: I. I is for Up now.');
    expect(play.controls.jobOf('keyboard', 'KeyI')).toBe('up');
    expect(play.description).toContain('Move up with I');
    expect(readControls(play.kept.get('controls') ?? null).chosen).toEqual(OWN);
    await play.press('cancel');
    await play.hears('Keys. Choose which');
  });

  it('can be left as they are with a mouse', async () => {
    play = await Play.open();
    await play.press('up', 'confirm', 'up', 'up', 'up', 'confirm', 'confirm');
    await play.hears('Press the new key for Up.');
    expect(play.controls.isListeningTo('keyboard')).toBe(true);
    // The arrow beside the title leads back, out of the question first.
    await play.click(40, 20);
    await play.hears('Up: Arrow up, W');
    expect(play.controls.isListeningTo('keyboard')).toBe(false);
    expect(play.kept.has('controls')).toBe(false);
  });

  it('are still there at the next visit, and the title tells which they are', async () => {
    play = await Play.open({ controls: writeControls(OWN, new Map([['KeyI', 'c']])) });
    expect(play.controls.chosen).toEqual(OWN);
    expect(play.spoken[0]).toBe('Keyboard: Up is C. New Game');
    expect(play.description).toContain('Move up with C');
    // It is told once.
    await play.press('down');
    await play.hears('Load');
    expect(play.spoken.at(-1)).toBe('Load');
  });

  it('are called something else as soon as the browser knows better', async () => {
    play = await Play.open({ controls: writeControls(OWN, new Map()) });
    expect(play.spoken[0]).toBe('Keyboard: Up is I. New Game');
    play.controls.learn('KeyI', 'c');
    await play.press('down');
    await play.hears('Keyboard: Up is C. Load');
  });

  it('leave the title its place, however many there are', async () => {
    let keyboard: Chosen['keyboard'] = USUAL.keyboard;
    let gamepad: Chosen['gamepad'] = USUAL.gamepad;
    ACTIONS.forEach((action, index) => {
      keyboard = add(assign(keyboard, action, `Digit${index}`), action, `Numpad${index}`);
      gamepad = add(gamepad, action, String(index + 20));
    });
    // With an ending there are two notes below them.
    const flags = { [content.endings[0]?.seen as string]: true as const };
    const autosave = writeSave({ state: { ...newGame(content, 7), flags }, seconds: 0, savedAt: 0 });
    play = await Play.open({ controls: writeControls({ keyboard, gamepad }, new Map()), kept: { autosave } });
    expect(play.spoken[0]).toMatch(
      /^Awards: 1 of 40\. Endings: 1 of 2\. Keyboard: You have chosen your own for Up, .+ and Large text down\. Gamepad: .+\. Continue$/,
    );
    const { list } = play.phaser.scene.getScene(SCENES.title).children;
    const windows = list.filter((part) => part instanceof Window);
    const notes = list.filter((part) => part instanceof Label);
    expect([windows.length, notes.length]).toEqual([2, 2]);
    const logo = list.find((part) => part instanceof Phaser.GameObjects.Image && part.frame.name === 'ui/logo');
    const logoBottom = (logo as Phaser.GameObjects.Image).getBounds().bottom;
    expect(Math.min(...windows.map(({ y }) => y))).toBeGreaterThan(logoBottom + THEME.space.screen);
    const keys = windows.find(({ width }) => width === THEME.title.keysWidth) as Window;
    expect(Math.min(...notes.map(({ y }) => y))).toBeGreaterThanOrEqual(keys.y + keys.height);
  });

  it('are taken from something else only when asked, and the title forgets them with the usual ones', async () => {
    play = await Play.open({ controls: writeControls(OWN, new Map()) });
    await play.press('up', 'confirm', 'up', 'up', 'up', 'confirm', 'confirm');
    await play.hears('Press the new key');
    play.controls.hear('keyboard', 'KeyS');
    await play.hears('S is for Down. Use it for Up instead? Leave it');
    await play.press('cancel');
    await play.hears('Up: I');
    expect(play.controls.chosen).toEqual(OWN);

    await play.press('up', 'up', 'confirm', 'down', 'confirm');
    await play.hears('These are the usual keys.');
    expect(play.controls.chosen).toEqual(USUAL);
    await play.press('cancel', 'cancel');
    await play.hears('Settings');
    expect(play.spoken.at(-1)).toBe('Settings');
  });

  it('are told anew when they have changed', async () => {
    play = await Play.open();
    await play.press('up', 'confirm', 'up', 'up', 'up', 'confirm', 'confirm');
    await play.hears('Press the new key');
    play.controls.hear('keyboard', 'KeyI');
    await play.hears('I is for Up now.');
    await play.press('cancel', 'cancel', 'cancel');
    await play.hears('Keyboard: Up is Arrow up, W or I. Settings');
  });
});

describe('the buttons on the screen', () => {
  const PLACES = { upright: { arrows: [0, 0.5] }, sideways: {} } as const;

  it('are asked for by the page, moved, and kept', async () => {
    play = await Play.open({ places: '' });
    const { show, move } = play.touch;
    expect(show).toHaveBeenLastCalledWith(
      { size: 'normal', arrows: 'left', seeThrough: 'off', sideways: 'beside' },
      { upright: {}, sideways: {} },
    );
    await play.press('up', 'confirm', 'up', 'up', 'up', 'confirm');
    await play.hears('Touch buttons. Size: Normal');
    await play.press('right');
    await play.hears('Size: Large');
    expect(show.mock.lastCall?.[0].size).toBe('large');

    await play.press('down', 'down', 'down', 'down', 'confirm');
    await play.hears('Drag the arrows or the round buttons to where you want them, then tap OK. When you are finished: Done');
    const onDrop = move.mock.lastCall?.[0];
    onDrop?.(null);
    await play.hears('they went back');
    expect(play.kept.get('touch')).toBe('');
    onDrop?.(PLACES);
    await play.hears('There they are.');
    expect(play.kept.get('touch')).toBe(JSON.stringify(PLACES));
    expect(show.mock.lastCall?.[1]).toEqual(PLACES);
    await play.press('confirm');
    expect(move).toHaveBeenLastCalledWith(null);

    await play.press('down', 'confirm');
    await play.hears('These are the usual buttons.');
    expect(show.mock.lastCall?.[0].size).toBe('normal');
    expect(show.mock.lastCall?.[1]).toEqual({ upright: {}, sideways: {} });
  });

  it('are where they were at the last visit', async () => {
    play = await Play.open({ places: JSON.stringify(PLACES), settings: { touchArrows: 'right' } });
    expect(play.touch.show.mock.lastCall?.[0].arrows).toBe('right');
    expect(play.touch.show.mock.lastCall?.[1]).toEqual(PLACES);
  });
});

describe('loading', () => {
  it('goes on from a slot', async () => {
    play = await Play.open({ state: { gold: 5 } });
    const text = play.kept.get('autosave') as string;
    await play.close();

    play = await Play.open();
    play.kept.set('save-2', text);
    await play.press('down', 'confirm');
    await play.hears('Slot 1: Empty');
    await play.press('confirm', 'down', 'confirm');
    await play.until(() => play.isActive(SCENES.field));
    expect(play.game.session.state.gold).toBe(5);
    expect(play.isActive(SCENES.title)).toBe(false);
  });

  it('goes on from a text that was pasted', async () => {
    play = await Play.open({ state: { gold: 5 } });
    await play.press('cancel', 'down', 'down', 'down', 'down', 'down', 'confirm', 'up', 'confirm');
    const text = play.transfer.show.mock.lastCall?.[0] as string;
    await play.press('cancel', 'cancel');
    await play.close();

    play = await Play.open();
    await play.press('down', 'confirm', 'up', 'confirm');
    // Changing one's mind changes nothing.
    await play.hears('Import');
    play.transfer.ask.mockResolvedValue('rubbish');
    await play.press('confirm');
    await play.hears('not a saved game');
    play.transfer.ask.mockResolvedValue(text);
    await play.press('confirm');
    await play.until(() => play.isActive(SCENES.field));
    expect(play.game.session.state.gold).toBe(5);
  });
});

describe('services', () => {
  it('cope with sounds and songs that do not exist', async () => {
    play = await Play.open();
    expect(() => {
      play.services.playSound('nothing');
      play.services.playMusic('nothing');
    }).not.toThrow();
  });

  it('refuse a page that needs a game before there is one', async () => {
    play = await Play.open();
    expect(() => play.services.makePage('items')).toThrow('needs a game');
    expect(() => {
      play.services.pass(16);
      play.services.autosave();
    }).not.toThrow();
  });
});
