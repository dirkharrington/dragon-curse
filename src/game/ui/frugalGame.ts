import Phaser from 'phaser';

import { Changes } from './changes';

/** What the game tells instead of `POST_RENDER` in a frame in which the last picture stays. */
export const STILL = 'still';

const { POST_RENDER, POST_STEP, PRE_RENDER, PRE_STEP, STEP, VISIBLE } = Phaser.Core.Events;

/**
 * A game that thinks in every frame, but only draws if the picture has changed. The browser
 * goes on showing the last picture until there is a new one.
 *
 * WebKit is sometimes one picture behind. While something moves, nobody can tell, but the
 * very last picture would never be seen. So that one is drawn twice.
 */
export class FrugalGame extends Phaser.Game {
  readonly #changes = new Changes();
  #isOver = false;
  /** Whether the last picture was drawn because it is a new one. */
  #wasNew = false;

  constructor(config: Phaser.Types.Core.GameConfig) {
    super(config);
    const redraw = (): void => {
      this.redraw();
    };
    // Whenever the browser may have thrown the last picture away, there has to be a new one.
    this.events.on(VISIBLE, redraw);
    this.scale.on(Phaser.Scale.Events.RESIZE, redraw);
    this.events.once(Phaser.Core.Events.READY, () => {
      this.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, redraw);
    });
  }

  /** Asks for a new picture, for a reason that cannot be seen from the things in it. */
  redraw(): void {
    this.#changes.forget();
  }

  /** Ends the game before the next frame. */
  override destroy(removeCanvas: boolean, noReturn?: boolean): void {
    this.#isOver = true;
    super.destroy(removeCanvas, noReturn);
  }

  /** The same as in Phaser, up to the point where it draws. */
  override step(time: number, delta: number): void {
    if (this.#isOver || this.isPaused) {
      super.step(time, delta);
      return;
    }
    this.events.emit(PRE_STEP, time, delta);
    this.events.emit(STEP, time, delta);
    this.scene.update(time, delta);
    this.events.emit(POST_STEP, time, delta);
    const isNew = this.#changes.look(this.scene.scenes);
    if (isNew || this.#wasNew) {
      this.#wasNew = isNew;
      this.draw(time, delta);
    } else {
      // Otherwise the scenes would wait for the end of a picture that never comes.
      Object.assign(this.scene, { isProcessing: false });
      this.events.emit(STILL, time, delta);
    }
  }

  /** Draws all scenes, whether anything has changed or not. */
  draw(time: number, delta: number): void {
    const { renderer } = this;
    renderer.preRender();
    this.events.emit(PRE_RENDER, renderer, time, delta);
    this.scene.render(renderer);
    renderer.postRender();
    this.events.emit(POST_RENDER, renderer, time, delta);
  }
}
