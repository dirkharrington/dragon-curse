import Phaser from 'phaser';

import type { Point } from '../../core/world/direction';
import type { Weather } from '../../core/world/map';
import { moveFlakes, newFlakes } from '../presenters/weather';
import { THEME } from './theme';

/** Whatever falls from the sky, in front of everybody on the map. */
export class WeatherLayer extends Phaser.GameObjects.Graphics {
  readonly #flakes = newFlakes();

  constructor(scene: Phaser.Scene) {
    super(scene);
    this.setScrollFactor(0).setDepth(THEME.depth.weather);
    scene.add.existing(this);
  }

  /** Draws the sky at a moment, seen from where the camera is. */
  show(weather: Weather | null, ms: number, scroll: Point): void {
    this.clear();
    if (weather === null) {
      return;
    }
    const { colours, shade: dark, ...speed } = THEME.weather[weather];
    moveFlakes(this.#flakes, ms / 1000, speed, scroll);
    for (const { x, y, size, shade } of this.#flakes) {
      this.fillStyle(dark).fillRect(x + 1, y + 1, size, size);
      this.fillStyle(colours[Math.floor(shade * colours.length)] as number).fillRect(x, y, size, size);
    }
  }
}
