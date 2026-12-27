import { afterEach, describe, expect, it } from 'vitest';

import type { Riddle } from '../../src/core/battle/battle';
import { newPiece, type Hero } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

const hero = (id: string, weapon: string, hp: number): Hero => ({
  id,
  xp: 14_000,
  hp,
  mp: 20,
  gear: { weapon: newPiece(weapon), armour: null, shield: null, charm: null },
});

const FLAGS = ['has-blade', 'dawnbrand-mended', 'tamsin-joined', 'mine-open', 'found-gallery-fourteen', 'met-idris'];

/** Goes on in the middle of chapter 4, with all four of them. */
const open = async (position: GameState['position'], isCalm = true): Promise<void> => {
  play = await Play.open({
    isCalm,
    state: {
      chapter: 4,
      position,
      flags: Object.fromEntries(FLAGS.map((flag) => [flag, true])),
      gold: 2000,
      bag: { potion: 4 },
      party: [
        hero('rowan', 'dawnbrand', 90),
        hero('wren', 'briar-bow', 80),
        hero('osric', 'whalebone-staff', 70),
        hero('tamsin', 'glass-rod', 20),
      ],
    },
  });
};

const now = (): GameState => play.game.session.state;

/** Reads on until somebody says a certain thing. */
const readTo = async (text: string): Promise<void> => {
  while (!(play.spoken.at(-1) ?? '').includes(text)) {
    await play.press('confirm');
  }
};

describe('a party of four', () => {
  it('fits into the menu, where each of them can be tapped', async () => {
    await open({ mapId: 'pit-head', x: 10, y: 11, facing: 'down' });
    await play.press('cancel', 'confirm', 'confirm');
    await play.hears('Rowan, 90 of');
    await play.click(260, 126);
    await play.hears('Tamsin');
    expect(now().party.map(({ hp }) => hp).slice(0, 3)).toEqual([90, 80, 70]);
    expect(now().party[3]?.hp).toBeGreaterThan(20);
  });

  it('sees in a small table what something in a shop would do for everybody', async () => {
    await open({ mapId: 'works-five', x: 6, y: 4, facing: 'left' });
    await readTo('What do you need?');
    await play.press('down', 'confirm');
    await play.hears('Works No. 5. 2000 gold. Buy. Crank Bow: 980.');
    await play.hears('Rowan cannot use it');
    await play.press('down', 'down', 'down', 'down');
    await play.hears('Oven Door: 620');
    await play.hears('Tamsin: Defence');
    await play.press('cancel');
    await play.readOn();
    await play.until(() => play.game.field.isFree);
  });

  it('travels from one shrine to another', async () => {
    await open({ mapId: 'mine-two', x: 36, y: 20, facing: 'up' });
    await readTo('Go with it?');
    await play.press('down', 'confirm');
    await play.hears('Travel. Galleries 7 to 14: Here.');
    // There is no way to where they are already.
    await play.press('confirm');
    expect(play.isActive(SCENES.page)).toBe(true);
    await play.press('up');
    await play.hears('The Pit Head');
    await play.press('confirm');
    await play.until(() => play.isActive(SCENES.field) && play.game.field.isFree);
    expect(now().position.mapId).toBe('pit-head');
    expect(play.spoken).toContain('The Pit Head');
    await play.walk('down', 1);
    expect(now().position).toMatchObject({ mapId: 'pit-head', facing: 'down' });
  });

  it('knocks a plate off an engine', async () => {
    await open({ mapId: 'engine-hall', x: 12, y: 14, facing: 'up' }, false);
    await play.walk('up', 1);
    while (now().battle === null) {
      await play.press('confirm');
    }
    await play.until(() => play.isActive(SCENES.battle));
    await play.until(() => (play.spoken.at(-1) ?? '').endsWith('Attack'));
    await play.press('confirm');
    await play.hears('Ironmaw, behind 4 plates');
    await play.press('cancel', 'down', 'down', 'confirm');
    await play.hears('Hammer Blow');
    await play.press('confirm', 'confirm');
    for (const name of ['Wren', 'Osric', 'Tamsin']) {
      await play.hears(name);
      await play.press('confirm', 'confirm');
    }
    await play.until(() => play.spoken.some((text) => text.includes('A plate breaks off Ironmaw!')));
    expect(now().battle?.foes[0]?.plates).toBe(3);
  });

  it('answers a riddle with a tap, and cannot step around it', async () => {
    await open({ mapId: 'sphinx-hall', x: 13, y: 12, facing: 'up' }, false);
    await play.walk('up', 1);
    await readTo('Shall we begin?');
    await play.press('confirm');
    await play.until(() => play.isActive(SCENES.battle));
    while (now().battle?.riddle === null) {
      await play.until(() => (play.spoken.at(-1) ?? '').endsWith('Attack'));
      await play.press('down', 'confirm');
      const { round } = now().battle as NonNullable<GameState['battle']>;
      expect(round).toBeLessThan(5);
    }
    const { index } = now().battle?.riddle as { index: number };
    const { question, answers, right } = play.game.session.content.enemies['sphinx']?.riddles?.list[index] as Riddle;
    await play.hears(`${question} ${answers[0] as string}`);
    await play.press('cancel');
    expect(now().battle?.riddle).not.toBeNull();
    // The answers stand where the skills do, one below the other.
    await play.click(130, 93 + 14 * right);
    await play.hears('She likes that answer!');
    expect(now().battle?.riddle).toBeNull();
    expect(now().battle?.foes[0]?.conditions).toHaveProperty('exposed');
  });
});
