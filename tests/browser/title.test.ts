import content from 'virtual:content';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SCENES } from '../../src/game/scenes/keys';
import { Play } from './play';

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
    play = await Play.open({ state: { flags: { [content.endings[0]?.seen as string]: true } } });
    expect(play.spoken[0]).toBe('Endings: 1 of 2. Continue');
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
    await play.press('up', 'confirm', 'down', 'down', 'down');
    await play.hears('Difficulty: Normal. How hard enemies hit.');
    await play.press('left');
    await play.hears('Difficulty: Easy');
    expect(play.kept.get('settings')).toContain('"difficulty":"easy"');
    await play.press('down', 'down', 'down', 'down');
    await play.hears('Back');
    await play.press('confirm');
    await play.hears('Settings');
  });

  it('shows large text as soon as somebody wants it, and at the next visit', async () => {
    play = await Play.open();
    expect(play.isLarge).toBe(false);
    await play.press('up', 'confirm', 'down');
    await play.hears('Large text: Off');
    await play.press('right');
    await play.hears('Large text: On');
    expect(play.isLarge).toBe(true);
    await play.close();
    play = await Play.open({ settings: { largeText: 'on' } });
    expect(play.isLarge).toBe(true);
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
    await play.press('cancel', 'down', 'down', 'down', 'down', 'confirm', 'up', 'confirm');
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
