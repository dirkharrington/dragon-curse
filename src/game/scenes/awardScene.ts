import Phaser from 'phaser';

import type { Point } from '../../core/world/direction';
import type { AwardSign } from '../presenters/awards';
import { AwardShow, LANDING } from '../presenters/awardShow';
import { wrap } from '../presenters/text';
import { spreadOut, VIEW } from '../presenters/view';
import type { Services } from '../services';
import { AwardFigure } from '../ui/awardShow';
import { Label } from '../ui/label';
import { isLit, THEME } from '../ui/theme';
import { SCENES } from './keys';

/** The frames of all awards are equally large. */
const FRAME = 'award/frame-none';

/** Awards that are worth stopping for. They lie over the map until somebody goes on. */
export class AwardScene extends Phaser.Scene {
  #sign!: AwardSign;
  #show!: AwardShow;
  #figure!: AwardFigure;
  #name!: Label;
  /** What there is to read below the name. */
  #lines: readonly Label[] = [];
  #more!: Phaser.GameObjects.Image;

  constructor(private readonly services: Services) {
    super(SCENES.award);
  }

  create(): void {
    const { awards, actions, motion, art } = this.services;
    const sign = awards.nextSign();
    if (sign === null) {
      throw new Error('There has to be an award to show');
    }
    this.#sign = sign;
    actions.stopRepeating();
    const { stage } = THEME.award;
    this.#darken(-stage.shake.by, stage.veil);

    const shown = sign.awards.slice(0, stage.perRow * stage.rows);
    const scale = shown.length === 1 ? stage.one : 1;
    this.#show = new AwardShow(shown.length, true, motion);
    const at = this.#places(shown.length, scale);
    this.#figure = new AwardFigure(this, this.#show, shown, { at, scale, fall: stage.fall }, true);
    const { back, pictures, front } = this.#figure;
    [back, ...pictures].forEach((part) => this.add.existing(part));
    this.#darken(stage.bandY, stage.band);
    this.#name = this.#write(stage.nameY, sign.name, 'accent', THEME.font.large);
    const about = wrap(sign.about, art.widths, stage.width);
    this.#lines = [
      ...about.map((line, index) => this.#write(stage.aboutY + index * THEME.font.lineHeight, line)),
      this.#write(stage.totalY, sign.total, 'quiet'),
    ];
    this.add.existing(front);
    const { right, bottom } = THEME.more;
    const { screen } = THEME.space;
    this.#more = this.add.image(VIEW.width - screen - right, VIEW.height - screen - bottom, 'sprites', 'ui/more');
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.services.tap();
    });
    this.services.announce(sign.words);
    this.#sync(0);
  }

  override update(time: number, delta: number): void {
    const { actions, awards } = this.services;
    for (const soundId of this.#show.pass(delta)) {
      this.services.playSound(soundId);
      // One after the other, they would shake the screen for a second and a half.
      if (soundId === LANDING && this.services.motion === 'full' && this.#sign.awards.length === 1) {
        const { by, ms } = THEME.award.stage.shake;
        this.cameras.main.shake(ms, by / VIEW.width, true);
      }
    }
    const isPressed = actions.isFresh('confirm') || actions.isFresh('cancel');
    if (isPressed && this.#show.press()) {
      awards.wasShown(this.#sign, this.#show.share);
      this.services.announce('');
      this.scene.resume(SCENES.field);
      this.scene.stop();
      return;
    }
    this.#sync(time);
  }

  #sync(time: number): void {
    this.#figure.draw();
    this.#name.setText(this.#show.written(this.#sign.name));
    const { isStanding } = this.#show;
    for (const line of this.#lines) {
      line.setVisible(isStanding);
    }
    this.#more.setVisible(isStanding && isLit(this.services.clock(time)));
  }

  /** The middles of so many pictures next to and below each other. */
  #places(count: number, scale: number): readonly Point[] {
    const { y, gap, perRow } = THEME.award.stage;
    const { width, height } = this.textures.getFrame('sprites', FRAME);
    const rows = Math.ceil(count / perRow);
    const inRow = Math.ceil(count / rows);
    return Array.from({ length: rows }, (_none, row) => {
      const middle = y + (row - (rows - 1) / 2) * (height + gap);
      const here = Math.min(inRow, count - row * inRow);
      return spreadOut(Array.from({ length: here }, () => width * scale), VIEW.width, gap).map((x) => ({ x, y: middle }));
    }).flat();
  }

  /** Lays something dark over everything from a line on, and a little further for when it shakes. */
  #darken(y: number, alpha: number): void {
    const { by } = THEME.award.stage.shake;
    this.add.graphics().fillStyle(THEME.window.shade, alpha).fillRect(-by, y, VIEW.width + by * 2, VIEW.height + by - y);
  }

  /** Puts a line in the middle, on whole pixels so that the letters stay sharp. */
  #write(y: number, text: string, tone?: ConstructorParameters<typeof Label>[4], size: number = THEME.font.size): Label {
    const label = new Label(this, 0, y, text, tone).setFontSize(size);
    return label.setX(Math.round((VIEW.width - label.width) / 2));
  }
}
