import Phaser from 'phaser';

import type { TileSheet } from '../presenters/tiles';
import type { FontWidths } from '../presenters/text';
import type { ArtInfo } from '../services';
import { SCENES } from './keys';

/** Loads the pictures. The other screens are made once it is done. */
export class BootScene extends Phaser.Scene {
  constructor(
    private readonly folder: string,
    private readonly onLoaded: (art: ArtInfo) => void,
  ) {
    super(SCENES.boot);
  }

  preload(): void {
    this.load.setPath(this.folder);
    this.load.image('tiles', 'tiles.png');
    this.load.image('title', 'title.png');
    this.load.image('title-free', 'title-free.png');
    this.load.atlas('sprites', 'sprites.png', 'sprites.json');
    this.load.bitmapFont('font', 'font.png', 'font.xml');
    this.load.json('sheet', 'tiles.json');
    this.load.json('widths', 'font-widths.json');
  }

  create(): void {
    const { json } = this.cache;
    this.onLoaded({
      sheet: json.get('sheet') as TileSheet,
      widths: json.get('widths') as FontWidths,
    });
  }
}
