import { afterEach, describe, expect, it, vi } from 'vitest';

import { newPiece } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { Play } from './play';

let play: Play;

afterEach(async () => {
  vi.unstubAllGlobals();
  await play.close();
});

type Card = Phaser.Renderer.WebGL.WebGLRenderer;

const GEAR = { weapon: newPiece('iron-sword'), armour: null, shield: null, charm: null };
/** One step away from a battle that is easily won. */
const CELLAR: Partial<GameState> = {
  position: { mapId: 'mill-cellar', x: 3, y: 4, facing: 'down' },
  party: [{ id: 'rowan', xp: 2000, hp: 60, mp: 6, gear: GEAR }],
  untilBattle: 1,
};

/** Every pixel on the screen, as numbers. */
const seen = async (): Promise<readonly number[]> => {
  const { renderer } = play.phaser;
  const { gl, width, height } = renderer as Card;
  play.phaser.redraw();
  return new Promise((resolve) => {
    renderer.once('postrender', () => {
      const pixels = new Uint32Array(width * height);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixels.buffer));
      resolve([...pixels]);
    });
  });
};

const backdrops = (): readonly string[] =>
  play.phaser.textures.getTextureKeys().filter((name) => name.startsWith('backdrop/'));

/** Takes the graphics memory away and gives it back, as a phone does with a page that nobody looks at. */
const loseMemory = async (): Promise<void> => {
  const { gl } = play.phaser.renderer as Card;
  const lose = gl.getExtension('WEBGL_lose_context') as WEBGL_lose_context;
  lose.loseContext();
  await play.until(() => (play.phaser.renderer as Card).contextLost);
  await play.frames(2);
  lose.restoreContext();
  await play.until(() => !(play.phaser.renderer as Card).contextLost);
};

describe('pictures', () => {
  it('come back after the graphics memory has been taken away', async () => {
    play = await Play.open();
    await play.frames(30);
    const before = await seen();
    expect(new Set(before).size).toBeGreaterThan(10);
    await loseMemory();
    await vi.waitFor(async () => {
      expect(await seen()).toEqual(before);
    }, { timeout: 5000, interval: 50 });
  });

  it('behind a battle are only unpacked while it lasts, and come back as well', async () => {
    play = await Play.open({ state: CELLAR });
    expect(backdrops()).toEqual([]);
    await play.walk('right', 1);
    await play.until(() => play.isActive(SCENES.battle));
    expect(backdrops()).toEqual(['backdrop/cellar']);
    await play.until(() => (play.spoken.at(-1) ?? '').endsWith('Attack'));
    await play.frames(40);
    const before = await seen();
    await loseMemory();
    await vi.waitFor(async () => {
      expect(await seen()).toEqual(before);
    }, { timeout: 5000, interval: 50 });
    const { session } = play.game;
    while (session.state.battle !== null || !play.isActive(SCENES.field)) {
      await play.press('confirm');
    }
    await play.until(() => backdrops().length === 0);
  });

  it('of a map come back too, and are gone when the page is closed', async () => {
    play = await Play.open({ state: { position: { mapId: 'hearthmere', x: 20, y: 16, facing: 'down' } } });
    await play.press('cancel', 'up', 'up', 'up', 'up', 'confirm');
    await play.hears('Map of Hearthmere');
    await play.frames(5);
    const before = await seen();
    await loseMemory();
    await vi.waitFor(async () => {
      expect(await seen()).toEqual(before);
    }, { timeout: 5000, interval: 50 });
    expect(play.phaser.textures.exists('chart')).toBe(true);
    await play.press('cancel');
    await play.hears('Menu');
    expect(play.phaser.textures.exists('chart')).toBe(false);
  });

  it('are missed if only a part of a file has arrived, or if nobody has drawn them', async () => {
    play = await Play.open();
    const { pictures } = play.services.art;
    expect(() => {
      pictures.keepAll(new ArrayBuffer(3), { whole: [0, 3], half: [3, 6] });
    }).toThrow('Only a part of "half" has arrived');
    await expect(pictures.show('nobody')).rejects.toThrow('There is no picture called "nobody"');
    await expect(pictures.show('whole')).rejects.toThrow();
  });

  it('are unpacked the old way in a browser that knows no other', async () => {
    play = await Play.open();
    await play.frames(30);
    const before = await seen();
    await play.close();
    vi.stubGlobal('createImageBitmap', undefined);
    play = await Play.open();
    await play.frames(30);
    expect(await seen()).toEqual(before);
  });
});
