import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SCENES } from '../../src/game/scenes/keys';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

describe('the field', () => {
  it('plays the opening and lets the hero walk, talk and find things', async () => {
    play = await Play.open({ isCalm: false });
    await play.begin();
    await play.readOn();
    const { field } = play.game;
    expect(field.isFree).toBe(true);

    await play.walk('left', 5);
    expect(field.listener?.id).toBe('brannoc');
    await play.press('confirm');
    await play.hears('Brannoc: There you are');
    await play.press('confirm', 'confirm', 'confirm');
    await play.hears("I'll take it");
    // Point at the second answer and click it.
    await play.click(330, 141);
    await play.hears('You hammered half of it');
    await play.readTo('Has anybody ever shown you how to fight?');
    await play.press('down', 'confirm');
    await play.readOn();
    expect(field.state).toMatchObject({ bag: { 'kings-blade': 1 }, gold: 60 });
  });

  it('goes through doors, draws the next map and saves by itself', async () => {
    play = await Play.open();
    await play.begin();
    await play.readOn();
    expect(play.kept.has('autosave')).toBe(false);
    await play.walk('down', 2);
    await play.walk('left', 4);
    await play.walk('down', 2);
    await play.hears('Hearthmere');
    await play.until(() => play.game.field.isFree);
    expect(play.game.field.map.id).toBe('hearthmere');
    await play.frames(40);
    expect(play.kept.has('autosave')).toBe(true);
  });

  it('opens the menu in the middle of a walk', async () => {
    play = await Play.open();
    await play.begin();
    await play.readOn();
    play.hold('down');
    await play.until(() => !play.game.field.isFree);
    await play.press('cancel');
    await play.hears('Items');
    // The direction is still held, but it was meant for walking.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(play.spoken.at(-1)).toContain('Items');
    play.letGo('down');
    await play.press('down');
    await play.hears('Equipment');
  });

  it('takes a click for a key, except when there is a question', async () => {
    play = await Play.open();
    await play.begin();
    await play.click(200, 40);
    await play.hears('Brannoc');
    await play.readOn();
    await play.walk('left', 5);
    await play.press('confirm', 'confirm', 'confirm', 'confirm');
    await play.hears("I'll take it");
    await play.click(200, 20);
    await play.hears("I'll take it");
  });

  it('sleeps in the inn and wakes up rested', async () => {
    const rowan = { id: 'rowan', xp: 0, hp: 3, mp: 0 };
    const gear = { weapon: null, armour: null, shield: null, charm: null };
    play = await Play.open({
      state: {
        position: { mapId: 'inn', x: 3, y: 5, facing: 'up' },
        flags: { 'has-blade': true },
        gold: 10,
        party: [{ ...rowan, gear }],
      },
    });
    const { field } = play.game;
    await play.press('confirm');
    await play.hears('Morning');
    await play.press('confirm', 'confirm');
    await play.hears('Stay (6 gold)');
    await play.press('confirm');
    await play.hears('Up the stairs');
    await play.press('confirm');
    await play.hears('Good morning!');
    await play.press('confirm');
    await play.until(() => field.isFree);
    expect(field.state).toMatchObject({ gold: 4, shrine: { mapId: 'inn' }, party: [{ hp: 30 }] });
  });

  it('plays the scene that everything follows from, with its music and its noise', async () => {
    play = await Play.open({
      isCalm: false,
      state: {
        position: { mapId: 'great-hall', x: 10, y: 8, facing: 'up' },
        bag: { 'kings-blade': 1 },
        flags: { 'has-blade': true },
      },
    });
    const songs = vi.spyOn(play.services, 'playMusic');
    const { cameras } = play.phaser.scene.getScene(SCENES.field);
    const shake = vi.spyOn(cameras.main, 'shake');
    await play.walk('up', 1);
    await play.hears('Come closer');
    await play.readOn();
    const { state } = play.game.field;
    expect(state.flags).toMatchObject({ 'king-cursed': true, 'dragon-gone': true });
    expect(state.armoury.map(({ itemId }) => itemId)).toEqual(['dawnbrand-broken']);
    expect(state.bag).toEqual({});
    expect(songs.mock.calls.map(([song]) => song)).toEqual(
      expect.arrayContaining([null, 'dragon', 'silence']),
    );
    // The battle is part of the scene, and does not bring its own song.
    expect(songs).not.toHaveBeenCalledWith('boss');
    expect(shake).toHaveBeenCalled();
  }, 60_000);

  it('shows a card between two chapters', async () => {
    play = await Play.open({
      isCalm: false,
      state: {
        position: { mapId: 'vale', x: 52, y: 22, facing: 'right' },
        flags: { 'king-cursed': true, 'sent-east': true },
      },
    });
    await play.walk('right', 1);
    await play.hears('smell of resin');
    await play.press('confirm', 'confirm');
    await play.hears('Chapter 2. The Forest That Forgets.');
    expect(play.isActive(SCENES.field)).toBe(false);
    // A tap goes on, and a second one changes nothing.
    await play.click(200, 100);
    await play.press('confirm');
    await play.until(() => play.isActive(SCENES.field) && play.game.field.isFree);
    expect(play.isActive(SCENES.chapter)).toBe(false);
    expect(play.game.field.state.chapter).toBe(2);
  });

  it('needs a game', async () => {
    play = await Play.open();
    const create = (key: string) => () => {
      play.phaser.scene.getScene<Phaser.Scene & { create: () => void }>(key).create();
    };
    expect(create(SCENES.field)).toThrow('needs a game');
    expect(create(SCENES.battle)).toThrow('needs a battle');
    expect(create(SCENES.chapter)).toThrow('needs a game');
  });
});
