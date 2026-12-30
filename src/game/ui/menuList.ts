import Phaser from 'phaser';

import type { MenuItem, MenuModel } from '../presenters/menu';
import { measure, type FontWidths } from '../presenters/text';
import type { Size } from '../presenters/view';
import { Label } from './label';
import { THEME } from './theme';

const ROW_HEIGHT = THEME.font.lineHeight + 2;
/** Lines that would only just not fit move this close to each other, so that nobody has to look for the last one. */
const SNUG_ROW_HEIGHT = ROW_HEIGHT - 1;
const VALUE_GAP = 16;
/** How much of the window's edge can be tapped to see more of a list. */
const EDGE = 12;

/** What a list does with a mouse or a finger. */
export interface Pointing {
  /** The pointer is over a line now. */
  readonly onPoint: (index: number) => void;
  /** A line was clicked or tapped. */
  readonly onTap: (index: number) => void;
  /** Whether it counts as well when the pointer moves on the line it has been on all along. */
  readonly isEager?: boolean;
}

/** Lets a mouse or a finger pick something by its place in a row of things. */
export function pickable(
  zone: Phaser.GameObjects.Zone,
  index: number,
  { onPoint, onTap, isEager = false }: Pointing,
): Phaser.GameObjects.Zone {
  const point = (): void => {
    onPoint(index);
  };
  zone.setInteractive({ useHandCursor: true });
  zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, point);
  if (isEager) {
    zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_MOVE, point);
  }
  return zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
    onTap(index);
  });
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
  /** Not every line has one. */
  readonly value: Label | null;
  readonly zone: Phaser.GameObjects.Zone;
}

/** What shows that a list goes on, and leads there when it is tapped. */
interface End {
  readonly arrow: Phaser.GameObjects.Image;
  readonly zone: Phaser.GameObjects.Zone;
}

/**
 * The lines of a menu with a cursor. Lines can also be pointed at and tapped.
 * When they do not all fit into the window, the list follows the cursor, and a
 * tap on either end shows more of it.
 */
export class MenuList extends Phaser.GameObjects.Container {
  #model: MenuModel;
  readonly #fits: number;
  readonly #rowHeight: number;
  readonly #cursor: Phaser.GameObjects.Image;
  /** Up and down, or nothing if every line fits. */
  readonly #ends: readonly End[];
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
    const room = window.height - top - THEME.space.window * 2 + 6;
    const isSnug = model.items.length === Math.floor(room / ROW_HEIGHT) + 1 && model.items.length * SNUG_ROW_HEIGHT <= room;
    this.#rowHeight = isSnug ? SNUG_ROW_HEIGHT : ROW_HEIGHT;
    this.#fits = Math.floor(room / this.#rowHeight);

    this.#rows = model.items.map((item, index) => {
      const label = new Label(scene, THEME.space.cursor, 0, item.label);
      const value = item.value === undefined ? null : new Label(scene, width, 0, item.value).setOrigin(1, 0);
      const zone = new Phaser.GameObjects.Zone(scene, width / 2, 0, width, this.#rowHeight);
      this.add([label, ...(value === null ? [] : [value]), pickable(zone, index, pointing)]);
      return { label, value, zone };
    });
    this.#cursor = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', 'ui/cursor').setOrigin(0, 0);
    this.add(this.#cursor);
    this.#ends = model.items.length > this.#fits ? this.#addEnds(width, pointing) : [];
    window.add(this);
    this.refresh();
  }

  #addEnds(width: number, pointing: Pointing): readonly [up: End, down: End] {
    const { scene } = this;
    const end = (arrowY: number, zoneY: number, lineBeyond: () => number): End => {
      const arrow = new Phaser.GameObjects.Image(scene, width, arrowY, 'sprites', 'ui/more');
      const zone = new Phaser.GameObjects.Zone(scene, width / 2, zoneY, width, EDGE);
      zone.setInteractive({ useHandCursor: true });
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
        pointing.onPoint(lineBeyond());
      });
      return { arrow: arrow.setOrigin(1, 0.5), zone };
    };
    const bottom = this.#fits * this.#rowHeight - 3;
    // Clear of the value at the end of the last line.
    const arrowBottom = bottom + 2;
    // One line stays in sight, so that nobody loses their place.
    const page = this.#fits - 1;
    const up = end(-4, -3 - EDGE / 2, () => Math.max(0, this.#model.follow(this.#fits) - page));
    const down = end(arrowBottom, bottom + EDGE / 2, () =>
      Math.min(this.#model.items.length - 1, this.#model.follow(this.#fits) + page * 2),
    );
    up.arrow.setFlipY(true);
    this.add([up.arrow, up.zone, down.arrow, down.zone]);
    return [up, down];
  }

  /** Goes on with another list of the very same lines, such as when a page has worked them out anew. */
  follow(model: MenuModel): this {
    this.#model = model;
    return this;
  }

  /** Shows where the cursor is. It hides while something else has to be picked first. */
  refresh(isActive = true): this {
    const { items, index: at } = this.#model;
    const first = this.#model.follow(this.#fits);
    this.#cursor.setPosition(0, (at - first) * this.#rowHeight - 1).setVisible(isActive);
    this.#rows.forEach(({ label, value, zone }, index) => {
      const y = (index - first) * this.#rowHeight;
      const isShown = index >= first && index < first + this.#fits;
      const isBlocked = items[index]?.reason !== undefined;
      const isSelected = index === at && !isBlocked;
      label.setY(y).setVisible(isShown).setTone(isBlocked ? 'quiet' : isSelected ? 'accent' : 'normal');
      value?.setY(y).setVisible(isShown).setTone(isSelected ? 'accent' : 'quiet');
      // What cannot be seen cannot be tapped either.
      zone.setY(y + 4).setVisible(isShown);
    });
    [first > 0, first + this.#fits < items.length].forEach((goesOn, index) => {
      this.#ends[index]?.arrow.setVisible(goesOn);
      this.#ends[index]?.zone.setVisible(goesOn);
    });
    return this;
  }
}
