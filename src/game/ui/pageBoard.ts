import Phaser from 'phaser';

import type {
  Fact,
  PageButton,
  PagePart,
  PageView,
  QuestionView,
  SideView,
  StepperView,
  Table,
} from '../presenters/pages/page';
import { isCrowded } from '../presenters/party';
import { wrap, type FontWidths } from '../presenters/text';
import { VIEW } from '../presenters/view';
import { HeroRow } from './heroRow';
import { Label } from './label';
import { MenuList, menuSize, type Pointing } from './menuList';
import { textBlock } from './textBlock';
import { heroSpacing, THEME } from './theme';
import { Window } from './window';

const { window: padding, gap } = THEME.space;
const { lineHeight } = THEME.font;
const BAR_TEXT_Y = 7;
/** Between a value, the arrow behind it and what it becomes. */
const TREND_GAP = 4;
const ARROW_REACH = 12;
/** From the middle of a dialog to the middle of each of two answers next to each other. */
const ANSWER_REACH = 32;

/** What the board does with a mouse or a finger. */
export interface BoardHandlers {
  readonly onPoint: (part: PagePart, index: number) => void;
  readonly onTap: (part: PagePart | PageButton, index: number) => void;
}

/** Everything a page shows, drawn once. A page that has changed gets a new board. */
export class PageBoard extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    view: PageView,
    private readonly widths: FontWidths,
    private readonly handlers: BoardHandlers,
  ) {
    super(scene, 0, 0);
    scene.add.existing(this);
    const isPickingHero = view.side?.kind === 'party' && view.side.cursor !== null;
    this.#addBar(view);
    this.#addList(view, view.question === null && view.stepper === null && !isPickingHero);
    this.#addSide(view.side);
    this.#addDetail(view.detail);
    if (view.question !== null) {
      this.#addQuestion(view.question);
    }
    if (view.stepper !== null) {
      this.#addStepper(view.stepper);
    }
  }

  #window({ x, y, width, height }: Phaser.Types.Math.RectangleLike): Window {
    const window = new Window(this.scene, x, y, { width, height });
    this.add(window);
    return window;
  }

  /** A place that reacts to a mouse or a finger, as high as a line with some room around it. */
  #button(left: number, width: number, textY: number, onTap: () => void): Phaser.GameObjects.Zone {
    const y = textY + lineHeight / 2 - 1;
    const zone = new Phaser.GameObjects.Zone(this.scene, left + width / 2, y, width, lineHeight + 6);
    return zone
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, onTap);
  }

  /** Makes a label react to a mouse or a finger. */
  #listen(label: Label, onTap: () => void): Phaser.GameObjects.Zone {
    const left = label.x - label.width * label.originX - THEME.space.cursor / 2;
    return this.#button(left, label.width + THEME.space.cursor, label.y, onTap);
  }

  #pointingAt(part: PagePart): Pointing {
    return {
      onPoint: (index) => {
        this.handlers.onPoint(part, index);
      },
      onTap: (index) => {
        this.handlers.onTap(part, index);
      },
    };
  }

  #addBar({ title, tabs, tab, corner }: PageView): void {
    const bar = this.#window(THEME.page.bar);
    const back = new Phaser.GameObjects.Image(this.scene, padding, BAR_TEXT_Y + 1, 'sprites', 'ui/back');
    const name = new Label(this.scene, padding + THEME.space.cursor, BAR_TEXT_Y, title);
    bar.add([
      back.setOrigin(0, 0),
      name,
      // From the edge of the bar, so that the arrow belongs to it.
      this.#button(0, name.x + name.width + THEME.space.cursor / 2, BAR_TEXT_Y, () => {
        this.handlers.onTap('back', 0);
      }),
    ]);
    let x = name.x + Math.ceil(name.width) + THEME.page.tabGap * 2;
    tabs.forEach((text, index) => {
      const label = new Label(this.scene, x, BAR_TEXT_Y, text, index === tab ? 'accent' : 'quiet');
      bar.add([
        label,
        this.#listen(label, () => {
          this.handlers.onTap('tab', index);
        }),
      ]);
      if (index === tab) {
        const line = new Phaser.GameObjects.Graphics(this.scene, { x, y: BAR_TEXT_Y + lineHeight - 2 });
        bar.add(line.fillStyle(THEME.text.accent).fillRect(0, 0, Math.ceil(label.width) - 1, 1));
      }
      x += Math.ceil(label.width) + THEME.page.tabGap;
    });
    bar.add(new Label(this.scene, bar.width - padding, BAR_TEXT_Y, corner, 'quiet').setOrigin(1, 0));
  }

  #addList({ list, empty, side }: PageView, isActive: boolean): void {
    const { list: place, bar } = THEME.page;
    // With nothing at the side, the list has all the room to itself.
    const window = this.#window(side === null ? { ...place, width: bar.width } : place);
    if (list === null) {
      window.add([...textBlock(this.scene, this.widths, empty, this.#inside(window), 'quiet')]);
    } else {
      new MenuList(this.scene, window, list, this.#pointingAt('row')).refresh(isActive);
    }
  }

  #inside(window: Window): { readonly x: number; readonly y: number; readonly width: number } {
    return { x: padding, y: padding, width: window.width - padding * 2 };
  }

  #addSide(side: SideView | null): void {
    if (side === null) {
      return;
    }
    const window = this.#window(THEME.page.side);
    if (side.kind === 'party') {
      const heroHeight = heroSpacing(THEME.page, side.heroes.length);
      const layout = isCrowded(side.heroes.length) ? 'snug' : 'tall';
      side.heroes.forEach((hero, index) => {
        const row = new HeroRow(this.scene, padding, padding + index * heroHeight, layout);
        row.listen(index, window.width - padding * 2, heroHeight, this.#pointingAt('hero'));
        window.add(row.show(hero, index === side.cursor ? 'cursor' : null));
      });
      return;
    }
    window.add(new Label(this.scene, padding, padding, side.title, 'accent'));
    if (side.kind === 'word') {
      this.#addWord(window, side.places);
      return;
    }
    side.facts.forEach((fact, index) => {
      this.#addFact(window, fact, padding + (index + 1) * lineHeight);
    });
    if (side.table !== undefined) {
      this.#addTable(window, side.table, padding + (side.facts.length + 1) * lineHeight);
    }
  }

  /** The places for the letters of a word. The letters hang as high as they sound, like notes. */
  #addWord(window: Window, places: Extract<SideView, { kind: 'word' }>['places']): void {
    const { spacing, line, bottom, lift, rise } = THEME.page.word;
    const y = window.height - bottom;
    const left = (window.width - (places.length - 1) * spacing) / 2;
    const lines = new Phaser.GameObjects.Graphics(this.scene).fillStyle(THEME.text.quiet);
    window.add(lines);
    places.forEach((place, index) => {
      const x = Math.round(left + index * spacing);
      lines.fillRect(x - Math.floor(line / 2), y, line, 1);
      if (place !== null) {
        const label = new Label(this.scene, x, y - lift - place.height * rise, place.letter);
        window.add(label.setFontSize(THEME.font.large).setOrigin(0.5, 1));
      }
    });
  }

  #addFact(window: Window, { label, ...value }: Fact, y: number): void {
    window.add(new Label(this.scene, padding, y, label, 'quiet'));
    this.#addValue(window, value, window.width - padding, y);
  }

  /** One line for each hero, with every value below the head of its column. */
  #addTable(window: Window, { heads, rows }: Table, top: number): void {
    const end = window.width - padding;
    const endOf = (column: number): number => end - (heads.length - 1 - column) * THEME.page.column;
    heads.forEach((head, column) => {
      window.add(new Label(this.scene, endOf(column), top, head, 'quiet').setOrigin(1, 0));
    });
    rows.forEach(({ label, values, note }, index) => {
      const y = top + (index + 1) * lineHeight;
      window.add(new Label(this.scene, padding, y, label, 'quiet'));
      if (note !== undefined) {
        this.#addValue(window, { value: note }, end, y);
      }
      values.forEach((value, column) => {
        this.#addValue(window, value, endOf(column), y);
      });
    });
  }

  /** A value that ends at a place, with what it would become. */
  #addValue(window: Window, { value, next, trend }: Omit<Fact, 'label'>, right: number, y: number): void {
    if (next === undefined) {
      const tone = trend === 'down' ? 'worse' : 'normal';
      window.add(new Label(this.scene, right, y, value, tone).setOrigin(1, 0));
      return;
    }
    const isBetter = trend === 'up';
    const then = new Label(this.scene, right, y, next, isBetter ? 'better' : 'worse').setOrigin(1, 0);
    const picture = isBetter ? 'ui/up' : 'ui/down';
    const arrow = new Phaser.GameObjects.Image(this.scene, right - then.width - TREND_GAP, y + 2, 'sprites', picture);
    const now = new Label(this.scene, arrow.x - arrow.width - TREND_GAP, y, value).setOrigin(1, 0);
    window.add([then, arrow.setOrigin(1, 0), now]);
  }

  #addDetail(detail: string): void {
    const window = this.#window(THEME.page.detail);
    window.add([...textBlock(this.scene, this.widths, detail, this.#inside(window))]);
  }

  /** A window in the middle of the screen, in front of the page. */
  #dialog(width: number, height: number): Window {
    const veil = new Phaser.GameObjects.Graphics(this.scene);
    veil.fillStyle(THEME.window.shade, THEME.alpha.dim).fillRect(0, 0, VIEW.width, VIEW.height);
    this.add(veil);
    return this.#window({
      x: Math.round((VIEW.width - width) / 2),
      y: Math.round((VIEW.height - height) / 2),
      width,
      height,
    });
  }

  #addQuestion({ text, answers }: QuestionView): void {
    const width = THEME.menuWidth.question;
    const top = wrap(text, this.widths, width - padding * 2).length * lineHeight + gap;
    const { height } = menuSize(answers.items, this.widths);
    const window = this.#dialog(width, height + top);
    window.add([...textBlock(this.scene, this.widths, text, this.#inside(window))]);
    new MenuList(this.scene, window, answers, this.#pointingAt('answer'), top);
  }

  #addStepper({ label, count, most, total }: StepperView): void {
    const width = THEME.menuWidth.question;
    const window = this.#dialog(width, lineHeight * 4 + gap * 2 + padding * 2 - 3);
    const middle = width / 2;
    const countY = padding + lineHeight + gap;
    const number = new Label(this.scene, middle, countY, String(count), 'accent').setOrigin(0.5, 0);
    const tap = (part: PageButton) => () => {
      this.handlers.onTap(part, 0);
    };
    const arrow = (by: 1 | -1): Phaser.GameObjects.GameObject[] => {
      const x = middle + by * (number.width / 2 + ARROW_REACH);
      const image = new Phaser.GameObjects.Image(this.scene, 0, countY + 1, 'sprites', 'ui/back');
      return [
        image.setOrigin(0, 0).setX(Math.round(x - image.width / 2)).setFlipX(by > 0),
        this.#button(x - ARROW_REACH, ARROW_REACH * 2, countY, tap(by > 0 ? 'more' : 'less')),
      ];
    };
    const answerY = countY + lineHeight * 2 + gap;
    const cancel = new Label(this.scene, middle - ANSWER_REACH, answerY, 'Cancel').setOrigin(0.5, 0);
    const accept = new Label(this.scene, middle + ANSWER_REACH, answerY, 'OK', 'accent').setOrigin(0.5, 0);
    window.add([
      new Label(this.scene, padding, padding, label),
      new Label(this.scene, width - padding, padding, `Up to ${most}`, 'quiet').setOrigin(1, 0),
      number,
      ...arrow(-1),
      ...arrow(1),
      new Label(this.scene, middle, countY + lineHeight, total, 'quiet').setOrigin(0.5, 0),
      cancel,
      this.#listen(cancel, tap('back')),
      accept,
      this.#listen(accept, tap('accept')),
    ]);
  }
}
