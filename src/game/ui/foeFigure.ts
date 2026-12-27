import Phaser from 'phaser';

import type { FoeView } from '../presenters/battle';
import type { Look } from '../presenters/battleWords';
import { VIEW } from '../presenters/view';
import { Label } from './label';
import type { Pointing } from './menuList';
import { THEME } from './theme';

const { battle: LAYOUT, time: TIME } = THEME;
/** How much of the picture's width its shadow covers. */
const SHADOW_SHARE = 0.75;
/** Between the head and what floats above it. */
const HEAD_ROOM = 4;
/** From the feet, or from a window below, to the middle of what is written about the enemy. */
const WORDS_DROP = 8;
/** How far the plate behind these words reaches past them. */
const PLATE_EDGE = 3;
/** Room for the tallest mark above the head. */
const MARK_HEIGHT = 18;

/** One enemy on the battlefield, with everything that can happen to it. */
export class FoeFigure extends Phaser.GameObjects.Container {
  readonly #picture: Phaser.GameObjects.Image;
  readonly #cursor: Phaser.GameObjects.Image;
  readonly #warning: Phaser.GameObjects.Image;
  readonly #shield: Phaser.GameObjects.Image;
  readonly #ailments: Label;
  /** What lies behind these words, because the enemy itself may be pale. */
  readonly #plate: Phaser.GameObjects.Graphics;
  readonly #top: number;

  /** @param lowest Where the windows below the enemies begin. Words about this one stay above that. */
  constructor(
    scene: Phaser.Scene,
    x: number,
    index: number,
    enemyId: string,
    pointing: Pointing,
    lowest: number = VIEW.height,
  ) {
    super(scene, x, 0);
    this.#picture = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', `enemy/${enemyId}`);
    this.#picture.setOrigin(0.5, 1);
    const { width, height } = this.#picture;
    this.setY(Math.max(LAYOUT.floor, LAYOUT.ceiling + height));
    // What floats above the head must not end up behind the message.
    this.#top = Math.max(-height, LAYOUT.ceiling + MARK_HEIGHT - this.y);
    const above = (picture: string): Phaser.GameObjects.Image =>
      new Phaser.GameObjects.Image(scene, 0, this.#top - HEAD_ROOM, 'sprites', picture).setOrigin(0.5, 1);
    this.#cursor = above('ui/target');
    this.#warning = above('ui/warning').setX(Math.round(width / 3));
    this.#shield = above('ui/shield').setX(-Math.round(width / 3));
    const drop = Math.min(WORDS_DROP, lowest - WORDS_DROP - this.y);
    this.#ailments = new Label(scene, 0, drop, '', 'worse').setOrigin(0.5, 0.5);
    this.#plate = new Phaser.GameObjects.Graphics(scene, { x: 0, y: drop });
    const shadow = new Phaser.GameObjects.Image(scene, 0, -1, 'sprites', 'ui/foe-shadow');
    shadow.setAlpha(THEME.alpha.shadow).setDisplaySize(Math.round(width * SHADOW_SHARE), shadow.height);
    this.add([shadow, this.#picture, this.#plate, this.#ailments, this.#warning, this.#shield, this.#cursor]);

    this.#picture.setInteractive({ useHandCursor: true });
    this.#picture.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
      pointing.onPoint(index);
    });
    this.#picture.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      pointing.onTap(index);
    });
    scene.add.existing(this);
  }

  /** Where numbers about this enemy begin to float, on the screen. */
  get head(): { readonly x: number; readonly y: number } {
    return { x: this.x, y: this.y + this.#top / 2 };
  }

  /** Brings the picture in line with what is known about the enemy. */
  sync({ picture, isPreparing, isCovered, ailments, isStanding }: FoeView, isPicked: boolean): void {
    this.#picture.setFrame(`enemy/${picture}`);
    this.#cursor.setVisible(isPicked);
    this.#warning.setVisible(isPreparing && isStanding);
    this.#shield.setVisible(isCovered && isStanding);
    this.#name(ailments.join(' '));
  }

  /** Writes what is wrong with the enemy, with a dark plate behind it. */
  #name(ailments: string): void {
    if (ailments === this.#ailments.text) {
      return;
    }
    const { width, height } = this.#ailments.setText(ailments);
    const left = -Math.ceil(width / 2) - PLATE_EDGE;
    // The orders would hide the beginning. The words step aside, but not to somebody else.
    const hidden = LAYOUT.party.x - this.x - left;
    const aside = Math.max(0, Math.min(hidden, Math.floor(this.#picture.width / 2)));
    this.#ailments.setX(aside);
    this.#plate.setX(aside).clear();
    if (ailments !== '') {
      this.#plate
        .fillStyle(THEME.window.fill, THEME.alpha.veil)
        .fillRect(left, -Math.ceil(height / 2) - 2, width + PLATE_EDGE * 2, height + 1);
    }
  }

  /** Shows what happens to the enemy. */
  play({ kind }: Look, isGentle: boolean): void {
    const move = (config: Partial<Phaser.Types.Tweens.TweenBuilderConfig>): void => {
      this.scene.tweens.add({ targets: this.#picture, duration: TIME.look, ...config });
    };
    switch (kind) {
      case 'act':
      case 'warn':
        move({ y: LAYOUT.leap, yoyo: true });
        break;
      case 'hurt':
      case 'critical':
        if (!isGentle) {
          move({
            x: { from: -LAYOUT.shake, to: LAYOUT.shake },
            duration: TIME.look / 2,
            yoyo: true,
            repeat: 2,
            onComplete: () => {
              this.#picture.setX(0);
            },
          });
        }
        break;
      case 'fall':
        this.scene.tweens.add({ targets: this, alpha: 0, duration: TIME.look * 5 });
        break;
      default:
        // The words and the number say it all.
        break;
    }
  }
}
