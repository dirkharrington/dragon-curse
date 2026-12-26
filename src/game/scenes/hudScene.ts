import Phaser from 'phaser';

import { Narrator } from '../presenters/narrator';
import { isBoxOnTop, VIEW } from '../presenters/view';
import type { Services } from '../services';
import { DialogueBox } from '../ui/dialogueBox';
import { Label } from '../ui/label';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';
import { SCENES } from './keys';

/** From the edges of the banner to the name in it. */
const BANNER_SPACE = { x: THEME.space.window + 4, y: 7 } as const;
const BANNER_HEIGHT = THEME.font.lineHeight + 10;

/** What lies over the map: the dialogue box and the name of the place. */
export class HudScene extends Phaser.Scene {
  #box!: DialogueBox;
  #banner: Window | null = null;
  #place: string | null = null;
  #narrator = new Narrator();
  #isOnTop = false;

  constructor(private readonly services: Services) {
    super(SCENES.hud);
  }

  create(): void {
    this.#banner = null;
    this.#place = null;
    this.#narrator = new Narrator();
    this.#box = new DialogueBox(this, this.services.art.widths, (menu) =>
      this.services.pointingAt(menu),
    );
  }

  override update(time: number): void {
    const { game } = this.services;
    if (game === null) {
      return;
    }
    const { dialogue, hero, scroll, place } = game.field;
    if (!dialogue.isOpen) {
      // The box stays where it is until the conversation is over.
      this.#isOnTop = isBoxOnTop(hero.y - scroll.y);
    }
    const isNewPlace = place !== null && place.id !== this.#place;
    if (isNewPlace) {
      this.#place = place.id;
      this.#showName(place.name);
    }
    if (dialogue.isOpen && this.#isOnTop) {
      // The name must not hang out from behind the box.
      this.#banner?.setVisible(false);
    }
    this.#box.sync(dialogue, this.services.clock(time), this.#isOnTop);
    const words = this.#narrator.tell(isNewPlace ? place.name : null, dialogue);
    if (words !== null) {
      this.services.announce(words);
    }
  }

  /** Slides the name of a place in from the top, and out again. */
  #showName(name: string): void {
    this.#banner?.destroy();
    const label = new Label(this, 0, BANNER_SPACE.y, name);
    const width = Math.ceil(label.width) + BANNER_SPACE.x * 2;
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
