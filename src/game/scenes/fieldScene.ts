import Phaser from 'phaser';

import type { GameState } from '../../core/state/state';
import { visibleProps } from '../../core/world/explore';
import type { WorldMap } from '../../core/world/map';
import {
  REST_MS,
  type BattleStart,
  type FieldModel,
  type FieldSignal,
  type Figure,
} from '../presenters/field';
import { battlePictures, COMMON, mapPictures, propPicture } from '../presenters/pictures';
import { encounterRate, lettersPerSecond } from '../presenters/settings';
import { planGround, type AnimatedTile } from '../presenters/tiles';
import { TILE_SIZE, VIEW } from '../presenters/view';
import type { AnyPageId, Services } from '../services';
import { PageBoard } from '../ui/pageBoard';
import { THEME } from '../ui/theme';
import { WeatherLayer } from '../ui/weatherLayer';
import { SCENES } from './keys';
import type { PageClosing, PageOpening } from './pageScene';

/** Characters stand a little above the lower edge of their square. */
const FOOT_LIFT = 2;
/** The speech bubble floats just above the head. */
const PROMPT_LIFT = 10;

interface Body {
  readonly sprite: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  /** What it looks like at the moment. */
  look: Pick<Figure, 'sprite' | 'facing' | 'frame'> | null;
  /** In which round it was last seen on the map. */
  round: number;
}

/** What draws the ground: the graphics card, or the processor where there is none. */
type Ground = Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer;

/** The world: draws the map and everyone on it, and passes the controls on. */
export class FieldScene extends Phaser.Scene {
  #model!: FieldModel;
  #hasRehearsed = false;
  #ground: Ground | null = null;
  /** The map that is drawn, and the point of the story at which its props are. */
  #map: WorldMap | null = null;
  #flags: GameState['flags'] | null = null;
  #animated: readonly AnimatedTile[] = [];
  /** Which picture of the water is on the map, or null if nobody has looked yet. */
  #moment: number | null = null;
  #props: Phaser.GameObjects.Image[] = [];
  #bodies = new Map<string, Body>();
  #round = 0;
  #prompt!: Phaser.GameObjects.Image;
  #weather!: WeatherLayer;
  /** The sheets with what only stands in this part of the world. */
  #sheets: readonly string[] = [];
  /** Whether a picture is still missing. Nothing moves until it is there. */
  #isWaiting = false;
  /** Whether another screen is about to lie over the map. It only comes with the next frame, and until then no key counts here. */
  #isLeaving = false;
  /** How often this screen has opened, closed or waited, so that nobody waits for an old one. */
  #waits = 0;

  constructor(private readonly services: Services) {
    super(SCENES.field);
  }

