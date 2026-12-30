import { afterEach, describe, expect, it, vi } from 'vitest';

import { newPiece } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { Play, type Visit } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

const GEAR = { weapon: newPiece('iron-sword'), armour: null, shield: null, charm: null };
const rowan = (xp: number, hp: number): GameState['party'][number] => ({
  id: 'rowan',
  xp,
  hp,
  mp: 6,
  gear: GEAR,
});

/** Walks into a battle in the cellar. */
const meet = async (state: Partial<GameState> = {}, visit: Visit = {}): Promise<void> => {
  play = await Play.open({
    ...visit,
    state: {
      position: { mapId: 'mill-cellar', x: 3, y: 4, facing: 'down' },
      shrine: { mapId: 'inn', x: 3, y: 5, facing: 'down' },
      party: [rowan(2000, 60)],
      untilBattle: 1,
      gold: 40,
      bag: { 'minor-potion': 2 },
      ...state,
    },
  });
  await play.walk('right', 1);
  await play.until(() => play.isActive(SCENES.battle));
  await play.hears('appear');
};

/** Whether the player is asked for an order. From the second round on, the first line is to do the same again. */
const isAsked = (): boolean => /(Attack|Same again\. .*)$/.test(play.spoken.at(-1) ?? '');

/** Lets the story go on until it is the player's turn, or the battle is over. */
const toOrders = async (): Promise<void> => {
  const { session } = play.game;
  await play.until(() => session.state.battle === null || isAsked());
};

const battle = (): GameState['battle'] => play.game.session.state.battle;

const isBack = (): boolean => play.isActive(SCENES.field) && !play.isActive(SCENES.battle);

describe('a battle', () => {
  it('can be won, and then the walk goes on', async () => {
    await meet({}, { isCalm: false });
    await toOrders();
    while (battle() !== null) {
      await play.press('confirm', 'confirm');
      await toOrders();
    }
    while (!isBack()) {
      await play.press('confirm');
    }
    expect(play.spoken.some((text) => text.includes('Victory!'))).toBe(true);
    const { state } = play.game.session;
    expect(state.gold).toBeGreaterThan(40);
    expect(play.game.field.map.id).toBe('mill-cellar');
    await play.until(() => play.game.field.isFree);
    await play.press('cancel');
    await play.hears('Menu');
  });

  it('can be lost, and ends where the party last rested', async () => {
    await meet({ party: [rowan(0, 1)] }, { isCalm: false });
    await toOrders();
    // Standing guard does not save anyone with a single point of health.
    while (battle() !== null) {
      await play.press('up', 'up', 'confirm');
      await toOrders();
    }
    while (!isBack()) {
      await play.press('confirm');
    }
    expect(play.game.field.map.id).toBe('inn');
    expect(play.game.session.state.gold).toBe(30);
  });

  it('is as hard as the settings say', async () => {
    await meet({}, { settings: { difficulty: 'easy' } });
    await toOrders();
    const orders = vi.spyOn(play.game.session, 'do');
    await play.press('confirm', 'confirm');
    await toOrders();
    expect(orders).toHaveBeenCalledWith(expect.objectContaining({ type: 'fight', difficulty: 'easy' }));
  });

  it('can be fought with a mouse', async () => {
    await meet();
    // A tap anywhere reads on.
    while (!isAsked()) {
      await play.click(200, 60);
    }
    const round = battle()?.round ?? 0;
    // Defend is the fourth line of the menu at the lower left.
    await play.click(50, 181);
    await toOrders();
    expect(battle()?.round).toBe(round + 1);

    await play.click(50, 167);
    await play.hears('Minor Potion: 2');
    await play.press('confirm');
    await play.hears('Rowan');
    await play.click(200, 198);
    await toOrders();
    expect(play.game.session.state.bag['minor-potion']).toBe(1);
  });

  it('shows skills in a second list, and goes back', async () => {
    await meet();
    await toOrders();
    await play.press('down', 'confirm');
    await play.hears('Hammer Blow');
    await play.press('confirm');
    await play.press('cancel');
    await play.press('cancel');
    await play.hears('Skills');
    await play.press('up', 'confirm');
    const [foe] = battle()?.foes ?? [];
    await play.hears(foe?.name ?? 'nobody');
    // Clicking somewhere else picks nobody, and so does the menu that waits behind.
    await play.click(20, 100);
    await play.click(50, 181);
    expect(battle()?.round).toBe(1);
    // Pointing at an enemy and clicking it does.
    const count = battle()?.foes.length ?? 0;
    await play.click(count === 1 ? 192 : 155, 115);
    expect(battle()?.round).not.toBe(1);
  });

  it('says only the line that is pointed at', async () => {
    await meet({ bag: {} });
    await toOrders();
    expect(play.spoken.at(-1)).toMatch(/^Rowan, /);
    await play.click(50, 167);
    expect(play.spoken.at(-1)).toBe('Items. Nothing in the bag would help here.');
  });

  it('has an arrow that goes back, for those who only have a mouse', async () => {
    await meet();
    await toOrders();
    // There is nothing to go back to yet.
    await play.click(20, 24);
    await play.click(50, 153);
    await play.hears('Hammer Blow');
    // The first menu cannot be used while the second is open.
    await play.click(50, 181);
    expect(battle()?.round).toBe(1);
    await play.click(20, 24);
    await play.hears('Skills');
    await play.click(50, 139);
    await play.until(() => (play.spoken.at(-1) ?? '').startsWith(battle()?.foes[0]?.name ?? '?'));
    await play.click(20, 24);
    await play.hears('Attack');
    expect(battle()?.round).toBe(1);
  });

  it('against a boss gives a warning before the worst attack', async () => {
    play = await Play.open({
      isCalm: false,
      state: {
        position: { mapId: 'barrow-nest', x: 8, y: 8, facing: 'up' },
        party: [rowan(2000, 90)],
      },
    });
    await play.walk('up', 1);
    while (battle() === null) {
      await play.press('confirm');
    }
    await play.until(() => play.isActive(SCENES.battle));
    await play.hears('Gnawbrand blocks the way!');
    for (let round = 1; round <= 3; round += 1) {
      await toOrders();
      expect(battle()?.round).toBe(round);
      await play.press('up', 'up', 'confirm');
    }
    await play.until(() => play.spoken.some((text) => text.includes('rears up')));
    expect(battle()?.foes[0]?.prepared).toBe('crushing-bite');
    await toOrders();
    await play.frames(20);
  });
});
