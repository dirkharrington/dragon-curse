import Phaser from 'phaser';

import { STILL, type FrugalGame } from '../../src/game/ui/frugalGame';

/**
 * Makes sure that a picture is only left out if it would have been the same. In every frame
 * that the game skips, it has it drawn all the same, and compares every pixel.
 */
export class PixelGuard {
  /** Where a skipped picture would have been another one. */
  readonly missed: string[] = [];
  /** How many skipped pictures were compared. */
  compared = 0;
  #last = new Uint32Array(0);
  #isExtra = false;

  constructor(game: FrugalGame, where: () => string) {
    game.events.on(Phaser.Core.Events.POST_RENDER, () => {
      const next = this.#read(game);
      if (this.#isExtra) {
        this.#compare(next, game.scale.width, where());
      }
      this.#last = next;
    });
    game.events.on(STILL, (time: number, delta: number) => {
      this.#isExtra = true;
      game.draw(time, delta);
      this.#isExtra = false;
    });
  }

  #read({ renderer }: FrugalGame): Uint32Array<ArrayBuffer> {
    const { gl, width, height } = renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    const pixels = new Uint32Array(width * height);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixels.buffer));
    return pixels;
  }

  #compare(next: Uint32Array, width: number, where: string): void {
    this.compared += 1;
    const at = next.findIndex((pixel, index) => pixel !== this.#last[index]);
    if (at >= 0) {
      const height = next.length / width;
      this.missed.push(`${where}: ${at % width}, ${height - 1 - Math.floor(at / width)}`);
    }
  }
}
