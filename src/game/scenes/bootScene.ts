import Phaser from 'phaser';

import type { TileSheet } from '../presenters/tiles';
import type { FontWidths } from '../presenters/text';
import type { ArtInfo } from '../services';
import { SCENES } from './keys';

const IMAGES = ['tiles', 'title', 'title-free'] as const;

/** Loads the pictures. The other screens are made once it is done. */
export class BootScene extends Phaser.Scene {
  constructor(
    private readonly folder: string,
    private readonly onLoaded: (art: ArtInfo) => void,
    private readonly onBroken: () => void,
  ) {
    super(SCENES.boot);
  }

  preload(): void {
    this.load.setPath(this.folder);
    for (const name of IMAGES) {
      this.load.image(name, `${name}.png`);
    }
    this.load.atlas('sprites', 'sprites.png', 'sprites.json');
    this.load.bitmapFont('font', 'font.png', 'font.xml');
    this.load.json('sheet', 'tiles.json');
    this.load.json('widths', 'font-widths.json');
  }

  create(): void {
    if (!this.#isComplete) {
      this.onBroken();
      return;
    }
    const { json } = this.cache;
    this.onLoaded({
      sheet: json.get('sheet') as TileSheet,
      widths: json.get('widths') as FontWidths,
    });
  }

  /** Whether everything arrived, and in one piece. */
  get #isComplete(): boolean {
    const { json, bitmapFont } = this.cache;
    return (
      [...IMAGES, 'sprites'].every((name) => this.textures.exists(name)) &&
      bitmapFont.exists('font') &&
      json.exists('sheet') &&
      json.exists('widths')
    );
  }
}
