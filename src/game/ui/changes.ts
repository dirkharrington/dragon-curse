import Phaser from 'phaser';

const { LOADING, SLEEPING } = Phaser.Scenes;

type Camera = Phaser.Cameras.Scene2D.Camera;

/** Stands for a square without a tile. */
const NONE = -1;

/** What shows of a thing on the screen. Not every kind of thing has everything. */
interface Shown {
  readonly type: string;
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotation: number;
  readonly depth: number;
  readonly alpha: number;
  readonly blendMode: Phaser.BlendModes | string | number;
  readonly scrollFactorX: number;
  readonly scrollFactorY: number;
  /** Null as long as nobody asks for any. */
  readonly filters: unknown;
}

const isDrawn = ({ sys }: Phaser.Scene): boolean => {
  const { status, visible } = sys.settings;
  return visible && status >= LOADING && status < SLEEPING;
};

/**
 * Compares what is about to be drawn with the last picture. It looks at the things
 * themselves, so no screen has to say, or can forget to say, that it has changed something.
 *
 * While something moves in every frame, it stops at the first difference. What comes after
 * it has not been looked at then, so once everything stands still, it takes one more
 * picture until that is known again. The same goes for the frame in which a screen opens or
 * closes: that is a new picture anyway, and there is enough to do.
 */
export class Changes {
  /**
   * Everything that made the last picture what it was, in the order in which it was looked
   * at. Numbers have a row of their own: anywhere else, the browser would have to make an
   * object of every one of them, in every frame.
   */
  readonly #things: unknown[] = [];
  #numbers = new Float64Array(1024);
  /** How much of both rows is known, and how far this look has come. */
  #knownThings = 0;
  #knownNumbers = 0;
  #thing = 0;
  #number = 0;
  #isNew = false;
  /** The scenes in the last picture. */
  #shown: readonly Phaser.Scene[] = [];
  /** Whether something that was known has changed, now and in the frame before. */
  #isMoving = false;
  #wasMoving = false;

  /** Whether a picture of these scenes would look different from the one at the last call. */
  look(scenes: readonly Phaser.Scene[]): boolean {
    this.#thing = 0;
    this.#number = 0;
    this.#isNew = false;
    this.#wasMoving = this.#isMoving;
    this.#isMoving = false;
    if (this.#haveOthersOpened(scenes)) {
      this.forget();
      return true;
    }
    for (const { sys } of this.#shown) {
      if (!this.#isEnough) {
        // Phaser sorts them while it draws, but then it would be too late for this.
        sys.displayList.depthSort();
        for (const camera of sys.cameras.cameras) {
          this.#lookThrough(camera, sys.displayList.list as unknown as readonly Shown[]);
        }
      }
    }
    this.#isNew ||= this.#thing !== this.#knownThings || this.#number !== this.#knownNumbers;
    this.#things.length = this.#thing;
    this.#knownThings = this.#thing;
    this.#knownNumbers = this.#number;
    return this.#isNew;
  }

  /** Makes the next picture count as a new one, whatever it shows. */
  forget(): void {
    this.#knownThings = 0;
    this.#knownNumbers = 0;
  }

