import Phaser from 'phaser';

import { wonPicture, type AwardSign } from '../presenters/awards';
import { Narrator } from '../presenters/narrator';
import { VIEW, type Size } from '../presenters/view';
import type { Services } from '../services';
import { AwardPicture } from '../ui/awardPicture';
import { DialogueBox } from '../ui/dialogueBox';
import { Label } from '../ui/label';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';
import { SCENES } from './keys';

/** From the edges of the banner to the name in it. */
const BANNER_SPACE = { x: THEME.space.window + 4, y: 7 } as const;
const BANNER_HEIGHT = THEME.font.lineHeight + 10;
/** How much of its time somebody needs to read a sign. */
const READ = 0.5;

/** What slides in at the top, one thing at a time. */
interface Banner {
  readonly window: Window;
  readonly slide: Phaser.Tweens.Tween;
  /** The award it is about, unless it is the name of a place. */
  readonly sign: AwardSign | null;
}

/** What lies over the map: the dialogue box, and at the top the name of the place or an award. */
export class HudScene extends Phaser.Scene {
  #box!: DialogueBox;
  #banner: Banner | null = null;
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
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.#takeDown();
    });
  }

  override update(time: number): void {
    const { game } = this.services;
    if (game === null) {
      return;
    }
    const { dialogue, isBoxOnTop, isQuiet, place } = game.field;
    if (!dialogue.isOpen) {
      // The box stays where it is until the conversation is over.
      this.#isOnTop = isBoxOnTop;
    }
    const isNewPlace = place !== null && place.id !== this.#place;
    let news: string | null = null;
    if (isNewPlace) {
      this.#place = place.id;
      this.#showName(place.name);
      news = place.name;
    } else if (this.#banner === null && isQuiet) {
      news = this.#showSign();
    }
    if (dialogue.isOpen && (this.#isOnTop || (this.#banner?.sign ?? null) !== null)) {
      // The name must not hang out from behind the box, and an award can wait.
      this.#takeDown();
    }
    this.#box.sync(dialogue, this.services.clock(time), this.#isOnTop);
    const words = this.#narrator.tell(news, dialogue);
    if (words !== null) {
      this.services.announce(words, this.#narrator.about);
    }
  }

  #showName(name: string): void {
    const label = new Label(this, 0, BANNER_SPACE.y, name);
    const width = Math.ceil(label.width) + BANNER_SPACE.x * 2;
    this.#slideIn([label.setX(Math.round((width - label.width) / 2))], { width, height: BANNER_HEIGHT }, null);
  }

  /** Shows the next award if there is one. Tells what the sign says. */
  #showSign(): string | null {
    const sign = this.services.awards.nextSign();
    if (sign === null) {
      return null;
    }
    const { space, gap } = THEME.award.sign;
    const [award, ...others] = sign.awards;
    const pictures =
      award === undefined || others.length > 0 ? [] : [new AwardPicture(this, space, space, wonPicture(award))];
    const [picture] = pictures;
    const x = picture === undefined ? BANNER_SPACE.x : picture.x + picture.width + gap;
    const height = picture === undefined ? BANNER_HEIGHT + THEME.font.lineHeight : picture.height + space * 2;
    const y = Math.round((height - THEME.font.lineHeight - THEME.font.size) / 2);
    // The news is the name of the one, or how many they are.
    const [titleTone, textTone] = picture === undefined ? (['accent', 'normal'] as const) : (['quiet', 'accent'] as const);
    const title = new Label(this, x, y, sign.title, titleTone);
    const text = new Label(this, x, y + THEME.font.lineHeight, sign.text, textTone);
    const width = x + Math.ceil(Math.max(title.width, text.width)) + BANNER_SPACE.x;
    this.#slideIn([...pictures, title, text], { width, height }, sign);
    this.services.playSound('secret');
    return sign.words;
  }

  /** Slides something in from the top, and out again. */
  #slideIn(parts: Phaser.GameObjects.GameObject[], size: Size, sign: AwardSign | null): void {
    this.#takeDown();
    const window = new Window(this, Math.round((VIEW.width - size.width) / 2), -size.height, size);
    window.add(parts);
    const slide = this.tweens.add({
      targets: window,
      y: THEME.space.screen,
      duration: THEME.time.bannerSlide,
      hold: THEME.time.banner,
      yoyo: true,
      onComplete: () => {
        window.destroy();
        this.#banner = null;
      },
    });
    this.#banner = { window, slide, sign };
  }

  /** Makes room at the top at once. An award comes again later if nobody had the time to read it. */
  #takeDown(): void {
    if (this.#banner === null) {
      return;
    }
    const { window, slide, sign } = this.#banner;
    if (sign !== null && slide.totalProgress < READ) {
      this.services.awards.putBack(sign);
    }
    slide.remove();
    window.destroy();
    this.#banner = null;
  }
}
