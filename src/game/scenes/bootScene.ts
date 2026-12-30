import Phaser from 'phaser';

import type { GameContent } from '../../content/types';
import type { DotSheet } from '../presenters/chart';
import { COMMON } from '../presenters/pictures';
import type { FontWidths } from '../presenters/text';
import type { TileSheet } from '../presenters/tiles';
import type { ArtInfo } from '../services';
import type { Pictures, Places, Sheets } from '../ui/pictures';
import { SCENES } from './keys';

/** The pictures that are ready all the time. */
const IMAGES = ['tiles', COMMON, 'title', 'title-free'] as const;
/** The other pictures, all in one file. */
const OTHERS = 'others';
const TEXTS = { index: 'pictures', sheet: 'tiles', widths: 'font-widths', dots: 'dots' } as const;

/** Where to find what in the files. */
interface Index {
  readonly places: Places;
  readonly sheets: Sheets;
}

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
    this.load.binary(OTHERS, `${OTHERS}.bin`);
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
    const { places, sheets } = json.get('index') as Index;
    pictures.keepAll(binary.get(OTHERS) as ArrayBuffer, places);
    pictures.divide(sheets);
    [...IMAGES, OTHERS].forEach((name) => {
      binary.remove(name);
    });
    json.remove('index');
    await Promise.all(IMAGES.map((name) => pictures.show(name)));
    return {
      pictures,
      sheet: json.get('sheet') as TileSheet,
      widths: json.get('widths') as FontWidths,
      dots: json.get('dots') as DotSheet,
    };
  }
}
