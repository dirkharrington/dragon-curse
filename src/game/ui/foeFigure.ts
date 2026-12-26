import Phaser from 'phaser';

import type { FoeView } from '../presenters/battle';
import type { Look } from '../presenters/battleWords';
import { Label } from './label';
import type { Pointing } from './menuList';
import { THEME } from './theme';

const { battle: LAYOUT, time: TIME } = THEME;
/** How much of the picture's width its shadow covers. */
const SHADOW_SHARE = 0.75;
/** Between the head and what floats above it. */
const HEAD_ROOM = 4;
/** Room for the tallest mark above the head. */
const MARK_HEIGHT = 18;

/** One enemy on the battlefield, with everything that can happen to it. */
export class FoeFigure extends Phaser.GameObjects.Container {
  readonly #picture: Phaser.GameObjects.Image;
  readonly #cursor: Phaser.GameObjects.Image;
  readonly #warning: Phaser.GameObjects.Image;
  readonly #shield: Phaser.GameObjects.Image;
  readonly #ailments: Label;
  readonly #top: number;

  constructor(scene: Phaser.Scene, x: number, index: number, enemyId: string, pointing: Pointing) {
    super(scene, x, 0);
    this.#picture = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', `enemy/${enemyId}`);
    this.#picture.setOrigin(0.5, 1);
    const { width, height } = this.#picture;
    this.setY(Math.max(LAYOUT.floor, LAYOUT.ceiling + height));
    // What floats above the head must not end up behind the message.
    this.#top = Math.max(-height, LAYOUT.ceiling + MARK_HEIGHT - this.y);
    const above = (picture: string): Phaser.GameObjects.Image =>
      new Phaser.GameObjects.Image(scene, 0, this.#top - HEAD_ROOM, 'sprites', picture).setOrigin(0.5, 1);
    this.#cursor = above('ui/more');
    this.#warning = above('ui/warning').setX(Math.round(width / 3));
    this.#shield = above('ui/shield').setX(-Math.round(width / 3));
    this.#ailments = new Label(scene, 0, HEAD_ROOM + 2, '', 'worse').setOrigin(0.5, 0);
    const shadow = new Phaser.GameObjects.Image(scene, 0, -1, 'sprites', 'ui/foe-shadow');
    shadow.setAlpha(THEME.alpha.shadow).setDisplaySize(Math.round(width * SHADOW_SHARE), shadow.height);
    this.add([shadow, this.#picture, this.#ailments, this.#warning, this.#shield, this.#cursor]);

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
    this.#ailments.setText(ailments.join(' '));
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