  /** Whether other scenes will be drawn than last time, or in another order. */
  #haveOthersOpened(scenes: readonly Phaser.Scene[]): boolean {
    let count = 0;
    let isSame = true;
    for (const scene of scenes) {
      if (isDrawn(scene)) {
        isSame &&= scene === this.#shown[count];
        count += 1;
      }
    }
    if (isSame && count === this.#shown.length) {
      return false;
    }
    this.#shown = scenes.filter(isDrawn);
    return true;
  }

  get #isEnough(): boolean {
    return this.#isMoving && this.#wasMoving;
  }

  /** Compares one thing with what was in its place last time. */
  #note(value: unknown): void {
    if (this.#thing >= this.#knownThings || this.#things[this.#thing] !== value) {
      this.#isMoving ||= this.#thing < this.#knownThings;
      this.#isNew = true;
      this.#things[this.#thing] = value;
    }
    this.#thing += 1;
  }

  /** The same for a number. */
  #count(value: number): void {
    if (this.#number >= this.#knownNumbers || this.#numbers[this.#number] !== value) {
      this.#isMoving ||= this.#number < this.#knownNumbers;
      this.#isNew = true;
      if (this.#number === this.#numbers.length) {
        const longer = new Float64Array(this.#number * 2);
        longer.set(this.#numbers);
        this.#numbers = longer;
      }
      this.#numbers[this.#number] = value;
    }
    this.#number += 1;
  }

  #lookThrough(camera: Camera, things: readonly Shown[]): void {
    this.#note(camera);
    this.#note(camera.visible);
    this.#count(camera.alpha);
    if (!camera.visible) {
      return;
    }
    this.#count(camera.x);
    this.#count(camera.y);
    this.#count(camera.width);
    this.#count(camera.height);
    this.#count(camera.scrollX);
    this.#count(camera.scrollY);
    this.#count(camera.zoomX);
    this.#count(camera.zoomY);
    // Phaser's types leave it out.
    this.#count((camera as Camera & { readonly rotation: number }).rotation);
    this.#count(camera.backgroundColor.color32);
    // Once it has faded out, it stays dark until it fades in again.
    this.#note(camera.fadeEffect.isComplete && camera.fadeEffect.direction);
    this.#noteEffect(camera.fadeEffect);
    this.#noteEffect(camera.flashEffect);
    this.#noteEffect(camera.shakeEffect);
    this.#lookAtAll(things, camera);
  }

  /** While an effect runs, every picture is another one, and so is the first one after it. */
  #noteEffect({ isRunning }: { readonly isRunning: boolean }): void {
    this.#note(isRunning);
    this.#isNew ||= isRunning;
  }

  #lookAtAll(things: readonly Shown[], camera: Camera): void {
    for (const thing of things) {
      if (this.#isEnough) {
        return;
      }
      this.#note(thing);
      this.#note(thing.visible);
      if (thing.visible) {
        this.#lookAt(thing, camera);
      }
    }
  }

  #lookAt(thing: Shown, camera: Camera): void {
    this.#count(thing.x);
    this.#count(thing.y);
    if (thing.type === 'Zone') {
      // Nothing of it is drawn. It only has to be where the mouse looks for it.
      return;
    }
    this.#count(thing.scaleX);
    this.#count(thing.scaleY);
    this.#count(thing.rotation);
    this.#count(thing.depth);
    this.#count(thing.alpha);
    this.#note(thing.blendMode);
    this.#count(thing.scrollFactorX);
    this.#count(thing.scrollFactorY);
    this.#isNew ||= Boolean(thing.filters);
    switch (thing.type) {
      case 'Container':
        this.#lookAtAll((thing as unknown as { readonly list: readonly Shown[] }).list, camera);
        break;
      case 'Graphics':
        (thing as unknown as Phaser.GameObjects.Graphics).commandBuffer.forEach(this.#count, this);
        break;
      case 'Image':
        this.#lookAtImage(thing as unknown as Phaser.GameObjects.Image);
        break;
      case 'BitmapText':
        this.#lookAtText(thing as unknown as Phaser.GameObjects.BitmapText);
        break;
      case 'TilemapLayer':
      case 'TilemapGPULayer':
        this.#lookAtGround(thing as unknown as Phaser.Tilemaps.TilemapLayer, camera);
        break;
      default:
        // Nobody has said here what shows of it, so it is better to draw it than to miss something.
        this.#isNew = true;
    }
  }

  #lookAtTint(thing: Phaser.GameObjects.Components.Tint): void {
    this.#count(thing.tintMode);
    this.#count(thing.tintTopLeft);
    this.#count(thing.tintTopRight);
    this.#count(thing.tintBottomLeft);
    this.#count(thing.tintBottomRight);
  }

  #lookAtImage(image: Phaser.GameObjects.Image): void {
    this.#note(image.frame);
    this.#count(image.originX);
    this.#count(image.originY);
    this.#note(image.flipX);
    this.#note(image.flipY);
    this.#lookAtTint(image);
    this.#isNew ||= image.isCropped;
  }

  #lookAtText(text: Phaser.GameObjects.BitmapText): void {
    this.#note(text.text);
    this.#note(text.font);
    this.#count(text.fontSize);
    this.#count(text.letterSpacing);
    this.#count(text.lineSpacing);
    this.#count(text.maxWidth);
    this.#count(text.align);
    this.#count(text.originX);
    this.#count(text.originY);
    this.#lookAtTint(text);
  }

  /** Looks at the tiles in front of the camera only. A map can have thousands. */
  #lookAtGround({ layer }: Phaser.Tilemaps.TilemapLayer, camera: Camera): void {
    const { data, tileWidth, tileHeight } = layer;
    const bottom = Math.min(data.length, Math.ceil((camera.scrollY + camera.height) / tileHeight));
    for (let y = Math.max(0, Math.floor(camera.scrollY / tileHeight)); y < bottom; y += 1) {
      const row = data[y] as Phaser.Tilemaps.Tile[];
      const right = Math.min(row.length, Math.ceil((camera.scrollX + camera.width) / tileWidth));
      for (let x = Math.max(0, Math.floor(camera.scrollX / tileWidth)); x < right; x += 1) {
        this.#count(row[x]?.index ?? NONE);
      }
    }
  }
}
