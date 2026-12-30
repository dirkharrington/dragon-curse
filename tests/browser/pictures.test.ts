import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Enemy } from '../../src/core/battle/battle';
import { newPiece } from '../../src/core/party/hero';
import { newGame, type GameState } from '../../src/core/state/state';
import { foePicture, looksOf } from '../../src/game/presenters/pictures';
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

/** Everything of one kind that is in the graphics memory. */
const shown = (kind: string): readonly string[] =>
  play.phaser.textures.getTextureKeys().filter((name) => name.startsWith(`${kind}/`));

/** Everything on a screen that has no picture. Phaser draws a green box for it. */
const missing = (key: string): readonly string[] =>
  play.phaser.scene
    .getScene(key)
    .children.list.filter((thing) => thing instanceof Phaser.GameObjects.Image)
    .filter(({ texture, frame }) => texture.key === '__MISSING' || (texture.key.startsWith('props/') && frame.name === '__BASE'))
    .map(({ x, y }) => `${x}, ${y}`);

/** Goes on somewhere else, as if a game had been loaded there. */
const goTo = async (position: GameState['position'], more: Partial<GameState> = {}): Promise<void> => {
  const { content } = play.services;
  play.services.startFrom({ state: { ...newGame(content, 7), ...more, position }, seconds: 0, savedAt: 0 });
  play.phaser.scene.stop(SCENES.hud);
  play.phaser.scene.getScene(SCENES.field).scene.restart();
  await play.frames(2);
  await play.until(() => play.phaser.scene.getScene(SCENES.field).cameras.main.visible);
};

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
    expect([...shown('backdrop'), ...shown('enemy')]).toEqual([]);
    await play.walk('right', 1);
    await play.until(() => play.isActive(SCENES.battle));
    expect(shown('backdrop')).toEqual(['backdrop/cellar']);
    const foes = play.game.session.state.battle?.formation.foes ?? [];
    expect(new Set(shown('enemy'))).toEqual(new Set(foes.map(foePicture)));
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
    await play.until(() => shown('backdrop').length + shown('enemy').length === 0);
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

  it('of everything on every map are there, and those of other parts of the world are not', { timeout: 120_000 }, async () => {
    play = await Play.open({ state: {} });
    const { maps, regions } = play.services.content;
    const { textures } = play.phaser;
    for (const { name, places, inside, secret } of regions) {
      for (const mapId of [...places, ...inside, ...secret]) {
        await goTo({ mapId, x: 1, y: 1, facing: 'down' });
        expect(missing(SCENES.field), mapId).toEqual([]);
        const { props = [] } = maps[mapId] ?? {};
        const sheets = props.map(({ prop }) => play.services.art.pictures.sheetOf(`prop/${prop}`));
        expect(sheets.filter((sheet) => !textures.exists(sheet)), mapId).toEqual([]);
        if (sheets.some((sheet) => sheet.startsWith('props/'))) {
          expect(shown('props'), mapId).toEqual([`props/${name}`]);
        }
      }
    }
  });

  it('of every look of every enemy are there before its battle begins', { timeout: 120_000 }, async () => {
    play = await Play.open({ state: CELLAR });
    const { content, art } = play.services;
    const many = Object.values(content.enemies).filter((enemy) => looksOf(enemy).length > 1);
    expect(many.map(({ id }) => id)).toContain('nameless');
    for (const { id } of many) {
      const names = looksOf(content.enemies[id] as Enemy).map(foePicture);
      await new Promise<void>((resolve) => {
        art.pictures.prepare(names, resolve);
      });
      expect(names.filter((name) => !play.phaser.textures.exists(name))).toEqual([]);
      names.forEach((name) => {
        art.pictures.drop(name);
      });
      expect(shown('enemy')).toEqual([]);
    }
  });

  it('can be wanted again while they are being thrown away', async () => {
    play = await Play.open();
    const { pictures } = play.services.art;
    const { textures } = play.phaser;
    const name = 'enemy/cellar-rat';
    // Dropped on the way there: it never arrives.
    const first = pictures.show(name);
    pictures.drop(name);
    await first;
    expect(textures.exists(name)).toBe(false);
    // Dropped and wanted again in the same moment, before and after it has arrived.
    void pictures.show(name);
    pictures.drop(name);
    await pictures.show(name);
    expect(textures.exists(name)).toBe(true);
    pictures.drop(name);
    await pictures.show(name);
    expect(textures.exists(name)).toBe(true);
    // Whoever wants something that is there does not wait at all.
    const then = vi.fn();
    pictures.prepare([name], then);
    expect(then).toHaveBeenCalledOnce();
  });

  it('keep the screen dark until they have come', async () => {
    play = await Play.open({ state: { position: { mapId: 'hearthmere', x: 20, y: 16, facing: 'down' } } });
    const unpack = window.createImageBitmap.bind(window);
    let arrive = (): void => undefined;
    const isHere = new Promise<void>((resolve) => {
      arrive = resolve;
    });
    vi.stubGlobal('createImageBitmap', async (file: Blob, how: ImageBitmapOptions) => {
      await isHere;
      return unpack(file, how);
    });
    const { content } = play.services;
    play.services.startFrom({
      state: { ...newGame(content, 7), position: { mapId: 'oasis', x: 5, y: 5, facing: 'down' } },
      seconds: 0,
      savedAt: 0,
    });
    const field = play.phaser.scene.getScene(SCENES.field);
    field.scene.restart();
    await play.frames(5);
    expect(field.cameras.main.visible).toBe(false);
    const { steps } = play.game.field.state;
    play.hold('right');
    await play.frames(20);
    play.letGo('right');
    expect(play.game.field.state.steps).toBe(steps);
    arrive();
    await play.until(() => field.cameras.main.visible);
    expect(missing(SCENES.field)).toEqual([]);
    expect(shown('props')).toEqual(['props/The Long Sand']);
  });

  it('that are broken do not stop the game, and can be tried again', async () => {
    play = await Play.open();
    const { pictures } = play.services.art;
    pictures.keep('broken', new ArrayBuffer(3));
    const then = vi.fn();
    pictures.prepare(['broken'], then);
    expect(then).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(then).toHaveBeenCalledOnce();
    });
    pictures.keep('broken', await (await fetch('/assets/title.png')).arrayBuffer());
    await pictures.show('broken');
    expect(play.phaser.textures.exists('broken')).toBe(true);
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
