import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { newPiece, type Hero } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

const hero = (id: string, weapon: string): Hero => ({
  id,
  xp: 50_000,
  hp: 200,
  mp: 60,
  gear: { weapon: newPiece(weapon), armour: null, shield: null, charm: null },
});

/** Goes on at the very end of the story. */
const open = async (position: GameState['position'], flags: readonly string[], isCalm = true): Promise<void> => {
  play = await Play.open({
    isCalm,
    state: {
      chapter: 7,
      position,
      flags: Object.fromEntries(['has-blade', 'dawnbrand-mended', ...flags].map((flag) => [flag, true])),
      party: [
        hero('rowan', 'dawnbrand'),
        hero('wren', 'briar-bow'),
        hero('osric', 'whalebone-staff'),
        hero('tamsin', 'glass-rod'),
      ],
    },
  });
};

/** Reads on until somebody says a certain thing. */
const readTo = async (text: string): Promise<void> => {
  while (!(play.spoken.at(-1) ?? '').includes(text)) {
    await play.press('confirm');
  }
};

const LETTERS = ['gnawbrand', 'bramble', 'keeper', 'ironmaw', 'sphinx', 'isvarra', 'spire'].map((one) => `fragment-${one}`);

describe('the finale', () => {
  it('has a name spelled, with keys and then with taps', async () => {
    const met = ['met-vezarin', 'vezarin-beaten', 'ring-holds'];
    await open({ mapId: 'spire-top', x: 13, y: 15, facing: 'up' }, [...LETTERS, ...met], false);
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.walk('up', 1);
    await readTo('A name.');
    expect(play.isActive(SCENES.page)).toBe(true);
    // Every letter sounds its own note below the cursor.
    await play.press('down');
    expect(sounds).toHaveBeenLastCalledWith('note-c');
    await play.press('up');
    expect(sounds).toHaveBeenLastCalledWith('note-d');

    // There is no way out without the name.
    await play.press('cancel');
    expect(play.isActive(SCENES.page)).toBe(true);
    for (let placed = 0; placed < LETTERS.length; placed += 1) {
      await play.press('confirm');
    }
    await play.hears('Say it');
    await play.press('confirm');
    await play.hears('The first letter came from the rat');
    expect(play.isActive(SCENES.page)).toBe(true);

    // One tap for each letter. What is left moves up.
    for (const line of [0, 5, 3, 0, 1, 0, 0]) {
      await play.click(80, 48 + 14 * line);
    }
    await play.hears('Say it');
    await play.click(80, 48);
    await play.until(() => play.isActive(SCENES.field) && play.spoken.some((text) => text.includes("doesn't say it loudly")));
    expect(play.isActive(SCENES.page)).toBe(false);
  });

  it('shows the credits, and stands before the last door again', async () => {
    const after = ['day-after', 'now-name', 'seen-name', 'saw-an-ending', 'king-free', 'dragon-free'];
    await open({ mapId: 'after-home', x: 10, y: 9, facing: 'up' }, after, false);
    await play.walk('up', 1);
    await readTo('blows on the coals');
    await play.press('confirm');
    // From here on nothing is pressed, or it would turn the first screen over as soon as it comes.
    while (!play.isActive(SCENES.credits)) {
      await play.frames(5);
    }
    await play.hears('The Right Word');
    expect(play.isActive(SCENES.field)).toBe(false);
    await play.press('confirm');
    await play.hears('Your journey. Time played: 0:01.');
    await play.click(200, 100);
    await play.hears('Made by hand, in code.');
    await readTo('Thank you for playing.');
    // A second tap on the last screen changes nothing.
    await play.press('cancel', 'confirm');
    await play.until(() => play.isActive(SCENES.field) && !play.isActive(SCENES.credits));
    await play.hears('The last shrine.');
    await play.press('confirm');
    await play.until(() => play.game.field.isFree);
    const { position, flags } = play.game.field.state;
    expect(position).toMatchObject({ mapId: 'spire-five' });
    expect(flags).toHaveProperty('seen-name');
    expect(flags).not.toHaveProperty('day-after');
  });

  it('needs a game for the credits', async () => {
    play = await Play.open();
    const credits = play.phaser.scene.getScene<Phaser.Scene & { create: () => void }>(SCENES.credits);
    expect(() => {
      credits.create();
    }).toThrow('need a game');
  });
});
