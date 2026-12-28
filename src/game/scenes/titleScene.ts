import Phaser from 'phaser';

import { titleLook } from '../presenters/endings';
import { MenuModel, type MenuItem } from '../presenters/menu';
import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { Label } from '../ui/label';
import { MenuList, menuSize } from '../ui/menuList';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';
import { SCENES } from './keys';

/** The first screen: the logo over the castle, and the main menu. */
export class TitleScene extends Phaser.Scene {
  #isLeaving = false;
  #model!: MenuModel;
  #list!: MenuList;
  /** What is read out before the menu, once. */
  #news = '';
  #said = '';

  constructor(private readonly services: Services) {
    super(SCENES.title);
  }

  create(): void {
    this.#isLeaving = false;
    this.#said = '';
    this.services.game = null;
    this.services.playMusic('title');

    const { picture, note } = titleLook(this.services.content, this.services.slots);
    this.add.image(0, 0, picture).setOrigin(0, 0);
    const { logoY, logoDrop, noteX, noteY } = THEME.title;
    new Label(this, noteX, noteY, note, 'quiet').setOrigin(1, 0);
    this.#news = note;
    const logo = this.add.image(VIEW.width / 2, logoY, 'sprites', 'ui/logo');
    if (!this.services.isCalm) {
      this.tweens.add({
        targets: logo,
        y: { from: logoY - logoDrop, to: logoY },
        duration: THEME.time.logoDrop,
        ease: 'Bounce.easeOut',
      });
    }
    this.#showMenu();
    this.cameras.main.fadeIn(THEME.time.fade);
  }

  override update(): void {
    if (this.#isLeaving) {
      return;
    }
    const { cursor } = this.services.actions;
    if ((cursor === 'up' || cursor === 'down') && this.#model.move(cursor === 'up' ? -1 : 1)) {
      this.services.playSound('cursor');
    }
    if (this.services.actions.isFresh('confirm')) {
      this.#choose(this.#model.selected.id);
    }
    this.#list.refresh();
    const { label } = this.#model.selected;
    if (label !== this.#said) {
      this.services.announce(this.#news === '' ? label : `${this.#news}. ${label}`);
      this.#news = '';
      this.#said = label;
    }
  }

  #showMenu(): void {
    const { slots, art, actions } = this.services;
    const continuing: readonly MenuItem[] =
      slots.newest === null ? [] : [{ id: 'continue', label: 'Continue' }];
    this.#model = new MenuModel([
      ...continuing,
      { id: 'new', label: 'New Game' },
      { id: 'load', label: 'Load' },
      { id: 'settings', label: 'Settings' },
    ]);
    const { menuX, menuY } = THEME.title;
    const size = menuSize(this.#model.items, art.widths, THEME.menuWidth.title);
    const window = new Window(
      this,
      Math.round(menuX - size.width / 2),
      Math.round(menuY - size.height / 2),
      size,
    );
    this.#list = new MenuList(this, window, this.#model, this.services.pointingAt(this.#model));
    actions.stopRepeating();
  }

  #choose(id: string): void {
    this.services.playSound('confirm');
    if (id === 'load' || id === 'settings') {
      this.events.once(Phaser.Scenes.Events.RESUME, () => {
        this.#said = '';
      });
      this.scene.pause();
      this.scene.launch(SCENES.page, { page: id, from: SCENES.title });
      return;
    }
    const { newest } = this.services.slots;
    if (id === 'continue' && newest !== null) {
      this.services.startFrom(newest);
    } else {
      this.services.startNew();
    }
    this.#isLeaving = true;
    this.cameras.main.fadeOut(THEME.time.fade * 2);
    this.time.delayedCall(THEME.time.fade * 2, () => {
      this.scene.start(SCENES.field);
    });
  }
}
