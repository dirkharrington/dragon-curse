import Phaser from 'phaser';

import { firstShown, type MenuItem, type MenuModel } from '../presenters/menu';
import { measure, type FontWidths } from '../presenters/text';
import type { Size } from '../presenters/view';
import { Label } from './label';
import { THEME } from './theme';

const ROW_HEIGHT = THEME.font.lineHeight + 2;
const VALUE_GAP = 16;

/** What a list does with a mouse or a finger. */
export interface Pointing {
  /** The pointer is over a line now. */
  readonly onPoint: (index: number) => void;
  /** A line was clicked or tapped. */
  readonly onTap: (index: number) => void;
}

/** The size of the window that a menu needs. */
export function menuSize(
  items: readonly MenuItem[],
  widths: FontWidths,
  minWidth = 0,
  most: number = items.length,
): Size {
  const widest = Math.max(
    ...items.map(
      ({ label, value }) =>
        measure(label, widths) + (value === undefined ? 0 : VALUE_GAP + measure(value, widths)),
    ),
  );
  return {
    width: Math.max(minWidth, widest + THEME.space.cursor + THEME.space.window * 2),
    height: Math.min(most, items.length) * ROW_HEIGHT + THEME.space.window * 2 - 6,
  };
}

interface Row {
  readonly label: Label;
  readonly value: Label;
  readonly zone: Phaser.GameObjects.Zone;
}

/**
 * The lines of a menu with a cursor. Lines can also be pointed at and tapped.
 * When they do not all fit into the window, the list follows the cursor.
 */
export class MenuList extends Phaser.GameObjects.Container {
  readonly #model: MenuModel;
  readonly #fits: number;
  readonly #cursor: Phaser.GameObjects.Image;
  readonly #arrows: readonly [up: Phaser.GameObjects.Image, down: Phaser.GameObjects.Image];
  readonly #rows: readonly Row[];

  constructor(
    scene: Phaser.Scene,
    window: Phaser.GameObjects.Container,
    model: MenuModel,
    pointing: Pointing,
    /** How much room to leave above the lines, for something else in the window. */
    top = 0,
  ) {
    super(scene, THEME.space.window, THEME.space.window + top);
    this.#model = model;
    const width = window.width - THEME.space.window * 2;
    this.#fits = Math.floor((window.height - top - THEME.space.window * 2 + 6) / ROW_HEIGHT);

    this.#rows = model.items.map((item, index) => {
      const label = new Label(scene, THEME.space.cursor, 0, item.label);
      const value = new Label(scene, width, 0, item.value ?? '').setOrigin(1, 0);
      const zone = new Phaser.GameObjects.Zone(scene, width / 2, 0, width, ROW_HEIGHT);
      zone.setInteractive({ useHandCursor: true });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
        pointing.onPoint(index);
      });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
        pointing.onTap(index);
      });
      this.add([label, value, zone]);
      return { label, value, zone };
    });
    this.#cursor = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', 'ui/cursor').setOrigin(0, 0);
    const arrow = (y: number): Phaser.GameObjects.Image =>
      new Phaser.GameObjects.Image(scene, width, y, 'sprites', 'ui/more').setOrigin(1, 0.5);
    this.#arrows = [arrow(-4).setFlipY(true), arrow(this.#fits * ROW_HEIGHT - 3)];
    this.add([this.#cursor, ...this.#arrows]);
    window.add(this);
    this.refresh();
  }

  /** Shows where the cursor is. It hides while something else has to be picked first. */
  refresh(isActive = true): this {
    const { items, index: at } = this.#model;
    const first = firstShown(at, items.length, this.#fits);
    this.#cursor.setPosition(0, (at - first) * ROW_HEIGHT - 1).setVisible(isActive);
    this.#rows.forEach(({ label, value, zone }, index) => {
      const y = (index - first) * ROW_HEIGHT;
      const isShown = index >= first && index < first + this.#fits;
      const isBlocked = items[index]?.reason !== undefined;
      const isSelected = index === at && !isBlocked;
      label.setY(y).setVisible(isShown).setTone(isBlocked ? 'quiet' : isSelected ? 'accent' : 'normal');
      value.setY(y).setVisible(isShown).setTone(isSelected ? 'accent' : 'quiet');
      zone.setY(y + 4).setActive(isShown);
    });
    this.#arrows[0].setVisible(first > 0);
    this.#arrows[1].setVisible(first + this.#fits < items.length);
    return this;
  }
}
