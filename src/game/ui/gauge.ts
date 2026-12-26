import Phaser from 'phaser';

import { THEME } from './theme';

/** Below these shares, health changes its colour. */
const ENOUGH = 0.5;
const LITTLE = 0.25;

/** A thin bar that shows how much is left of something. */
export class Gauge extends Phaser.GameObjects.Graphics {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly length: number,
    private readonly kind: 'hp' | 'mp',
  ) {
    super(scene, { x, y });
  }

  /** Shows a share between 0 and 1. A little is never shown as nothing. */
  show(share: number): this {
    const { height, back, hp, mp } = THEME.gauge;
    const [plenty, some, hardlyAny] = hp;
    const colour =
      this.kind === 'mp' ? mp : share > ENOUGH ? plenty : share > LITTLE ? some : hardlyAny;
    const filled = share <= 0 ? 0 : Math.max(1, Math.round(this.length * share));
    this.clear()
      .fillStyle(back)
      .fillRect(-1, -1, this.length + 2, height + 2)
      .fillStyle(colour)
      .fillRect(0, 0, filled, height);
    return this;
  }
}
