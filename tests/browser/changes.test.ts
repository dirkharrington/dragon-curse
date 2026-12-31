import Phaser from 'phaser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FrugalGame, STILL } from '../../src/game/ui/frugalGame';

const SIZE = 32;

/** One of everything that the game draws with. */
class Stage extends Phaser.Scene {
  image!: Phaser.GameObjects.Image;
  lines!: Phaser.GameObjects.Graphics;
  text!: Phaser.GameObjects.BitmapText;
  box!: Phaser.GameObjects.Container;
  inside!: Phaser.GameObjects.Image;
  ground!: Phaser.Tilemaps.TilemapLayer;

  preload(): void {
    this.load.image('sprites', '/assets/sprites.png');
    this.load.image('tiles', '/assets/tiles.png');
    this.load.bitmapFont('font', '/assets/font.png', '/assets/font.xml');
  }

  create(): void {
    this.textures.get('sprites').add('ui/shadow', 0, 0, 0, 10, 4);
    this.textures.get('sprites').add('ui/cursor', 0, 0, 8, 6, 8);
    const tilemap = this.make.tilemap({ data: [[1, 2, 3, 4], [5, 6, 7, 8], [1, 1, 1, 1], [2, 2, 2, 9]], tileWidth: 16, tileHeight: 16 });
    this.ground = tilemap.createLayer(0, tilemap.addTilesetImage('tiles') as Phaser.Tilemaps.Tileset) as Phaser.Tilemaps.TilemapLayer;
    this.image = this.add.image(8, 8, 'sprites', 'ui/shadow');
    this.lines = this.add.graphics().clear().fillStyle(0xff0000).fillRect(1, 1, 4, 4);
    this.text = this.add.bitmapText(2, 2, 'font', 'Hi');
    this.inside = this.make.image({ x: 1, y: 1, key: 'sprites', frame: 'ui/shadow' }, false);
    this.box = this.add.container(4, 4, [this.inside]);
  }
}

let game: FrugalGame;
let stage: Stage;
const count = { drawn: 0, still: 0 };

const tileAt = (x: number, y: number): Phaser.Tilemaps.Tile => stage.ground.getTileAt(x, y) as Phaser.Tilemaps.Tile;

const frames = async (goal: number): Promise<void> => {
  const { frame } = game.loop;
  while (game.loop.frame < frame + goal) {
    await new Promise(requestAnimationFrame);
  }
};

/** How many pictures are drawn in the frames after something has been done. */
const drawnAfter = async (change: () => void): Promise<number> => {
  await frames(3);
  count.drawn = 0;
  change();
  await frames(6);
  return count.drawn;
};

beforeEach(async () => {
  stage = new Stage('stage');
  game = new FrugalGame({
    type: Phaser.AUTO,
    banner: false,
    width: SIZE,
    height: SIZE,
    audio: { noAudio: true },
    scene: [stage],
  });
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    count.drawn += 1;
  });
  game.events.on(STILL, () => {
    count.still += 1;
  });
  while (!game.scene.isActive('stage')) {
    await new Promise(requestAnimationFrame);
  }
});

afterEach(async () => {
  game.destroy(true);
  await new Promise((resolve) => setTimeout(resolve, 50));
});

