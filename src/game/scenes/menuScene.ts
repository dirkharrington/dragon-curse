import Phaser from 'phaser';

import { MenuModel, type MenuItem } from '../presenters/menu';
import { VIEW } from '../presenters/view';
import type { Services } from '../services';
import { Label } from '../ui/label';
import { MenuList, menuSize } from '../ui/menuList';
import { THEME } from '../ui/theme';
import { Window } from '../ui/window';

/** Where the middle of a menu goes, how wide it is at least, and what helps to use it. */
export interface MenuPlace {
  readonly x: number;
  readonly y: number;
  readonly minWidth: number;
  /** A line of help below the menu. */
  readonly hint: string;
}

/** What screens with a single menu have in common: the window, the cursor and the keys. */
export abstract class MenuScene extends Phaser.Scene {
  protected model!: MenuModel;
  protected list!: MenuList;
  #window!: Window;
  #said = '';
  #hint = '';

  constructor(
    key: string,
    protected readonly services: Services,
  ) {
    super(key);
  }

  /** The player picked a line. */
  protected abstract choose(id: string): void;

  /** The player wants to go back. */
  protected abstract leave(): void;

  /** The player pressed left or right on a line. */
  protected nudge(_id: string, _by: 1 | -1): void {
    // Most menus have nothing to nudge.
  }

  /** Opens the menu. Its window hides while another menu lies over this one. */
  protected showMenu(items: readonly MenuItem[], place: Partial<MenuPlace> = {}): void {
    const size = menuSize(items, this.services.art.widths, place.minWidth);
    const window = new Window(
      this,
      Math.round((place.x ?? VIEW.width / 2) - size.width / 2),
      Math.round((place.y ?? VIEW.height / 2) - size.height / 2),
      size,
    );
    this.model = new MenuModel(items);
    this.list = new MenuList(this, window, this.model, {
      onPoint: () => {
        this.services.playSound('cursor');
      },
      onTap: () => {
        this.services.tap();
      },
    });
    this.#window = window;
    this.services.actions.stopRepeating();
    this.#said = '';
    this.#hint = place.hint ?? '';
    if (this.#hint !== '') {
      const { width, height } = size;
      window.resize({ width, height: height + THEME.font.lineHeight + THEME.space.gap });
      const label = new Label(this, 0, height, this.#hint, 'quiet');
      window.add(label.setX(Math.round((width - label.width) / 2)));
    }
  }

  /** Opens another menu over this one. */
  protected openOver(key: string): void {
    this.services.playSound('confirm');
    this.#window.setVisible(false);
    this.events.once(Phaser.Scenes.Events.RESUME, () => {
      this.#window.setVisible(true);
      this.#said = '';
    });
    this.scene.pause();
    this.scene.launch(key, { from: this.scene.key });
  }

  override update(): void {
    const { actions } = this.services;
    const cursor = actions.cursor;
    if (cursor === 'up' || cursor === 'down') {
      if (this.model.move(cursor === 'up' ? -1 : 1)) {
        this.services.playSound('cursor');
      }
    } else if (cursor !== null) {
      this.nudge(this.model.selected.id, cursor === 'left' ? -1 : 1);
    }
    if (actions.isFresh('confirm')) {
      this.choose(this.model.selected.id);
    } else if (actions.isFresh('cancel')) {
      this.leave();
    }
    this.list.refresh();
    this.#speak();
  }

  #speak(): void {
    const { label, value } = this.list.shown[this.model.index] as MenuItem;
    const text = value === undefined ? label : `${label}: ${value}`;
    if (text !== this.#said) {
      // The help is said once, when the menu opens.
      this.services.announce(this.#said === '' && this.#hint !== '' ? `${text}. ${this.#hint}` : text);
      this.#said = text;
    }
  }
}
