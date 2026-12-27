import Phaser from 'phaser';

import type { CreditsCard } from '../../content/types';
import { lookup } from '../../core/state/lookup';
import { creditsOf, creditsWords } from '../presenters/credits';
import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { Label } from '../ui/label';
import { isLit, THEME } from '../ui/theme';
import { SCENES } from './keys';

/** The legs of somebody who walks on the spot. */
const STRIDE = [1, 0, 2, 0] as const;

/** The credits: one screen after the other, with the party walking below them. */
export class CreditsScene extends Phaser.Scene {
  #cards: readonly CreditsCard[] = [];
  #index = 0;
  #labels: readonly Label[] = [];
  #party: readonly { readonly sprite: string; readonly image: Phaser.GameObjects.Image }[] = [];
  #more!: Phaser.GameObjects.Image;
  #isLeaving = false;

  constructor(private readonly services: Services) {
    super(SCENES.credits);
  }

  create(): void {
    const { game, content } = this.services;
    if (game === null) {
      throw new Error('The credits need a game to be started first');
    }
    this.#cards = creditsOf(game.session);
    this.#index = 0;
    this.#labels = [];
    this.#isLeaving = false;
    this.services.actions.stopRepeating();

    this.add.graphics().fillStyle(THEME.window.shade).fillRect(0, 0, VIEW.width, VIEW.height);
    const { partyY, partyGap } = THEME.credits;
    const { party } = game.session.state;
    this.#party = party.map(({ id }, index) => {
      const { sprite } = lookup(content.heroes, id, 'hero');
      const x = Math.round(VIEW.width / 2 + (index - (party.length - 1) / 2) * partyGap);
      const image = this.add.image(x, partyY, 'sprites', `character/${sprite}/down/0`);
      return { sprite, image: image.setOrigin(0.5, 1) };
    });
    const { right, bottom } = THEME.more;
    const { screen } = THEME.space;
    this.#more = this.add.image(
      VIEW.width - screen - right,
      VIEW.height - screen - bottom,
      'sprites',
      'ui/more',
    );
    this.#show();

    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.services.tap();
    });
    this.cameras.main.fadeIn(THEME.time.chapter);
  }

  override update(time: number): void {
    const { actions } = this.services;
    const now = this.services.clock(time);
    this.#more.setVisible(isLit(now));
    const step = this.services.isCalm ? 0 : STRIDE[Math.floor(now / THEME.time.stride) % STRIDE.length];
    for (const { sprite, image } of this.#party) {
      image.setFrame(`character/${sprite}/down/${step}`);
    }
    if (this.#isLeaving || !(actions.isFresh('confirm') || actions.isFresh('cancel'))) {
      return;
    }
    this.#index += 1;
    if (this.#index < this.#cards.length) {
      this.services.playSound('cursor');
      this.#show();
    } else {
      this.#leave();
    }
  }

  #leave(): void {
    this.#isLeaving = true;
    this.services.announce('');
    this.cameras.main.fadeOut(THEME.time.chapter);
    this.time.delayedCall(THEME.time.chapter, () => {
      this.scene.resume(SCENES.field);
      this.scene.stop();
    });
  }

  #show(): void {
    const card = this.#cards[this.#index] as CreditsCard;
    const { titleY, linesY, width } = THEME.credits;
    const [left, right] = [(VIEW.width - width) / 2, (VIEW.width + width) / 2];
    this.#labels.forEach((label) => {
      label.destroy();
    });
    this.#labels = [
      this.#middle(new Label(this, 0, titleY, card.title, 'accent').setFontSize(THEME.font.large)),
      ...card.lines.flatMap(({ label, value }, index) => {
        const y = linesY + index * THEME.font.lineHeight * 1.5;
        return value === undefined
          ? [this.#middle(new Label(this, 0, y, label))]
          : [new Label(this, left, y, label, 'quiet'), new Label(this, right, y, value).setOrigin(1, 0)];
      }),
    ];
    this.services.announce(creditsWords(card));
  }

  /** Puts a line in the middle, on whole pixels so that the letters stay sharp. */
  #middle(label: Label): Label {
    return label.setX(Math.round((VIEW.width - label.width) / 2));
  }
}