describe('a game that draws only what changes', () => {
  it('draws nothing while nothing changes, and goes on thinking', async () => {
    expect(await drawnAfter(() => undefined)).toBe(0);
    const { still } = count;
    const { frame } = game.loop;
    await frames(5);
    expect(count.still - still).toBe(game.loop.frame - frame);
    expect(game.scene.isProcessing).toBe(false);
  });

  it.each<[what: string, change: () => void]>([
    ['a picture that moves', () => stage.image.setX(9)],
    ['a picture that moves by half a pixel', () => stage.image.setY(8.5)],
    ['another picture', () => stage.image.setFrame('ui/cursor')],
    ['a mirrored picture', () => stage.image.setFlipX(true)],
    ['an upside-down picture', () => stage.image.setFlipY(true)],
    ['a tint', () => stage.image.setTint(0xff00ff)],
    ['a tint that fills', () => stage.image.setTintMode(Phaser.TintModes.FILL)],
    ['a tint in one corner', () => stage.image.setTint(0xffffff, 0xffffff, 0xffffff, 0xff0000)],
    ['how clear it is', () => stage.image.setAlpha(0.5)],
    ['how large it is', () => stage.image.setScale(1, 2)],
    ['how wide it is', () => stage.image.setScale(2, 1)],
    ['where it is held', () => stage.image.setOrigin(0, 0.5)],
    ['how high it is held', () => stage.image.setOrigin(0.5, 0)],
    ['which way it is turned', () => stage.image.setAngle(45)],
    ['what lies in front', () => stage.image.setDepth(7)],
    ['how it mixes', () => stage.image.setBlendMode(Phaser.BlendModes.ADD)],
    ['how it moves with the map', () => stage.image.setScrollFactor(0, 1)],
    ['how it moves up with the map', () => stage.image.setScrollFactor(1, 0)],
    ['something that vanishes', () => stage.image.setVisible(false)],
    ['something that is taken away', () => { stage.image.destroy(); }],
    ['something new', () => stage.add.image(3, 3, 'sprites', 'ui/shadow')],
    ['something new that can only be clicked', () => stage.add.zone(3, 3, 4, 4)],
    ['another line', () => stage.lines.fillRect(9, 9, 2, 2)],
    ['the same line elsewhere', () => stage.lines.clear().fillStyle(0xff0000).fillRect(1, 2, 4, 4)],
    ['another word', () => stage.text.setText('Ho')],
    ['a larger word', () => stage.text.setFontSize(20)],
    ['a wider word', () => stage.text.setLetterSpacing(2)],
    ['a word that has to break', () => stage.text.setMaxWidth(3)],
    ['words in the middle', () => stage.text.setText('Hi\nyou').setCenterAlign()],
    ['lines further apart', () => stage.text.setLineSpacing(3)],
    ['something inside something else', () => stage.inside.setX(2)],
    ['something that comes into something else', () => stage.box.add(stage.image)],
    ['a tile', () => { tileAt(1, 1).index = 3; }],
    ['the way the camera looks', () => { stage.cameras.main.setScroll(1, 0); }],
    ['the way the camera looks up', () => { stage.cameras.main.setScroll(0, 1); }],
    ['how near the camera is', () => stage.cameras.main.setZoom(2)],
    ['how the camera is turned', () => stage.cameras.main.setAngle(90)],
    ['where the camera shows', () => stage.cameras.main.setPosition(1, 1)],
    ['how much the camera shows', () => stage.cameras.main.setSize(20, 20)],
    ['how clear the camera is', () => stage.cameras.main.setAlpha(0.5)],
    ['a camera that is switched off', () => stage.cameras.main.setVisible(false)],
    ['what is behind everything', () => stage.cameras.main.setBackgroundColor(0x00ff00)],
    ['another camera', () => stage.cameras.add(0, 0, 8, 8)],
    ['a scene that vanishes', () => stage.scene.setVisible(false)],
    ['a scene that sleeps', () => stage.scene.sleep()],
    ['another size', () => game.scale.setZoom(2)],
    ['coming back to the page', () => game.events.emit(Phaser.Core.Events.VISIBLE)],
    ['pictures that were lost', () => game.renderer.emit(Phaser.Renderer.Events.RESTORE_WEBGL)],
  ])('shows %s, and draws that twice for browsers that are one picture behind', async (_what, change) => {
    expect(await drawnAfter(change)).toBe(2);
  });

  it('does not draw again for what nobody can see', async () => {
    stage.image.setVisible(false);
    expect(await drawnAfter(() => stage.image.setX(20))).toBe(0);
    expect(await drawnAfter(() => { tileAt(3, 3).index = 1; })).toBe(0);
    expect(await drawnAfter(() => stage.image.setX(21).setVisible(true))).toBe(2);
    expect(await drawnAfter(() => stage.lines.clear().fillStyle(0xff0000).fillRect(1, 1, 4, 4))).toBe(0);
  });

  it('draws every frame while the camera fades, shakes or flashes, and rests after it', async () => {
    const { main } = stage.cameras;
    for (const effect of [() => main.fadeOut(60), () => main.fadeIn(60), () => main.shake(60), () => main.flash(60)]) {
      expect(await drawnAfter(effect)).toBeGreaterThan(2);
      await frames(12);
      expect(await drawnAfter(() => undefined)).toBe(0);
    }
  });

  it('draws at most two pictures too many after something has moved for a while', async () => {
    let steps = 0;
    const walk = (): void => {
      steps += 1;
      stage.cameras.main.setScroll(steps, 0);
    };
    game.events.on(Phaser.Core.Events.STEP, walk);
    expect(await drawnAfter(() => undefined)).toBeGreaterThanOrEqual(6);
    game.events.off(Phaser.Core.Events.STEP, walk);
    count.drawn = 0;
    await frames(6);
    expect(count.drawn).toBeLessThanOrEqual(2);
    expect(await drawnAfter(() => stage.image.setX(3))).toBe(2);
    expect(await drawnAfter(() => undefined)).toBe(0);
  });

  it('draws every frame if there is something it does not know', async () => {
    stage.add.text(0, 0, 'Hi');
    expect(await drawnAfter(() => undefined)).toBeGreaterThanOrEqual(6);
    stage.scene.restart();
    await frames(3);
    stage.image.setCrop(0, 0, 2, 2);
    expect(await drawnAfter(() => undefined)).toBeGreaterThanOrEqual(6);
  });

  it('stands still while it is paused', async () => {
    game.pause();
    count.drawn = 0;
    await frames(3);
    expect(await drawnAfter(() => stage.image.setX(12))).toBe(0);
    game.resume();
    await frames(3);
    expect(count.drawn).toBe(2);
  });
});
