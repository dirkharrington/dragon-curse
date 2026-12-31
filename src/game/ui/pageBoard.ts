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
import type { Dot } from '../presenters/chart';
import { isCrowded } from '../presenters/party';
import { measure, wrap, type FontWidths } from '../presenters/text';
import { tabsInSight, VIEW } from '../presenters/view';
import { AwardPicture } from './awardPicture';
import { ChartView } from './chartView';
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
/** How far beside a label a finger still hits it. */
const TAB_REACH = THEME.space.cursor / 2;
/** From the middle of a dialog to the middle of each of two answers next to each other. */
const ANSWER_REACH = 32;

/** What the board does with a mouse or a finger. */
export interface BoardHandlers {
  readonly onPoint: (part: PagePart, index: number) => void;
  readonly onTap: (part: PagePart | PageButton, index: number) => void;
  /** Draws a place from far away. */
  readonly chartOf: (mapId: string) => readonly (readonly Dot[])[];
}

/** The parts of a page, from back to front. The dialog is a question, or how many of something. */
const PARTS = ['bar', 'list', 'side', 'detail', 'dialog'] as const;

/**
 * What the side has to be built again for. The same number of heroes stays where it is, whatever
 * happens to them, and a map does when the cursor moves on to another mark.
 */
const lasting = (side: SideView | null): unknown =>
  side?.kind === 'party' ? side.heroes.length : side?.kind === 'map' ? { ...side, selected: null } : side;

/** One of them: where it goes, and what it was built from. */
interface Part {
  readonly place: Phaser.GameObjects.Container;
  content: string;
}

/**
 * Everything a page shows. Only those parts are built again that have to show something
 * else, so most of the page stays when the cursor moves.
 */
