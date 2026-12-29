import { expect, it, vi } from 'vitest';

import { newPiece } from '../../src/core/party/hero';
import { SCENES } from '../../src/game/scenes/keys';

// Phaser finds out what the browser can do as soon as it is loaded.
vi.stubGlobal('WebGLRenderingContext', undefined);
const { default: Phaser } = await import('phaser');
const { Play } = await import('./play');

it('the game can be played in a browser that may not use the graphics card', async () => {
  const play = await Play.open({
    state: {
      position: { mapId: 'mill-cellar', x: 3, y: 4, facing: 'down' },
      party: [
        {
          id: 'rowan',
          xp: 2000,
          hp: 60,
          mp: 6,
          gear: { weapon: newPiece('iron-sword'), armour: null, shield: null, charm: null },
        },
      ],
      untilBattle: 1,
    },
  });
  expect(play.phaser.renderer.type).toBe(Phaser.CANVAS);
  await play.press('cancel');
  await play.hears('Menu');
  await play.press('cancel');
  await play.until(() => play.game.field.isFree);
  await play.walk('right', 1);
  const { session } = play.game;
  await play.until(() => play.isActive(SCENES.battle));
  while (session.state.battle !== null || !play.isActive(SCENES.field)) {
    await play.press('confirm');
  }
  expect(play.guard.compared).toBeGreaterThan(0);
  await play.close();
});
