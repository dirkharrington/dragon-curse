import { beginGame } from '../../core/engine';
import { HERO_NAME, HERO_SPRITE } from '../../content/characters';
import { DialogueModel } from '../presenters/dialogue';
import { FieldModel } from '../presenters/field';
import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { DIALOGUE_LINE_WIDTH, THEME } from '../ui/theme';
import { SCENES } from './keys';
import { MenuScene } from './menuScene';

/** The first screen: the logo over the castle, and the main menu. */
export class TitleScene extends MenuScene {
  #isLeaving = false;

  constructor(services: Services) {
    super(SCENES.title, services);
  }

  create(): void {
    this.#isLeaving = false;
    this.services.field = null;
    this.services.playMusic('title');

    this.add.image(0, 0, 'title').setOrigin(0, 0);
    const { logoY, logoDrop, menuX, menuY } = THEME.title;
    const logo = this.add.image(VIEW.width / 2, logoY, 'sprites', 'ui/logo');
    if (!this.services.isCalm) {
      this.tweens.add({
        targets: logo,
        y: { from: logoY - logoDrop, to: logoY },
        duration: THEME.time.logoDrop,
        ease: 'Bounce.easeOut',
      });
    }

    this.showMenu(
      [
        { id: 'new', label: 'New Game' },
        { id: 'settings', label: 'Settings' },
      ],
      { x: menuX, y: menuY, minWidth: THEME.menuWidth.title },
    );
    this.cameras.main.fadeIn(THEME.time.fade);
  }

  override update(): void {
    if (!this.#isLeaving) {
      super.update();
    }
  }

  protected choose(id: string): void {
    if (id === 'settings') {
      this.openOver(SCENES.settings);
      return;
    }
    this.services.playSound('confirm');
    this.#isLeaving = true;
    const { content, art, makeSeed } = this.services;
    this.services.field = new FieldModel(
      content,
      beginGame(content, makeSeed(), HERO_NAME),
      HERO_SPRITE,
      new DialogueModel(art.widths, DIALOGUE_LINE_WIDTH),
    );
    this.cameras.main.fadeOut(THEME.time.fade * 2);
    this.time.delayedCall(THEME.time.fade * 2, () => {
      this.scene.start(SCENES.field);
    });
  }

  protected leave(): void {
    // There is nowhere to go back to.
  }
}
