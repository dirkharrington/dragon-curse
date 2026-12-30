import Phaser from 'phaser';

import type { FrugalGame } from './frugalGame';

/** Where each of several pictures is in one file: its first byte, and the one after its last. */
export type Places = Readonly<Record<string, readonly [start: number, end: number]>>;

/** What lies where on some sheets: from the left, from the top, its width and its height. */
export type Sheets = Readonly<
  Record<string, Readonly<Record<string, readonly [x: number, y: number, width: number, height: number]>>>
>;

/** Not a power of two, because Phaser would let the picture repeat itself then. */
const EMPTY_SIDE = 3;

const PNG = 'image/png';
/** What Phaser calls a picture that is not part of a bigger one. */
const WHOLE = '__BASE';

const nothing = (): void => undefined;

/**
 * All pictures of the game. The files stay packed, and a picture is only unpacked to go
 * into the graphics memory. That happens outside the main thread, so the game goes on
 * meanwhile.
 */
export class Pictures {
  readonly #files = new Map<string, Blob>();
  readonly #sheets = new Map<string, Sheets[string]>();
  /** On which sheet each picture lies that does not have a file of its own. */
  readonly #homes = new Map<string, string>();
  /** What is in the graphics memory, or on its way there. */
  readonly #shown = new Map<string, Promise<void>>();

  constructor(private readonly game: FrugalGame) {
    // Phones take the graphics memory away from pages that nobody looks at.
    game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, () => {
      void this.#showAgain();
    });
  }

  /** Keeps a packed picture. */
  keep(name: string, file: ArrayBuffer): void {
    this.#files.set(name, new Blob([file], { type: PNG }));
  }

  /** Keeps several packed pictures that came in one file. Fails if the end of it is missing. */
  keepAll(file: ArrayBuffer, places: Places): void {
    const whole = new Blob([file]);
    for (const [name, [start, end]] of Object.entries(places)) {
      if (end > whole.size) {
        throw new Error(`Only a part of "${name}" has arrived`);
      }
      this.#files.set(name, whole.slice(start, end, PNG));
    }
  }

  /** Tells which of the kept pictures are sheets, and what is on them. */
  divide(sheets: Sheets): void {
    for (const [sheet, frames] of Object.entries(sheets)) {
      this.#sheets.set(sheet, frames);
      for (const name of Object.keys(frames)) {
        this.#homes.set(name, sheet);
      }
    }
  }

  /** The sheet that a picture is on, or its own name if it stands alone. */
  sheetOf(name: string): string {
    return this.#homes.get(name) ?? name;
  }

  /** Makes a picture ready to be drawn, under its own name. Fails if the file is broken. */
  show(name: string): Promise<void> {
    const known = this.#shown.get(name);
    if (known !== undefined) {
      return known;
    }
    const isWanted = (): boolean => this.#shown.get(name) === showing;
    const showing = this.#unpack(name).then(
      (picture) => {
        // It may have been dropped on the way here, and even been asked for once more.
        if (isWanted()) {
          this.#add(name, picture);
        }
      },
      (problem: unknown) => {
        if (isWanted()) {
          // Whoever asks again gets another try.
          this.#shown.delete(name);
        }
        throw problem;
      },
    );
    this.#shown.set(name, showing);
    return showing;
  }

  /**
   * Makes several pictures ready, with the sheets that they are on, and then does something.
   * That happens at once if they are all there already. If one of them is broken, the game
   * goes on without it.
   */
  prepare(names: readonly string[], then: () => void = nothing): void {
    const wanted = [...new Set(names.map((name) => this.sheetOf(name)))];
    const showing = wanted.map((name) => this.show(name));
    // Waiting takes a moment, even for something that has already happened.
    if (wanted.every((name) => this.game.textures.exists(name))) {
      then();
    } else {
      void Promise.allSettled(showing).then(then);
    }
  }

  /** Takes a picture out of the graphics memory. Nothing may draw it any more. */
  drop(name: string): void {
    this.#shown.delete(name);
    if (this.game.textures.exists(name)) {
      this.game.textures.remove(name);
    }
  }

  #add(name: string, picture: ImageBitmap | HTMLImageElement): void {
    const empty = document.createElement('canvas');
    empty.width = EMPTY_SIDE;
    empty.height = EMPTY_SIDE;
    // Given the picture right away, Phaser would send it to the graphics memory twice.
    const texture = this.game.textures.create(name, empty) as Phaser.Textures.Texture;
    this.#fill(texture, picture);
    const { width, height } = texture.source[0] as Phaser.Textures.TextureSource;
    texture.add(WHOLE, 0, 0, 0, width, height);
    for (const [part, place] of Object.entries(this.#sheets.get(name) ?? {})) {
      texture.add(part, 0, ...place);
    }
  }

  /** The graphics memory has come back empty. */
  async #showAgain(): Promise<void> {
    await Promise.all(
      Array.from(this.#shown, async ([name, showing]) => {
        await showing;
        const picture = await this.#unpack(name);
        if (this.game.textures.exists(name)) {
          this.#fill(this.game.textures.get(name), picture);
        }
      }),
    );
  }

  get #hasCard(): boolean {
    return this.game.renderer.type === Phaser.WEBGL;
  }

  #fill(texture: Phaser.Textures.Texture, picture: ImageBitmap | HTMLImageElement): void {
    const source = texture.source[0] as Phaser.Textures.TextureSource;
    source.updateSource(picture as HTMLImageElement);
    if (this.#hasCard && 'close' in picture) {
      // The graphics memory has it now, so nobody needs it a second time.
      Object.assign(source.glTexture as object, { pixels: null });
      picture.close();
    }
    this.game.redraw();
  }

  async #unpack(name: string): Promise<ImageBitmap | HTMLImageElement> {
    const file = this.#files.get(name);
    if (file === undefined) {
      throw new Error(`There is no picture called "${name}"`);
    }
    try {
      return await createImageBitmap(file, {
        // The way graphics cards want them. Phaser does the same with other pictures.
        imageOrientation: this.#hasCard ? 'flipY' : 'none',
        premultiplyAlpha: 'premultiply',
      });
    } catch {
      // Older browsers can only do it the old way.
      const image = new Image();
      image.src = URL.createObjectURL(file);
      await image.decode();
      URL.revokeObjectURL(image.src);
      return image;
    }
  }
}
