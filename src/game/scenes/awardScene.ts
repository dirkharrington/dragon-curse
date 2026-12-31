import Phaser from 'phaser';

import type { AwardSign } from '../presenters/awards';
import { AwardShow, LANDING } from '../presenters/awardShow';
import { wrap } from '../presenters/text';
import { inRows, VIEW } from '../presenters/view';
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
  /** What makes the map dark, and what makes it darker still behind the words. */
  #veil!: Phaser.GameObjects.Graphics;
  #band: readonly Phaser.GameObjects.Graphics[] = [];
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
    this.#veil = this.#darken(-stage.shake.by, stage.veil);

    const { width: side } = this.textures.getFrame('sprites', FRAME);
    const rows = sign.awards.length > stage.few.perRow ? stage.many : stage.few;
    const at = inRows(sign.awards.length, side * rows.scale, rows);
    this.#show = new AwardShow(at.length, true, motion);
    this.#figure = new AwardFigure(this, this.#show, sign.awards, { at, scale: rows.scale, fall: stage.fall }, true);
    const { back, pictures, front } = this.#figure;
    this.add.existing(back);
    this.#band = stage.band.map((alpha, step) => {
      const isLast = step === stage.band.length - 1;
      return this.#darken(stage.bandY + step * stage.bandStep, alpha, isLast ? undefined : stage.bandStep);
    });
    [...pictures, front].forEach((part) => this.add.existing(part));
    this.#name = this.#write(stage.nameY, sign.name, 'accent', THEME.font.large);
    const about = wrap(sign.about, art.widths, stage.width);
    this.#lines = [
      ...about.map((line, index) => this.#write(stage.aboutY + index * THEME.font.lineHeight, line)),
      this.#write(stage.totalY, sign.total, 'quiet'),
    ];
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
      if (soundId === LANDING && this.#show.isHeavy) {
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
    const { veil, rays } = this.#show.look;
    this.#figure.draw();
    this.#veil.setAlpha(veil);
    for (const step of this.#band) {
      step.setAlpha(rays);
    }
    this.#name.setText(this.#show.written(this.#sign.name));
    const { isStanding } = this.#show;
    for (const line of this.#lines) {
      line.setVisible(isStanding);
    }
    this.#more.setVisible(isStanding && isLit(this.services.clock(time)));
  }

  /** Lays something dark over everything from a line on, and a little further for when it shakes. */
  #darken(y: number, alpha: number, height?: number): Phaser.GameObjects.Graphics {
    const { by } = THEME.award.stage.shake;
    const down = height ?? VIEW.height + by - y;
    return this.add.graphics().fillStyle(THEME.window.shade, alpha).fillRect(-by, y, VIEW.width + by * 2, down);
  }

  /** Puts a line in the middle, on whole pixels so that the letters stay sharp. */
  #write(y: number, text: string, tone?: ConstructorParameters<typeof Label>[4], size: number = THEME.font.size): Label {
    const label = new Label(this, 0, y, text, tone).setFontSize(size);
    return label.setX(Math.round((VIEW.width - label.width) / 2));
  }
}
