import Phaser from 'phaser';

import { THEME } from './theme';

/** Which of the text colours to use. */
export type TextTone = keyof typeof THEME.text;

/** A line of text in the game's font. */
export class Label extends Phaser.GameObjects.BitmapText {
  constructor(scene: Phaser.Scene, x: number, y: number, text: string, tone: TextTone = 'normal') {
    super(scene, x, y, THEME.font.key, text, THEME.font.size);
    this.setTone(tone);
    scene.add.existing(this);
  }

  /** Changes the colour. */
  setTone(tone: TextTone): this {
    return this.setTint(THEME.text[tone]).setTintMode(Phaser.TintModes.FILL);
  }
}
