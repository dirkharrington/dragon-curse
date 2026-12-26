import Phaser from 'phaser';

import { LINES_PER_PAGE, type DialogueModel } from '../presenters/dialogue';
import type { MenuModel } from '../presenters/menu';
import { measure, type FontWidths } from '../presenters/text';
import { VIEW } from '../presenters/view';
import { Label } from './label';
import { MenuList, menuSize, type Pointing } from './menuList';
import { isLit, THEME } from './theme';
import { Window } from './window';

const { screen, window: padding, gap } = THEME.space;
const WIDTH = VIEW.width - screen * 2;
const HEIGHT = LINES_PER_PAGE * THEME.font.lineHeight + padding * 2 - 3;
const TOP = VIEW.height - screen - HEIGHT;
const NAME_HEIGHT = THEME.font.lineHeight + 7;
/** How far everything moves to have the box at the top of the screen. */
const TO_TOP = screen + NAME_HEIGHT - 3 - TOP;

interface Answers {
  readonly model: MenuModel;
  readonly window: Window;
  readonly list: MenuList;
}

/** Shows what a `DialogueModel` holds: the speaker, the text and the answers. */
export class DialogueBox extends Phaser.GameObjects.Container {
  readonly #lines: readonly Label[];
  readonly #more: Phaser.GameObjects.Image;
  readonly #nameWindow: Window;
  readonly #name: Label;
  #answers: Answers | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly widths: FontWidths,
    /** Makes the answers react to a mouse or a finger. */
    private readonly pointingAt: (menu: MenuModel) => Pointing,
  ) {
    super(scene, 0, 0);
    const box = new Window(scene, screen, TOP, { width: WIDTH, height: HEIGHT });
    this.#lines = Array.from(
      { length: LINES_PER_PAGE },
      (_line, index) => new Label(scene, padding, padding + index * THEME.font.lineHeight, ''),
    );
    const { right, bottom } = THEME.more;
    this.#more = new Phaser.GameObjects.Image(scene, WIDTH - right, HEIGHT - bottom, 'sprites', 'ui/more');
    box.add([...this.#lines, this.#more]);

    this.#nameWindow = new Window(scene, screen + 6, TOP - NAME_HEIGHT + 3, { width: 60, height: NAME_HEIGHT });
    this.#name = new Label(scene, padding - 1, 6, '', 'accent');
    this.#nameWindow.add(this.#name);

    this.add([box, this.#nameWindow]);
    this.setDepth(THEME.depth.hud).setVisible(false);
    scene.add.existing(this);
  }

  /** Brings the screen in line with the model. Call it every frame. */
  sync(model: DialogueModel, now: number, isOnTop: boolean): void {
    this.setVisible(model.isOpen).setY(isOnTop ? TO_TOP : 0);
    this.#syncAnswers(model.menu);
    if (!model.isOpen) {
      return;
    }
    const shown = model.lines;
    this.#lines.forEach((label, index) => {
      label.setText(shown[index] ?? '');
    });
    this.#more.setVisible(model.isPageComplete && model.menu === null && isLit(now));

    const speaker = model.speaker ?? '';
    this.#nameWindow.setVisible(speaker !== '');
    if (speaker !== '' && this.#name.text !== speaker) {
      this.#name.setText(speaker);
      this.#nameWindow.resize({
        width: measure(speaker, this.widths) + padding * 2 - 3,
        height: NAME_HEIGHT,
      });
    }
  }

  #syncAnswers(model: MenuModel | null): void {
    if (this.#answers?.model !== model) {
      this.#answers?.window.destroy();
      this.#answers = model === null ? null : this.#makeAnswers(model);
    }
    this.#answers?.list.refresh();
  }

  #makeAnswers(model: MenuModel): Answers {
    const size = menuSize(model.items, this.widths);
    const window = new Window(
      this.scene,
      VIEW.width - screen - size.width,
      // Below the box when there is no room above it.
      this.y === 0 ? TOP - gap - size.height : TOP + HEIGHT + gap,
      size,
    );
    const list = new MenuList(this.scene, window, model, this.pointingAt(model));
    this.add(window);
    return { model, window, list };
  }
}
