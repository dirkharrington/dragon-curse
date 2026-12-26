import Phaser from 'phaser';

import { visibleProps } from '../../core/world/explore';
import type { FieldModel, FieldSignal, Figure } from '../presenters/field';
import { lettersPerSecond } from '../presenters/settings';
import { planGround, type AnimatedTile } from '../presenters/tiles';
import { cameraScroll, TILE_SIZE } from '../presenters/view';
import type { Services } from '../services';
import { THEME } from '../ui/theme';
import { SCENES } from './keys';

const WATER_MS = 420;
/** Characters stand a little above the lower edge of their square. */
const FOOT_LIFT = 2;

interface Body {
  readonly sprite: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
}

/** The world: draws the map and everyone on it, and passes the controls on. */
export class FieldScene extends Phaser.Scene {
  #model!: FieldModel;
  #layer: Phaser.Tilemaps.TilemapLayer | null = null;
  #animated: readonly AnimatedTile[] = [];
  #props: Phaser.GameObjects.Image[] = [];
  #bodies = new Map<string, Body>();
  #prompt!: Phaser.GameObjects.Image;

  constructor(private readonly services: Services) {
    super(SCENES.field);
  }

  create(): void {
    const { field } = this.services;
    if (field === null) {
      throw new Error('The field needs a game to be started first');
    }
    this.#model = field;
    this.#layer = null;
    this.#props = [];
    this.#bodies = new Map();
    this.#prompt = this.add
      .image(0, 0, 'sprites', 'ui/talk')
      .setOrigin(0.5, 1)
      .setDepth(THEME.depth.prompt)
      .setVisible(false);
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      // A question is answered by tapping one of its answers.
      if (this.#model.dialogue.menu === null) {
        this.services.tap();
      }
    });
    this.scene.launch(SCENES.hud);
    this.#drawMap();
    this.#syncBodies(0);
    this.cameras.main.fadeIn(THEME.time.fade * 2);
  }

  override update(time: number, delta: number): void {
    const { actions, settings } = this.services;
    if (actions.isFresh('cancel') && this.#model.isFree) {
      this.services.playSound('confirm');
      this.scene.pause();
      this.scene.launch(SCENES.pause);
      return;
    }
    const signals = this.#model.update(
      delta,
      {
        direction: actions.direction,
        pressed: actions.cursor,
        confirm: actions.isFresh('confirm'),
      },
      lettersPerSecond(settings.textSpeed),
    );
    signals.forEach((signal) => {
      this.#handle(signal);
    });
    const now = this.services.clock(time);
    this.#moveWater(now);
    if (!this.#model.isTravelling) {
      this.#syncBodies(now);
    }
  }

  #handle(signal: FieldSignal): void {
    switch (signal.type) {
      case 'sound':
        this.services.playSound(signal.soundId);
        break;
      case 'propsChanged':
        this.#drawProps();
        break;
      case 'mapChanged': {
        const camera = this.cameras.main;
        camera.fadeOut(THEME.time.fade);
        camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.#drawMap();
          this.#syncBodies(0);
          camera.fadeIn(THEME.time.fade);
          this.#model.arrive();
        });
        break;
      }
    }
  }

  #drawMap(): void {
    const { map } = this.#model;
    const { rows, animated } = planGround(map, this.services.art.sheet);
    this.#layer?.tilemap.destroy();
    const tilemap = this.make.tilemap({
      data: rows.map((row) => [...row]),
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tiles = tilemap.addTilesetImage('tiles') as Phaser.Tilemaps.Tileset;
    this.#layer = tilemap.createLayer(0, tiles) as Phaser.Tilemaps.TilemapLayer;
    this.#layer.setDepth(THEME.depth.ground);
    this.#animated = animated;

    for (const { sprite, shadow } of this.#bodies.values()) {
      sprite.destroy();
      shadow.destroy();
    }
    this.#bodies.clear();
    this.#drawProps();
    this.services.playMusic(map.music);
  }

  #drawProps(): void {
    this.#props.forEach((image) => {
      image.destroy();
    });
    const { map, state } = this.#model;
    this.#props = visibleProps(map, state.flags).map((placed) => {
      const prop = this.services.content.props[placed.prop];
      const { width = 1, height = 1, flat = false } = prop ?? {};
      const bottom = (placed.y + height) * TILE_SIZE;
      return this.add
        .image((placed.x + width / 2) * TILE_SIZE, bottom + (flat ? 0 : 1), 'sprites', `prop/${placed.prop}`)
        .setOrigin(0.5, 1)
        .setDepth(flat ? THEME.depth.flat : bottom);
    });
  }

  #moveWater(time: number): void {
    const moment = Math.floor(time / WATER_MS);
    for (const { x, y, tiles } of this.#animated) {
      const tile = this.#layer?.getTileAt(x, y);
      if (tile !== undefined && tile !== null) {
        tile.index = tiles[moment % tiles.length] as number;
      }
    }
  }

  #syncBodies(time: number): void {
    const { hero, actors, listener, map } = this.#model;
    const present = new Set<string>();
    for (const figure of [...actors, hero]) {
      present.add(figure.id);
      this.#place(figure);
    }
    for (const [id, { sprite, shadow }] of this.#bodies) {
      if (!present.has(id)) {
        sprite.destroy();
        shadow.destroy();
        this.#bodies.delete(id);
      }
    }

    this.#prompt.setVisible(listener !== null);
    if (listener !== null) {
      const bob = Math.round(Math.sin(time / 220));
      this.#prompt.setPosition(listener.x + TILE_SIZE / 2, listener.y - 10 + bob);
    }

    const scroll = cameraScroll(
      { x: hero.x + TILE_SIZE / 2, y: hero.y + TILE_SIZE / 2 },
      { width: map.width * TILE_SIZE, height: map.height * TILE_SIZE },
    );
    this.cameras.main.setScroll(scroll.x, scroll.y);
  }

  #place(figure: Figure): void {
    const body = this.#bodies.get(figure.id) ?? this.#addBody(figure.id);
    const x = Math.round(figure.x) + TILE_SIZE / 2;
    const y = Math.round(figure.y) + TILE_SIZE;
    body.sprite
      .setFrame(`character/${figure.sprite}/${figure.facing}/${figure.frame}`)
      .setPosition(x, y - FOOT_LIFT)
      // In a doorway, the person stands in front of the house.
      .setDepth(y + 0.5);
    body.shadow.setPosition(x, y - FOOT_LIFT).setDepth(y + 0.4);
  }

  #addBody(id: string): Body {
    const body = {
      shadow: this.add.image(0, 0, 'sprites', 'ui/shadow').setAlpha(0.45),
      sprite: this.add.image(0, 0, 'sprites', 'ui/shadow').setOrigin(0.5, 1),
    };
    this.#bodies.set(id, body);
    return body;
  }
}