  create(): void {
    const { game } = this.services;
    if (game === null) {
      throw new Error('The field needs a game to be started first');
    }
    this.#model = game.field;
    this.#isLeaving = false;
    this.#ground = null;
    this.#map = null;
    this.#props = [];
    this.#bodies = new Map();
    this.#prompt = this.add
      .image(0, 0, 'sprites', 'ui/talk')
      .setOrigin(0.5, 1)
      .setDepth(THEME.depth.prompt)
      .setVisible(false);
    this.#weather = new WeatherLayer(this);
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      // A question is answered by tapping one of its answers.
      if (this.#model.dialogue.menu === null) {
        this.services.tap();
      }
    });
    this.scene.launch(SCENES.hud);
    this.events.on(Phaser.Scenes.Events.RESUME, this.#comeBack, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.#comeBack, this);
      this.#waits += 1;
    });
    this.#showMap(() => {
      this.#rehearse();
      this.cameras.main.fadeIn(THEME.time.fade * 2);
    });
  }

  /**
   * Builds the menu once while the screen is still dark. The first time takes a slow phone
   * much longer than any later one, and there nobody waits for it.
   */
  #rehearse(): void {
    if (!this.#hasRehearsed) {
      this.#hasRehearsed = true;
      const nothing = (): void => undefined;
      new PageBoard(this, this.services.art.widths, {
        onPoint: nothing,
        onTap: nothing,
        chartOf: () => [],
      })
        .show(this.services.makePage('menu').view)
        .destroy();
    }
  }

  override update(time: number, delta: number): void {
    if (this.#isWaiting || this.#isLeaving) {
      return;
    }
    const { actions, settings } = this.services;
    if (!this.#model.dialogue.isOpen) {
      // Held to walk, so it must not pick an answer when a question comes up.
      actions.stopRepeating();
    }
    const signals = this.#model.update(
      delta,
      {
        direction: actions.direction,
        pressed: actions.cursor,
        confirm: actions.isFresh('confirm'),
        cancel: actions.isFresh('cancel'),
        map: actions.isFresh('map'),
      },
      {
        lettersPerSecond: lettersPerSecond(settings.textSpeed),
        encounterRate: encounterRate(settings.encounters),
      },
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
      case 'menuOpened':
        this.services.playSound('confirm');
        this.#openPage(signal.page);
        break;
      case 'pageOpened':
        this.events.once(Phaser.Scenes.Events.RESUME, (_: unknown, closing?: PageClosing) => {
          const { map } = this.#model;
          this.#model.comeBack(closing?.events);
          if (this.#model.map !== map) {
            // One shrine has led to another.
            this.#showMap(() => {
              this.cameras.main.fadeIn(THEME.time.fade * 2);
            });
          }
        });
        if (signal.page === 'chapter' || signal.page === 'credits') {
          this.#fadeTo(SCENES[signal.page]);
        } else {
          this.#openPage(signal.page);
        }
        break;
      case 'battleOpened':
        this.#openBattle(signal.start);
        break;
      case 'musicChanged':
        this.services.playMusic(this.#model.music);
        break;
      case 'shook':
        if (!this.services.isGentle) {
          this.cameras.main.shake(signal.ms, THEME.battle.shake / VIEW.width / 2);
        }
        break;
      case 'flashed':
        if (!this.services.isGentle) {
          this.cameras.main.flash(signal.ms);
        }
        break;
      case 'rested':
        this.cameras.main.fadeOut(THEME.time.fade);
        this.time.delayedCall(REST_MS - THEME.time.fade, () => {
          this.cameras.main.fadeIn(THEME.time.fade);
        });
        break;
      case 'saveDue':
        this.services.autosave();
        break;
      case 'mapChanged': {
        const camera = this.cameras.main;
        // By the time the screen is dark, what stands behind the door is ready.
        this.services.art.pictures.prepare(mapPictures(this.#model.map));
        camera.fadeOut(THEME.time.fade);
        camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.#showMap(() => {
            camera.fadeIn(THEME.time.fade);
            this.#model.arrive();
          });
        });
        break;
      }
    }
  }

  /** Goes on after another screen has lain over the map. Most of the time, nothing has changed on it. */
  #comeBack(): void {
    this.#isLeaving = false;
    this.scene.wake(SCENES.hud);
    this.services.actions.stopRepeating();
    // A battle that was lost ends somewhere else, and one that was won may have changed something.
    this.#showMap();
  }

  #openPage(page: AnyPageId): void {
    this.#leaveFor(SCENES.page, { page, from: SCENES.field } satisfies PageOpening);
  }

  /** Lets awards that are worth stopping for lie over the map until somebody has seen them. */
  showAwards(): void {
    this.#leaveFor(SCENES.award);
  }

  /** Lets another screen lie over the map until it closes. */
  #leaveFor(key: string, data?: object): void {
    this.#isLeaving = true;
    this.scene.sleep(SCENES.hud);
    this.scene.pause();
    this.scene.launch(key, data);
  }

  /** Lets the map fade out before another screen, and in again after it. */
  #fadeTo(key: string): void {
    const camera = this.cameras.main;
    camera.fadeOut(THEME.time.chapter);
    this.time.delayedCall(THEME.time.chapter, () => {
      this.events.once(Phaser.Scenes.Events.RESUME, () => {
        camera.fadeIn(THEME.time.chapter);
      });
      this.#leaveFor(key);
    });
  }

  #openBattle(start: BattleStart): void {
    const camera = this.cameras.main;
    if (start.formation.rounds === undefined) {
      this.services.playMusic(null);
    }
    this.services.playSound('encounter');
    // By the time the screen is dark, they are ready.
    const { pictures } = this.services.art;
    const needed = battlePictures(this.services.content, start.formation);
    pictures.prepare(needed);
    if (!this.services.isGentle) {
      camera.flash(THEME.time.fade);
    }
    this.time.delayedCall(THEME.time.fade, () => {
      camera.fadeOut(THEME.time.fade);
    });
    this.time.delayedCall(THEME.time.fade * 2, () => {
      pictures.prepare(needed, () => {
        this.events.once(Phaser.Scenes.Events.RESUME, () => {
          camera.fadeIn(THEME.time.fade * 2);
        });
        this.#leaveFor(SCENES.battle, { start });
      });
    });
  }

  /**
   * Shows the map with everything and everybody on it. If a picture is still missing, the
   * screen stays dark until it has come.
   *
   * @param then What to do as soon as the map can be seen.
   */
  #showMap(then: () => void = () => undefined): void {
    const { pictures } = this.services.art;
    const camera = this.cameras.main;
    const needed = mapPictures(this.#model.map);
    this.#waits += 1;
    const wait = this.#waits;
    this.#isWaiting = true;
    pictures.prepare(needed, () => {
      if (wait !== this.#waits) {
        return;
      }
      this.#isWaiting = false;
      camera.setVisible(true);
      this.#drawMap();
      this.#syncBodies(0);
      this.#keepOnly(needed.map((name) => pictures.sheetOf(name)));
      then();
    });
    camera.setVisible(!this.#isWaiting);
  }

  /** Lets go of the sheets of another part of the world. A house without anything special in it changes nothing. */
  #keepOnly(needed: readonly string[]): void {
    const sheets = [...new Set(needed)].filter((name) => name !== COMMON);
    if (sheets.length > 0) {
      this.#sheets.filter((name) => !sheets.includes(name)).forEach((name) => {
        this.services.art.pictures.drop(name);
      });
      this.#sheets = sheets;
    }
  }

  /** Draws whatever is not on the screen yet: another map, or the same one at another point of the story. */
  #drawMap(): void {
    const { map, state } = this.#model;
    if (map !== this.#map) {
      this.#map = map;
      this.#drawGround(map);
      // Somebody with the same name may stand somewhere else here.
      this.#bodies.forEach((body, id) => {
        this.#removeBody(id, body);
      });
      this.#drawProps();
    } else if (state.flags !== this.#flags) {
      this.#drawProps();
    }
    this.services.playMusic(this.#model.music);
  }

  #drawGround(map: WorldMap): void {
    const { rows, animated } = planGround(map, this.services.art.sheet);
    this.#ground?.tilemap.destroy();
    const tilemap = this.make.tilemap({
      data: rows.map((row) => [...row]),
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tiles = tilemap.addTilesetImage('tiles') as Phaser.Tilemaps.Tileset;
    const canUseCard = this.game.renderer.type === Phaser.WEBGL;
    this.#ground = tilemap.createLayer(0, tiles, 0, 0, canUseCard);
    this.#ground.setDepth(THEME.depth.ground);
    this.#animated = animated;
    this.#moment = null;
  }

  #drawProps(): void {
    this.#props.forEach((image) => {
      image.destroy();
    });
    const { map, state } = this.#model;
    const { pictures } = this.services.art;
    this.#flags = state.flags;
    this.#props = visibleProps(map, state.flags).map((placed) => {
      const prop = this.services.content.props[placed.prop];
      const { width = 1, height = 1, flat = false } = prop ?? {};
      const bottom = (placed.y + height) * TILE_SIZE;
      const picture = propPicture(placed.prop);
      return this.add
        .image((placed.x + width / 2) * TILE_SIZE, bottom + (flat ? 0 : 1), pictures.sheetOf(picture), picture)
        .setOrigin(0.5, 1)
        .setDepth(flat ? THEME.depth.flat : bottom);
    });
  }

  #moveWater(time: number): void {
    const moment = Math.floor(time / THEME.time.water);
    const ground = this.#ground as Ground;
    if (moment === this.#moment || this.#animated.length === 0) {
      return;
    }
    this.#moment = moment;
    for (const { x, y, tiles } of this.#animated) {
      (ground.getTileAt(x, y) as Phaser.Tilemaps.Tile).index = tiles[moment % tiles.length] as number;
    }
    if (ground instanceof Phaser.Tilemaps.TilemapGPULayer) {
      ground.generateLayerDataTexture();
    }
  }

  #syncBodies(time: number): void {
    const { hero, followers, actors, listener, scroll } = this.#model;
    this.#round += 1;
    for (const actor of actors) {
      this.#place(actor, THEME.depth.person);
    }
    for (const follower of followers) {
      this.#place(follower, THEME.depth.follower);
    }
    this.#place(hero, THEME.depth.person);
    for (const [id, body] of this.#bodies) {
      if (body.round !== this.#round) {
        this.#removeBody(id, body);
      }
    }

    this.#prompt.setVisible(listener !== null);
    if (listener !== null) {
      const bob = Math.round(Math.sin(time / THEME.time.bob));
      this.#prompt.setPosition(listener.x + TILE_SIZE / 2, listener.y - PROMPT_LIFT + bob);
    }

    this.cameras.main.setScroll(scroll.x, scroll.y);
    this.#weather.show(this.#model.map.weather, this.services.isGentle ? 0 : time, scroll);
  }

  #place(figure: Figure, depth: number): void {
    const body = this.#bodies.get(figure.id) ?? this.#addBody(figure.id);
    const { sprite, facing, frame } = figure;
    const { look } = body;
    body.round = this.#round;
    if (look?.sprite !== sprite || look.facing !== facing || look.frame !== frame) {
      body.sprite.setFrame(`character/${sprite}/${facing}/${frame}`);
      body.look = figure;
    }
    const x = Math.round(figure.x) + TILE_SIZE / 2;
    const y = Math.round(figure.y) + TILE_SIZE;
    if (body.sprite.depth !== y + depth) {
      // Phaser sorts everything on the map again after this.
      body.sprite.setDepth(y + depth);
      body.shadow.setDepth(y + THEME.depth.shadow);
    }
    body.sprite.setPosition(x, y - FOOT_LIFT);
    body.shadow.setPosition(x, y - FOOT_LIFT).setVisible(figure.isAfloat !== true);
  }

  #addBody(id: string): Body {
    const body: Body = {
      shadow: this.add.image(0, 0, 'sprites', 'ui/shadow').setAlpha(THEME.alpha.shadow),
      sprite: this.add.image(0, 0, 'sprites', 'ui/shadow').setOrigin(0.5, 1),
      look: null,
      round: this.#round,
    };
    this.#bodies.set(id, body);
    return body;
  }

  #removeBody(id: string, { sprite, shadow }: Body): void {
    sprite.destroy();
    shadow.destroy();
    this.#bodies.delete(id);
  }
}
