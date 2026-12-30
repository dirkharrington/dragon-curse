import Phaser from 'phaser';

import type { GameContent } from '../../content/types';
import type { DotSheet } from '../presenters/chart';
import type { FontWidths } from '../presenters/text';
import type { TileSheet } from '../presenters/tiles';
import type { ArtInfo } from '../services';
import type { Pictures, Places } from '../ui/pictures';
import { SCENES } from './keys';

/** The pictures that are ready all the time. */
const IMAGES = ['tiles', 'sprites', 'title', 'title-free'] as const;
/** The other pictures, all in one file. */
const BACKDROPS = 'backdrops';
const TEXTS = { frames: 'sprites', places: BACKDROPS, sheet: 'tiles', widths: 'font-widths', dots: 'dots' } as const;

/** Loads the pictures and the story. The other screens are made once both are there. */
export class BootScene extends Phaser.Scene {
  #content!: Promise<GameContent>;

  constructor(
    private readonly folder: string,
    private readonly openPictures: () => Pictures,
    private readonly loadContent: () => Promise<GameContent>,
    private readonly onLoaded: (art: ArtInfo, content: GameContent) => void,
    private readonly onBroken: () => void,
  ) {
    super(SCENES.boot);
  }

  preload(): void {
    this.#content = this.loadContent();
    // Should it fail, that is told below, where somebody waits for it.
    this.#content.catch(() => undefined);
    this.load.setPath(this.folder);
    for (const name of IMAGES) {
      this.load.binary(name, `${name}.png`);
    }
    this.load.binary(BACKDROPS, `${BACKDROPS}.bin`);
    this.load.bitmapFont('font', 'font.png', 'font.xml');
    for (const [key, name] of Object.entries(TEXTS)) {
      this.load.json(key, `${name}.json`);
    }
  }

  create(): void {
    Promise.all([this.#unpack(), this.#content]).then(([art, content]) => {
      this.onLoaded(art, content);
    }, this.onBroken);
  }

  /** Gets everything ready. Fails unless everything arrived, and in one piece. */
  async #unpack(): Promise<ArtInfo> {
    const { binary, json, bitmapFont } = this.cache;
    if (!Object.keys(TEXTS).every((key) => json.exists(key)) || !bitmapFont.exists('font')) {
      throw new Error('Something is missing');
    }
    const pictures = this.openPictures();
    for (const name of IMAGES) {
      pictures.keep(name, binary.get(name) as ArrayBuffer);
    }
    pictures.keepAll(binary.get(BACKDROPS) as ArrayBuffer, json.get('places') as Places);
    [...IMAGES, BACKDROPS].forEach((name) => {
      binary.remove(name);
    });
    await Promise.all(IMAGES.map((name) => pictures.show(name)));
    this.textures.addAtlas('', this.textures.get('sprites'), json.get('frames') as object);
    json.remove('frames');
    return {
      pictures,
      sheet: json.get('sheet') as TileSheet,
      widths: json.get('widths') as FontWidths,
      dots: json.get('dots') as DotSheet,
    };
  }
}
