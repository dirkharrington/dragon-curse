import Phaser from 'phaser';

import { titleLook } from '../presenters/endings';
import { reminder } from '../presenters/keyNames';
import { MenuModel, type MenuItem } from '../presenters/menu';
import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { Label } from '../ui/label';
import { MenuList, menuSize } from '../ui/menuList';
import { textBlock } from '../ui/textBlock';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';
import { SCENES } from './keys';

/** The first screen: the logo over the castle, and the main menu. */
export class TitleScene extends Phaser.Scene {
  #isLeaving = false;
  #model!: MenuModel;
  #list!: MenuList;
  /** What is read out before the menu, once: the notes, and which keys are not the usual ones. */
  #news = '';
  #keysNews = '';
  #said = '';
  /** Which keys are not the usual ones, in the corner. */
  #keys: Window | null = null;
  #keysText = '';
  #keysBottom = 0;

  constructor(private readonly services: Services) {
    super(SCENES.title);
  }

  create(): void {
    this.#isLeaving = false;
    this.#said = '';
    this.#keys = null;
    this.#keysText = '';
    this.#keysNews = '';
    this.services.game = null;
    this.services.playMusic('title');

    const { content, slots, awards } = this.services;
    const { picture, notes } = titleLook(content, slots, awards);
    this.add.image(0, 0, picture).setOrigin(0, 0);
    const { logoY, logoDrop, noteX, noteY } = THEME.title;
    const topOf = (line: number): number => noteY - (notes.length - 1 - line) * THEME.font.lineHeight;
    notes.forEach((note, line) => new Label(this, noteX, topOf(line), note, 'quiet').setOrigin(1, 0));
    this.#news = notes.map((note) => `${note}. `).join('');
    const logo = this.add.image(VIEW.width / 2, logoY, 'sprites', 'ui/logo');
    if (!this.services.isCalm) {
      this.tweens.add({
        targets: logo,
        y: { from: logoY - logoDrop, to: logoY },
        duration: THEME.time.logoDrop,
        ease: 'Bounce.easeOut',
      });
    }
    const menuBottom = this.#showMenu();
    // Level with the menu, or above the notes if there are any.
    this.#keysBottom = notes.length === 0 ? menuBottom : topOf(0) - THEME.space.gap;
    this.cameras.main.fadeIn(THEME.time.fade);
  }

  override update(): void {
    if (this.#isLeaving) {
      return;
    }
    this.#showKeys();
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
      this.services.announce(`${this.#news}${this.#keysNews}${label}`);
      this.#news = '';
      this.#keysNews = '';
      this.#said = label;
    }
  }

  /**
   * Shows which keys are not the usual ones, beside the menu. What they are
   * called can change at any time: the browser tells late what the keyboard
   * writes, and which gamepad it is.
   */
  #showKeys(): void {
    const reminders = reminder(this.services.controls, THEME.title.keysLetters);
    const text = reminders.map((sentence) => `${sentence} `).join('');
    if (text === this.#keysText) {
      return;
    }
    this.#keysText = text;
    this.#keysNews = text;
    this.#keys?.destroy();
    this.#keys = null;
    if (text === '') {
      return;
    }
    const { noteX, keysWidth } = THEME.title;
    const { window: padding } = THEME.space;
    const { lineHeight } = THEME.font;
    const window = new Window(this, noteX - keysWidth, 0, { width: keysWidth, height: 0 });
    let lines = 0;
    for (const sentence of reminders) {
      const at = { x: padding, y: padding + lines * lineHeight, width: keysWidth - padding * 2 };
      const labels = textBlock(this, this.services.art.widths, sentence, at);
      window.add([...labels]);
      lines += labels.length;
    }
    const height = lines * lineHeight + padding * 2 - 3;
    this.#keys = window.resize({ width: keysWidth, height }).setY(this.#keysBottom - height);
  }

  /** Shows the menu, and tells where it ends. */
  #showMenu(): number {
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
    return window.y + size.height;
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
