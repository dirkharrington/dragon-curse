import Phaser from 'phaser';

import type { FrugalGame } from '../../src/game/ui/frugalGame';
import { readPixels } from './guard';

/**
 * How large the squares are whose brightness is measured. WCAG 2.3.1 only counts what is
 * larger than a quarter of 341 by 256 pixels. On a screen 1920 pixels wide, that is an area
 * of 29 by 29 dots of this game, so these squares are a little stricter.
 */
const SQUARE = 24;
/** From this difference on, light that comes and goes again is a flash, as WCAG counts. */
const STEP = 0.1;

/** How bright each value of a colour is, from 0 to 1. */
const LIGHT = Array.from({ length: 256 }, (_none, value) => {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
});

/** Follows how bright something is, and notes when it became bright and dark again. */
class Watch {
  /** When each flash was over. */
  readonly flashes: number[] = [];
  most = 0;
  #low = 1;
  #high = 0;
  #isBright = false;

  see(light: number, now: number): void {
    this.most = Math.max(this.most, light);
    if (this.#isBright) {
      this.#high = Math.max(this.#high, light);
      if (this.#high - light >= STEP) {
        this.flashes.push(now);
        this.#isBright = false;
        this.#low = light;
      }
      return;
    }
    this.#low = Math.min(this.#low, light);
    if (light - this.#low >= STEP) {
      this.#isBright = true;
      this.#high = light;
    }
  }

  /** The most flashes within one second. */
  get inASecond(): number {
    return Math.max(0, ...this.flashes.map((end) => this.flashes.filter((ms) => ms > end - 1000 && ms <= end).length));
  }
}

/** Measures how bright every picture is that the game draws, as a whole and in small squares. */
export class FlashMeter {
  /** The whole picture. */
  readonly whole = new Watch();
  readonly squares: readonly Watch[];
  pictures = 0;

  constructor(game: FrugalGame) {
    const { width, height } = game.scale;
    const [across, down] = [width / SQUARE, height / SQUARE];
    this.squares = Array.from({ length: across * down }, () => new Watch());
    game.events.on(Phaser.Core.Events.POST_RENDER, () => {
      const now = performance.now();
      const bytes = new Uint8Array(readPixels(game).buffer);
      const sums = new Float64Array(this.squares.length);
      for (let index = 0; index < width * height; index += 1) {
        const at = index * 4;
        const light =
          0.2126 * (LIGHT[bytes[at] as number] as number) +
          0.7152 * (LIGHT[bytes[at + 1] as number] as number) +
          0.0722 * (LIGHT[bytes[at + 2] as number] as number);
        const square = Math.floor(Math.floor(index / width) / SQUARE) * across + Math.floor((index % width) / SQUARE);
        sums[square] = (sums[square] as number) + light;
      }
      this.pictures += 1;
      this.squares.forEach((square, index) => {
        square.see((sums[index] as number) / SQUARE ** 2, now);
      });
      this.whole.see(sums.reduce((sum, light) => sum + light, 0) / (width * height), now);
    });
  }
}
