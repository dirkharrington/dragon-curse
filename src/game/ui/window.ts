import Phaser from 'phaser';

import type { Size } from '../presenters/view';
import { THEME } from './theme';

/** The panel behind every menu and message. Its corners are cut by one pixel. */
export class Window extends Phaser.GameObjects.Container {
  readonly #frame: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number, size: Size) {
    super(scene, x, y);
    this.#frame = new Phaser.GameObjects.Graphics(scene);
    this.add(this.#frame);
    this.resize(size);
    scene.add.existing(this);
  }

  /** Draws the panel again at another size. */
  resize({ width, height }: Size): this {
    const { fill, shade, border, borderShade } = THEME.window;
    this.setSize(width, height);
    const rect = (colour: number, x: number, y: number, w: number, h: number): void => {
      this.#frame.fillStyle(colour).fillRect(x, y, w, h);
    };
    this.#frame.clear();
    rect(shade, 1, 0, width - 2, height);
    rect(shade, 0, 1, width, height - 2);
    rect(borderShade, 2, 1, width - 4, height - 2);
    rect(borderShade, 1, 2, width - 2, height - 4);
    rect(border, 2, 1, width - 4, height - 3);
    rect(border, 1, 2, width - 3, height - 4);
    rect(shade, 2, 2, width - 4, height - 4);
    rect(fill, 3, 3, width - 6, height - 6);
    return this;
  }
}
