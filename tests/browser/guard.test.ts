import { afterEach, describe, expect, it } from 'vitest';

import { SCENES } from '../../src/game/scenes/keys';
import { Label } from '../../src/game/ui/label';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  await play.close();
});

describe('the pixel guard', () => {
  it('finds no difference where the most is going on: snow, water, people, menus', async () => {
    play = await Play.open({
      isCalm: false,
      settings: { textSpeed: 'normal' },
      state: { position: { mapId: 'frostgate', x: 23, y: 35, facing: 'down' } },
    });
    await play.frames(40);
    play.hold('up');
    await play.hears('Logs, snow');
    play.letGo('up');
    await play.readOn();
    await play.walk('up', 2);
    await play.press('cancel');
    await play.hears('Items');
    await play.press('down', 'down', 'up', 'confirm');
    await play.frames(30);
    await play.press('cancel', 'cancel');
    await play.until(() => play.game.field.isFree);
    await play.frames(20);
    expect(play.guard.compared).toBeGreaterThan(20);
  });

  it('finds no difference in a battle that moves, from the first flash to the last word', async () => {
    play = await Play.open({
      isCalm: false,
      settings: { textSpeed: 'normal' },
      state: { position: { mapId: 'mill-cellar', x: 3, y: 4, facing: 'down' }, untilBattle: 1 },
    });
    await play.walk('right', 1);
    await play.until(() => play.isActive(SCENES.battle));
    await play.hears('appear');
    for (let round = 0; round < 12 && play.isActive(SCENES.battle); round += 1) {
      await play.press('confirm');
      await play.frames(20);
    }
    expect(play.guard.compared).toBeGreaterThan(50);
  });

  it('sees it when the game overlooks something', async () => {
    play = await Play.open();
    const text = new Label(play.phaser.scene.getScene(SCENES.title), 9, 9, 'Hi').setDepth(1000);
    // The title fades in first, and is drawn in every frame for as long.
    const { compared } = play.guard;
    await play.until(() => play.guard.compared > compared + 3);
    expect(play.guard.missed).toEqual([]);
    // Nothing in the game has a shadow like this, so nobody has told it to look for one.
    text.setDropShadow(2, 2, 0xff0000, 1);
    await play.frames(5);
    expect(play.guard.missed.length).toBeGreaterThan(0);
    play.guard.missed.length = 0;
  });
});
