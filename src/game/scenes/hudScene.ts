import Phaser from 'phaser';

import { cameraScroll, isBoxOnTop, TILE_SIZE, VIEW } from '../presenters/view';
import type { DialogueModel } from '../presenters/dialogue';
import type { Services } from '../services';
import { DialogueBox } from '../ui/dialogueBox';
import { Label } from '../ui/label';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';
import { SCENES } from './keys';

const BANNER_HEIGHT = THEME.font.lineHeight + 10;

/** What lies over the map: the dialogue box and the name of the place. */
export class HudScene extends Phaser.Scene {
  #box!: DialogueBox;
  #banner: Window | null = null;
  #place: string | null = null;
  #said = '';
  #isOnTop = false;

  constructor(private readonly services: Services) {
    super(SCENES.hud);
  }

  create(): void {
    this.#banner = null;
    this.#place = null;
    this.#said = '';
    this.#box = new DialogueBox(this, this.services.art.widths, {
      onPoint: () => {
        this.services.playSound('cursor');
      },
      onTap: () => {
        this.services.tap();
      },
    });
  }

  override update(time: number): void {
    const field = this.services.field;
    if (field === null) {
      return;
    }
    const { dialogue, hero, map } = field;
    if (!dialogue.isOpen) {
      // The box stays where it is until the conversation is over.
      const size = { width: map.width * TILE_SIZE, height: map.height * TILE_SIZE };
      this.#isOnTop = isBoxOnTop(hero.y - cameraScroll(hero, size).y);
    }
    if (!field.isTravelling && field.map.id !== this.#place) {
      this.#place = field.map.id;
      this.#announce(field.map.name);
    }
    this.#box.sync(dialogue, this.services.clock(time), this.#isOnTop);
    this.#speak(dialogue);
  }

  #speak({ speaker, pageText, menu }: DialogueModel): void {
    const text = [speaker, pageText, menu?.selected.label].filter(Boolean).join(': ');
    if (text !== this.#said) {
      this.#said = text;
      this.services.announce(text);
    }
  }

  /** Slides the name of a place in from the top, and out again. */
  #announce(name: string): void {
    this.services.announce(name);
    this.#banner?.destroy();
    const label = new Label(this, 0, 7, name);
    const width = Math.ceil(label.width) + THEME.space.window * 2 + 8;
    const banner = new Window(this, Math.round((VIEW.width - width) / 2), -BANNER_HEIGHT, {
      width,
      height: BANNER_HEIGHT,
    });
    banner.add(label.setX(Math.round((width - label.width) / 2)));
    this.#banner = banner;
    this.tweens.add({
      targets: banner,
      y: THEME.space.screen,
      duration: THEME.time.bannerSlide,
      hold: THEME.time.banner,
      yoyo: true,
      onComplete: () => {
        banner.destroy();
      },
    });
  }
}