export class PageBoard extends Phaser.GameObjects.Container {
  readonly #parts: Readonly<Record<(typeof PARTS)[number], Part>>;
  #list: MenuList | null = null;
  #heroes: readonly HeroRow[] = [];
  #chart: ChartView | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly widths: FontWidths,
    private readonly handlers: BoardHandlers,
  ) {
    super(scene, 0, 0);
    scene.add.existing(this);
    const part = (): Part => ({ place: new Phaser.GameObjects.Container(scene), content: '' });
    this.#parts = { bar: part(), list: part(), side: part(), detail: part(), dialog: part() };
    this.add(PARTS.map((name) => this.#parts[name].place));
  }

  /** Shows a page, or how it has changed. */
  show(view: PageView): this {
    const { title, tabs, tab, corner, list, empty, side, detail, question, stepper } = view;
    this.#build('bar', [title, tabs, tab, corner], (place) => {
      this.#addBar(place, view);
    });

    this.#build('list', [list?.items ?? empty, side === null], (place) => {
      this.#addList(place, view);
    });
    const isPickingHero = side?.kind === 'party' && side.cursor !== null;
    if (list !== null) {
      this.#list?.follow(list).refresh(question === null && stepper === null && !isPickingHero);
    }

    this.#build('side', lasting(side), (place) => {
      this.#addSide(place, side);
    });
    if (side?.kind === 'map') {
      this.#chart?.select(side.selected);
    }
    if (side?.kind === 'party') {
      side.heroes.forEach((hero, index) => {
        this.#heroes[index]?.show(hero, index === side.cursor ? 'cursor' : null);
      });
    }

    const isNarrow = side?.kind === 'map';
    this.#build('detail', [detail, isNarrow], (place) => {
      this.#addDetail(place, detail, isNarrow);
    });

    const { text, answers } = question ?? {};
    this.#build('dialog', [text, answers?.items, answers?.index, stepper], (place) => {
      if (question !== null) {
        this.#addQuestion(place, question);
      }
      if (stepper !== null) {
        this.#addStepper(place, stepper);
      }
    });
    return this;
  }

  /** Builds a part, unless it shows the very same already. */
  #build(
    name: (typeof PARTS)[number],
    content: unknown,
    build: (place: Phaser.GameObjects.Container) => void,
  ): void {
    const part = this.#parts[name];
    const next = JSON.stringify(content);
    if (next !== part.content) {
      part.content = next;
      build(part.place.removeAll(true));
    }
  }

  #window(place: Phaser.GameObjects.Container, rect: Phaser.Types.Math.RectangleLike): Window {
    const { x, y, width, height } = rect;
    const window = new Window(this.scene, x, y, { width, height });
    place.add(window);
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
    const left = label.x - label.width * label.originX - TAB_REACH;
    return this.#button(left, label.width + TAB_REACH * 2, label.y, onTap);
  }

  #pointingAt(part: PagePart): Pointing {
    return {
      isEager: true,
      onPoint: (index) => {
        this.handlers.onPoint(part, index);
      },
      onTap: (index) => {
        this.handlers.onTap(part, index);
      },
    };
  }

  #addBar(place: Phaser.GameObjects.Container, { title, tabs, tab, corner }: PageView): void {
    const bar = this.#window(place, THEME.page.bar);
    const back = new Phaser.GameObjects.Image(this.scene, padding, BAR_TEXT_Y + 1, 'sprites', 'ui/back');
    const name = new Label(this.scene, padding + THEME.space.cursor, BAR_TEXT_Y, title);
    bar.add([
      back.setOrigin(0, 0),
      name,
      // From the edge of the bar, so that the arrow belongs to it.
      this.#button(0, name.x + name.width + TAB_REACH, BAR_TEXT_Y, () => {
        this.handlers.onTap('back', 0);
      }),
    ]);
    const count = new Label(this.scene, bar.width - padding, BAR_TEXT_Y, corner, 'quiet').setOrigin(1, 0);
    bar.add(count);
    this.#addTabs(bar, tabs, tab, {
      left: name.x + Math.ceil(name.width) + THEME.page.tabGap * 2,
      right: count.x - Math.ceil(count.width) - THEME.page.tabGap,
    });
  }

  /** The tabs, or those around the chosen one if there is no room for all of them. An arrow leads on to the others. */
  #addTabs(bar: Window, tabs: readonly string[], tab: number, { left, right }: { left: number; right: number }): void {
    const { tabGap } = THEME.page;
    const lengths = tabs.map((text) => Math.ceil(measure(text, this.widths)));
    const { first, end } = tabsInSight(lengths, tab, { room: right - left, gap: tabGap, arrow: ARROW_REACH });
    // An arrow can be hit right up to where the tab beside it begins, and as far away on the other side.
    const addArrow = (x: number, reach: number, isRight: boolean, to: number): void => {
      const arrow = new Phaser.GameObjects.Image(this.scene, x, BAR_TEXT_Y + 1, 'sprites', 'ui/back');
      bar.add([
        arrow.setOrigin(0, 0).setFlipX(isRight),
        this.#button(reach, ARROW_REACH * 2, BAR_TEXT_Y, () => {
          this.handlers.onTap('tab', to);
        }),
      ]);
    };
    let x = left;
    if (first > 0) {
      x += ARROW_REACH;
      addArrow(left, x - TAB_REACH - ARROW_REACH * 2, false, first - 1);
    }
    tabs.slice(first, end).forEach((text, place) => {
      const index = first + place;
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
      x += Math.ceil(label.width) + tabGap;
    });
    if (end < tabs.length) {
      addArrow(x - tabGap / 2, x - tabGap + TAB_REACH, true, end);
    }
  }

  #addList(place: Phaser.GameObjects.Container, { list, empty, side }: PageView): void {
    const { list: room, bar } = THEME.page;
    // With nothing at the side, the list has all the room to itself.
    const window = this.#window(place, side === null ? { ...room, width: bar.width } : room);
    this.#list = null;
    if (list === null) {
      window.add([...textBlock(this.scene, this.widths, empty, this.#inside(window), 'quiet')]);
    } else {
      this.#list = new MenuList(this.scene, window, list, this.#pointingAt('row'));
    }
  }

  #inside(window: Window): { readonly x: number; readonly y: number; readonly width: number } {
    return { x: padding, y: padding, width: window.width - padding * 2 };
  }

  #addSide(place: Phaser.GameObjects.Container, side: SideView | null): void {
    this.#heroes = [];
    this.#chart = null;
    if (side === null) {
      return;
    }
    const window = this.#window(place, side.kind === 'map' ? THEME.page.map.side : THEME.page.side);
    if (side.kind === 'party') {
      const heroHeight = heroSpacing(THEME.page, side.heroes.length);
      const layout = isCrowded(side.heroes.length) ? 'snug' : 'tall';
      this.#heroes = side.heroes.map((_hero, index) => {
        const row = new HeroRow(this.scene, padding, padding + index * heroHeight, layout);
        row.listen(index, window.width - padding * 2, heroHeight, this.#pointingAt('hero'));
        window.add(row);
        return row;
      });
      return;
    }
    window.add(new Label(this.scene, padding, padding, side.title, 'accent'));
    if (side.kind === 'word') {
      this.#addWord(window, side.places);
      return;
    }
    if (side.kind === 'map') {
      this.#addChart(window, side);
      return;
    }
    let y = padding + lineHeight;
    if (side.picture !== undefined) {
      const picture = new AwardPicture(this.scene, 0, y + gap, side.picture);
      window.add(picture.setX((window.width - picture.width) / 2));
      y = picture.y + picture.height + gap;
    }
    for (const fact of side.facts) {
      this.#addFact(window, fact, y);
      y += lineHeight;
    }
    if (side.table !== undefined) {
      this.#addTable(window, side.table, y);
    }
  }

  /** A place from far away, in the middle of the room below its name. */
  #addChart(window: Window, side: Extract<SideView, { kind: 'map' }>): void {
    if (side.mapId === null) {
      return;
    }
    const top = padding + lineHeight;
    const middle = Math.round((top + window.height - padding) / 2);
    const rows = this.handlers.chartOf(side.mapId);
    this.#chart = new ChartView(this.scene, Math.round(window.width / 2), middle, rows, side);
    window.add(this.#chart);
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

  #addDetail(place: Phaser.GameObjects.Container, detail: string, isNarrow: boolean): void {
    const { detail: room, list } = THEME.page;
    const window = this.#window(place, isNarrow ? { ...room, width: list.width } : room);
    window.add([...textBlock(this.scene, this.widths, detail, this.#inside(window))]);
  }

  /** A window in the middle of the screen, in front of the page. */
  #dialog(place: Phaser.GameObjects.Container, width: number, height: number): Window {
    const veil = new Phaser.GameObjects.Graphics(this.scene);
    veil.fillStyle(THEME.window.shade, THEME.alpha.dim).fillRect(0, 0, VIEW.width, VIEW.height);
    place.add(veil);
    return this.#window(place, {
      x: Math.round((VIEW.width - width) / 2),
      y: Math.round((VIEW.height - height) / 2),
      width,
      height,
    });
  }

  #addQuestion(place: Phaser.GameObjects.Container, { text, answers }: QuestionView): void {
    const width = THEME.menuWidth.question;
    const top = wrap(text, this.widths, width - padding * 2).length * lineHeight + gap;
    const { height } = menuSize(answers.items, this.widths);
    const window = this.#dialog(place, width, height + top);
    window.add([...textBlock(this.scene, this.widths, text, this.#inside(window))]);
    new MenuList(this.scene, window, answers, this.#pointingAt('answer'), top);
  }

  #addStepper(place: Phaser.GameObjects.Container, { label, count, most, total }: StepperView): void {
    const width = THEME.menuWidth.question;
    const window = this.#dialog(place, width, lineHeight * 4 + gap * 2 + padding * 2 - 3);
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
