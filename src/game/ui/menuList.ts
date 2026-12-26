import Phaser from 'phaser';

import type { MenuItem, MenuModel } from '../presenters/menu';
import { measure, type FontWidths } from '../presenters/text';
import type { Size } from '../presenters/view';
import { Label } from './label';
import { THEME } from './theme';

const ROW_HEIGHT = THEME.font.lineHeight + 2;
const VALUE_GAP = 16;

/** The size of the window that a menu needs. */
export function menuSize(items: readonly MenuItem[], widths: FontWidths, minWidth = 0): Size {
  const widest = Math.max(
    ...items.map(
      ({ label, value }) =>
        measure(label, widths) + (value === undefined ? 0 : VALUE_GAP + measure(value, widths)),
    ),
  );
  return {
    width: Math.max(minWidth, widest + THEME.space.cursor + THEME.space.window * 2),
    height: items.length * ROW_HEIGHT + THEME.space.window * 2 - 6,
  };
}

/** The lines of a menu with a cursor. Lines can also be pointed at and tapped. */
export class MenuList extends Phaser.GameObjects.Container {
  /** The lines as they are shown, with their latest values. */
  shown: readonly MenuItem[];

  readonly #model: MenuModel;
  readonly #cursor: Phaser.GameObjects.Image;
  readonly #rows: readonly { readonly label: Label; readonly value: Label }[];

  constructor(
    scene: Phaser.Scene,
    window: Phaser.GameObjects.Container,
    model: MenuModel,
    handlers: { readonly onPoint: () => void; readonly onTap: () => void },
  ) {
    super(scene, THEME.space.window, THEME.space.window);
    this.#model = model;
    this.shown = model.items;
    const width = window.width - THEME.space.window * 2;

    this.#rows = model.items.map((item, index) => {
      const y = index * ROW_HEIGHT;
      const label = new Label(scene, THEME.space.cursor, y, item.label);
      const value = new Label(scene, width, y, item.value ?? '').setOrigin(1, 0);
      const zone = new Phaser.GameObjects.Zone(scene, width / 2, y + 4, width, ROW_HEIGHT);
      zone.setInteractive({ useHandCursor: true });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
        if (model.select(index)) {
          handlers.onPoint();
        }
      });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
        model.select(index);
        handlers.onTap();
      });
      this.add([label, value, zone]);
      return { label, value };
    });
    this.#cursor = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', 'ui/cursor').setOrigin(0, 0);
    this.add(this.#cursor);
    window.add(this);
    this.refresh();
  }

  /** Shows where the cursor is, and new values if they are given. */
  refresh(items: readonly MenuItem[] = this.shown): this {
    this.shown = items;
    this.#cursor.setPosition(0, this.#model.index * ROW_HEIGHT - 1);
    this.#rows.forEach(({ label, value }, index) => {
      const isSelected = index === this.#model.index;
      label.setTone(isSelected ? 'accent' : 'normal');
      value.setText(items[index]?.value ?? '').setTone(isSelected ? 'accent' : 'quiet');
    });
    return this;
  }
}
