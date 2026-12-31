import Phaser from 'phaser';

import type { AwardSign } from '../presenters/awards';
import { AwardShow } from '../presenters/awardShow';
import { Narrator } from '../presenters/narrator';
import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { AwardFigure } from '../ui/awardShow';
import { DialogueBox } from '../ui/dialogueBox';
import { Label } from '../ui/label';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';
import type { FieldScene } from './fieldScene';
import { SCENES } from './keys';

/** From the edges of the banner to the name in it. */
const BANNER_SPACE = { x: THEME.space.window + 4, y: 7 } as const;
const BANNER_HEIGHT = THEME.font.lineHeight + 10;
/** The frames of all awards are equally large. */
const FRAME = 'award/frame-none';

/** The name of a place, which slides in and out again. */
interface Banner {
  readonly window: Window;
  readonly slide: Phaser.Tweens.Tween;
}

/** An award that somebody has just won. */
interface Prize {
  readonly sign: AwardSign;
  readonly window: Window;
  readonly show: AwardShow;
  readonly figure: AwardFigure;
  readonly name: Label;
  /** Where the window is while it is away, and where it belongs. */
  readonly away: number;
  readonly there: number;
  /** Whether the player had the time to read it. */
  isTold: boolean;
}

/** What lies over the map: the dialogue box, and the name of the place or an award. Only one of these two is there at a time. */
export class HudScene extends Phaser.Scene {
  #box!: DialogueBox;
  #banner: Banner | null = null;
  #prize: Prize | null = null;
  #place: string | null = null;
  #narrator = new Narrator();
  #isOnTop = false;

  constructor(private readonly services: Services) {
    super(SCENES.hud);
  }

  create(): void {
    this.#banner = null;
    this.#prize = null;
    this.#place = null;
    this.#narrator = new Narrator();
    this.#box = new DialogueBox(this, this.services.art.widths, (menu) =>
      this.services.pointingAt(menu),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.#takeDown();
    });
  }

  override update(time: number, delta: number): void {
    const { game } = this.services;
    if (game === null) {
      return;
    }
    this.#goOn(delta);
    const { dialogue, isBoxOnTop, place } = game.field;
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
    } else if (this.#isTimeForSigns) {
      const sign = this.services.awards.nextSign() as AwardSign;
      if (sign.isGrand) {
        this.#field.showAwards();
        return;
      }
      this.#showSign(sign, game.field.isSignBelow);
      news = sign.words;
    }
    if ((dialogue.isOpen && this.#isOnTop) || (this.#prize !== null && !this.#hasRoom)) {
      // The name must not hang out from behind the box, and an award can wait.
      this.#takeDown();
    }
    this.#box.sync(dialogue, this.services.clock(time), this.#isOnTop);
    const words = this.#narrator.tell(news, dialogue);
    if (words !== null) {
      this.services.announce(words, this.#narrator.about);
    }
  }

  get #field(): FieldScene {
    return this.scene.get<FieldScene>(SCENES.field);
  }

  /** Whether the map is there, and nothing goes on that an award would be in the way of. */
  get #hasRoom(): boolean {
    return this.services.game?.field.hasTimeForSigns === true && !this.#field.cameras.main.fadeEffect.isRunning;
  }

  /** Whether there is something to tell, and room for it. */
  get #isTimeForSigns(): boolean {
    return this.services.awards.hasNews && this.#banner === null && this.#prize === null && this.#hasRoom;
  }

  #showName(name: string): void {
    const label = new Label(this, 0, BANNER_SPACE.y, name);
    const width = Math.ceil(label.width) + BANNER_SPACE.x * 2;
    this.#takeDown();
    const window = new Window(this, Math.round((VIEW.width - width) / 2), -BANNER_HEIGHT, { width, height: BANNER_HEIGHT });
    window.add(label.setX(Math.round((width - label.width) / 2)));
    const slide = this.tweens.add({
      targets: window,
      y: THEME.space.screen,
      duration: THEME.time.bannerSlide,
      hold: THEME.time.banner,
      yoyo: true,
      onComplete: () => {
        this.#takeDown();
      },
    });
    this.#banner = { window, slide };
  }

  /** Shows what was won, at the top or at the bottom. */
  #showSign(sign: AwardSign, isBelow: boolean): void {
    const { space, gap } = THEME.award.sign;
    const { width: side } = this.textures.getFrame('sprites', FRAME);
    const show = new AwardShow(1, false, this.services.motion);
    const middle = { x: space + side / 2, y: space + side / 2 };
    const figure = new AwardFigure(this, show, sign.awards, { at: [middle], scale: 1, fall: 0 }, false);
    const [x, height] = [space + side + gap, side + space * 2];
    const y = Math.round((height - THEME.font.lineHeight - THEME.font.size) / 2);
    const title = new Label(this, x, y, 'Award', 'quiet');
    const name = new Label(this, x, y + THEME.font.lineHeight, sign.name, 'accent');
    const width = x + Math.ceil(Math.max(title.width, name.width)) + BANNER_SPACE.x;
    const { screen } = THEME.space;
    // The rays come along, and none of them may hang out.
    const reach = THEME.award.small.rays;
    const [away, there] = isBelow ? [VIEW.height + reach, VIEW.height - height - screen] : [-height - reach, screen];
    const window = new Window(this, Math.round((VIEW.width - width) / 2), away, { width, height });
    window.addAt(figure.back, 0).add([...figure.pictures, figure.front, title, name]);
    this.#prize = { sign, window, show, figure, name, away, there, isTold: false };
    this.#goOn(0);
  }

  /** Lets the show go on for as long as the last frame took. */
  #goOn(delta: number): void {
    const prize = this.#prize;
    if (prize === null) {
      return;
    }
    const { sign, window, show, figure, name, away, there } = prize;
    for (const soundId of show.pass(delta)) {
      this.services.playSound(soundId);
    }
    // It counts as soon as it could be read, or it would come again for somebody who leaves now.
    prize.isTold ||= this.services.awards.wasShown(sign, show.share);
    if (show.isOver) {
      this.#takeDown();
      return;
    }
    window.setY(Math.round(there + (away - there) * show.look.away));
    figure.draw();
    name.setText(show.written(sign.name));
  }

  /** Makes room at once. An award comes again later if nobody had the time to read it. */
  #takeDown(): void {
    this.#banner?.slide.remove();
    this.#banner?.window.destroy();
    this.#banner = null;
    this.#prize?.window.destroy();
    this.#prize = null;
  }
}
