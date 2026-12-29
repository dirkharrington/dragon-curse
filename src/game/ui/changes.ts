import Phaser from 'phaser';

const { LOADING, SLEEPING } = Phaser.Scenes;

type Camera = Phaser.Cameras.Scene2D.Camera;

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

/**
 * Compares what is about to be drawn with the last picture. It looks at the things
 * themselves, so no screen has to say, or can forget to say, that it has changed something.
 *
 * While something moves in every frame, it stops at the first difference. What comes after
 * it has not been looked at then, so once everything stands still, it takes one more
 * picture until that is known again.
 */
export class Changes {
  /** Everything that made the last picture what it was, in the order in which it was looked at. */
  readonly #seen: unknown[] = [];
  #count = 0;
  #isNew = false;
  /** Whether something that was known has changed, now and in the frame before. */
  #isMoving = false;
  #wasMoving = false;

  /** Whether a picture of these scenes would look different from the one at the last call. */
  look(scenes: readonly Phaser.Scene[]): boolean {
    this.#count = 0;
    this.#isNew = false;
    this.#wasMoving = this.#isMoving;
    this.#isMoving = false;
    for (const { sys } of scenes) {
      const { status, visible } = sys.settings;
      if (!this.#isEnough && visible && status >= LOADING && status < SLEEPING) {
        // Phaser sorts them while it draws, but then it would be too late for this.
        sys.displayList.depthSort();
        for (const camera of sys.cameras.cameras) {
          this.#lookThrough(camera, sys.displayList.list as unknown as readonly Shown[]);
        }
      }
    }
    if (this.#count !== this.#seen.length) {
      this.#seen.length = this.#count;
      this.#isNew = true;
    }
    return this.#isNew;
  }

  /** Makes the next picture count as a new one, whatever it shows. */
  forget(): void {
    this.#seen.length = 0;
  }

  get #isEnough(): boolean {
    return this.#isMoving && this.#wasMoving;
  }

  /** Compares one thing with what was in its place last time. */
  #note(value: unknown): void {
    if (this.#count === this.#seen.length) {
      this.#seen.push(value);
      this.#isNew = true;
    } else if (this.#seen[this.#count] !== value) {
      this.#seen[this.#count] = value;
      this.#isNew = true;
      this.#isMoving = true;
    }
    this.#count += 1;
  }

  #lookThrough(camera: Camera, things: readonly Shown[]): void {
    this.#note(camera);
    this.#note(camera.visible);
    this.#note(camera.alpha);
    if (!camera.visible) {
      return;
    }
    this.#note(camera.x);
    this.#note(camera.y);
    this.#note(camera.width);
    this.#note(camera.height);
    this.#note(camera.scrollX);
    this.#note(camera.scrollY);
    this.#note(camera.zoomX);
    this.#note(camera.zoomY);
    // Phaser's types leave it out.
    this.#note((camera as Camera & { readonly rotation: number }).rotation);
    this.#note(camera.backgroundColor.color32);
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
    this.#note(thing.x);
    this.#note(thing.y);
    this.#note(thing.scaleX);
    this.#note(thing.scaleY);
    this.#note(thing.rotation);
    this.#note(thing.depth);
    this.#note(thing.alpha);
    this.#note(thing.blendMode);
    this.#note(thing.scrollFactorX);
    this.#note(thing.scrollFactorY);
    this.#isNew ||= Boolean(thing.filters);
    switch (thing.type) {
      case 'Container':
        this.#lookAtAll((thing as unknown as { readonly list: readonly Shown[] }).list, camera);
        break;
      case 'Graphics':
        (thing as unknown as Phaser.GameObjects.Graphics).commandBuffer.forEach(this.#note, this);
        break;
      case 'Image':
        this.#lookAtImage(thing as unknown as Phaser.GameObjects.Image);
        break;
      case 'BitmapText':
        this.#lookAtText(thing as unknown as Phaser.GameObjects.BitmapText);
        break;
      case 'TilemapLayer':
        this.#lookAtGround(thing as unknown as Phaser.Tilemaps.TilemapLayer, camera);
        break;
      case 'Zone':
        break;
      default:
        // Nobody has said here what shows of it, so it is better to draw it than to miss something.
        this.#isNew = true;
    }
  }

  #lookAtTint(thing: Phaser.GameObjects.Components.Tint): void {
    this.#note(thing.tintMode);
    this.#note(thing.tintTopLeft);
    this.#note(thing.tintTopRight);
    this.#note(thing.tintBottomLeft);
    this.#note(thing.tintBottomRight);
  }

  #lookAtImage(image: Phaser.GameObjects.Image): void {
    this.#note(image.frame);
    this.#note(image.originX);
    this.#note(image.originY);
    this.#note(image.flipX);
    this.#note(image.flipY);
    this.#lookAtTint(image);
    this.#isNew ||= image.isCropped;
  }

  #lookAtText(text: Phaser.GameObjects.BitmapText): void {
    this.#note(text.text);
    this.#note(text.font);
    this.#note(text.fontSize);
    this.#note(text.letterSpacing);
    this.#note(text.lineSpacing);
    this.#note(text.maxWidth);
    this.#note(text.align);
    this.#note(text.originX);
    this.#note(text.originY);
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
        this.#note(row[x]?.index);
      }
    }
  }
}
