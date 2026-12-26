import Phaser from 'phaser';

import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { Label } from '../ui/label';
import { isLit, THEME } from '../ui/theme';
import { SCENES } from './keys';

/** The card between two chapters: its number and its name, on an empty screen. */
export class ChapterScene extends Phaser.Scene {
  #more!: Phaser.GameObjects.Image;
  #isLeaving = false;

  constructor(private readonly services: Services) {
    super(SCENES.chapter);
  }

  create(): void {
    const { game, content } = this.services;
    if (game === null) {
      throw new Error('A chapter needs a game to be started first');
    }
    const { chapter } = game.field.state;
    const name = content.chapters[chapter] as string;
    const number = `Chapter ${chapter}`;
    this.#isLeaving = false;
    this.services.actions.stopRepeating();
    this.services.playMusic(null);

    this.add.graphics().fillStyle(THEME.window.shade).fillRect(0, 0, VIEW.width, VIEW.height);
    const { numberY, nameY } = THEME.chapter;
    this.#write(numberY, new Label(this, 0, 0, number, 'accent'));
    this.#write(nameY, new Label(this, 0, 0, name).setFontSize(THEME.font.large));
    const { right, bottom } = THEME.more;
    const { screen } = THEME.space;
    this.#more = this.add.image(
      VIEW.width - screen - right,
      VIEW.height - screen - bottom,
      'sprites',
      'ui/more',
    );

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.services.tap();
    });
    this.cameras.main.fadeIn(THEME.time.chapter);
    this.services.announce(`${number}. ${name}.`);
  }

  override update(time: number): void {
    const { actions } = this.services;
    this.#more.setVisible(isLit(this.services.clock(time)));
    if (!this.#isLeaving && (actions.isFresh('confirm') || actions.isFresh('cancel'))) {
      this.#isLeaving = true;
      this.services.announce('');
      this.cameras.main.fadeOut(THEME.time.chapter);
      this.time.delayedCall(THEME.time.chapter, () => {
        this.scene.resume(SCENES.field);
        this.scene.stop();
      });
    }
  }

  /** Puts a line in the middle, on whole pixels so that the letters stay sharp. */
  #write(y: number, label: Label): void {
    label.setPosition(Math.round((VIEW.width - label.width) / 2), y);
  }
}
