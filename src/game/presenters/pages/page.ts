import type { Save } from '../../../core/save/save';
import type { GameEvent } from '../../../core/state/events';
import type { Offer } from '../../../core/world/chart';
import type { Point } from '../../../core/world/direction';
import type { MenuAction } from '../../../platform/input/actions';
import type { Device } from '../../../platform/input/keys';
import { MenuModel, wrapAround, type MenuItem } from '../menu';
import { cardWords, type HeroCard } from '../party';

/** The pages that can be opened from another one. */
export type PageId = 'items' | 'equipment' | 'skills' | 'journal' | 'map' | 'save' | 'load' | 'settings' | 'keys' | 'touch';

/** Something the screen or the speakers have to do. */
export type PageSignal =
  | { readonly type: 'sound'; readonly soundId: string }
  | { readonly type: 'opened'; readonly page: PageId }
  /** The page is done. `events` have happened on it and still have to be shown. */
  | { readonly type: 'closed'; readonly events?: readonly GameEvent[] }
  /** Back to the title screen. */
  | { readonly type: 'quit' }
  /** Goes on with a saved game. */
  | { readonly type: 'loaded'; readonly save: Save }
  /** Hands the player a save as text. */
  | { readonly type: 'exported'; readonly text: string }
  /** Asks the player for a save as text. The answer goes to `receive`. */
  | { readonly type: 'importing' }
  /** Asks the player about a problem with the game. */
  | { readonly type: 'reporting' }
  /** Waits for the next key or button of a device, or stops waiting. It goes to `receive`. */
  | { readonly type: 'listening'; readonly to: Device | null }
  /** Lets the buttons on the screen be moved, or stops that. What becomes of each move goes to `receive`. */
  | { readonly type: 'moving'; readonly isAllowed: boolean };

/** A fact at the side of a page, such as a stat and what it would become. */
export interface Fact {
  readonly label: string;
  readonly value: string;
  /** What the value would become. */
  readonly next?: string;
  /** Whether that is better or worse. With nothing to become, `down` marks what there is too little of. */
  readonly trend?: 'up' | 'down';
}

/** A line of a small table, with a value for every column or a note in place of them all. */
export interface TableRow {
  readonly label: string;
  readonly values: readonly Omit<Fact, 'label'>[];
  readonly note?: string;
}

/** Facts of the same kind about several people, for when a list of them would be too long. */
export interface Table {
  /** What stands above the columns. */
  readonly heads: readonly string[];
  readonly rows: readonly TableRow[];
}

/** A small picture in a frame, for an award. */
export interface FramedPicture {
  readonly pictureId: string;
  readonly frameId: string;
  /** Whether there is only a shape to see, because nobody has earned a better look yet. */
  readonly isShape: boolean;
}

/** What stands at the side of a page. */
export type SideView =
  | {
      readonly kind: 'party';
      readonly heroes: readonly HeroCard[];
      /** The hero the cursor is on, if one is being picked. */
      readonly cursor: number | null;
    }
  | {
      readonly kind: 'facts';
      readonly title: string;
      /** Goes between the title and the facts. */
      readonly picture?: FramedPicture;
      readonly facts: readonly Fact[];
      /** Goes below the facts. */
      readonly table?: Table;
    }
  | {
      readonly kind: 'word';
      readonly title: string;
      /** One place for each letter, from left to right. */
      readonly places: readonly (PlacedLetter | null)[];
    }
  | {
      readonly kind: 'map';
      readonly title: string;
      /** The place in the picture, or null if nobody can draw one of it. */
      readonly mapId: string | null;
      readonly marks: readonly PlacedMark[];
      /** Where the party is, unless it is somewhere else. */
      readonly you: Point | null;
      /** The mark that the cursor is on. */
      readonly selected: number | null;
    };

/** A small picture on a map. */
export interface PlacedMark extends Point {
  readonly picture: Offer | 'way';
}

/** A letter of a word that is being put together. */
export interface PlacedLetter {
  readonly letter: string;
  /** How high it sounds, from 0 to 1. It is drawn as high as that. */
  readonly height: number;
}

/** A line of a list, with what the page says about it at the bottom. */
export interface PageRow extends MenuItem {
  readonly detail: string;
}

/** A question that has to be answered before anything else. */
export interface QuestionView {
  readonly text: string;
  readonly answers: MenuModel;
  /** What listeners hear before a single answer, which is not what the question asks for. */
  readonly lead?: string;
}

/** A number being picked. */
export interface StepperView {
  readonly label: string;
  readonly count: number;
  readonly most: number;
  /** What the number amounts to, such as a price. */
  readonly total: string;
}

/** Everything a page shows, from top to bottom and from left to right. */
export interface PageView {
  readonly title: string;
  readonly tabs: readonly string[];
  readonly tab: number;
  /** What stands at the right end of the bar, such as the gold. */
  readonly corner: string;
  readonly list: MenuModel<PageRow> | null;
  /** What to say when the list is empty. */
  readonly empty: string;
  readonly side: SideView | null;
  readonly detail: string;
  readonly question: QuestionView | null;
  readonly stepper: StepperView | null;
}

/** Something on a page that can be pointed at. */
export type PagePart = 'tab' | 'row' | 'hero' | 'answer';

/** Something on a page that can be clicked or tapped, besides what can be pointed at. */
export type PageButton = 'back' | 'less' | 'more' | 'accept';

interface Question extends QuestionView {
  readonly then: (answer: string) => readonly PageSignal[];
}

interface Stepper extends Omit<StepperView, 'total'> {
  readonly price: number;
  readonly then: (count: number) => readonly PageSignal[];
}

interface Picker {
  index: number;
  readonly count: number;
  readonly then: (hero: number) => readonly PageSignal[];
}

/** Makes a sound by name. */
export const sound = (soundId: string): PageSignal => ({ type: 'sound', soundId });

/** Stands for the name of something that nobody has found yet. */
export const UNKNOWN = '???';

const YES = 'yes';

/**
 * What all pages have in common: tabs, a list with a cursor, and on top of it a
 * question, a number or a hero to pick. A page only says what is in them.
 */
export abstract class Page {
  protected tab = 0;
  #list: MenuModel<PageRow> | null = null;
  /** The line the cursor begins on when the list is made. */
  #start = 0;
  #note: string | null = null;
  #question: Question | null = null;
  #stepper: Stepper | null = null;
  #picker: Picker | null = null;

  protected abstract readonly title: string;

  /** The lines of the list as they are now. */
  protected abstract rows(): readonly PageRow[];

  /** The player picked a line. */
  protected abstract pick(row: PageRow): readonly PageSignal[];

  /** What stands at the side. */
  protected abstract side(row: PageRow | null): SideView | null;

  protected tabs(): readonly string[] {
    return [];
  }

  protected corner(): string {
    return '';
  }

  /** What to say when the list is empty. */
  protected empty(): string {
    return 'Nothing here yet.';
  }

  /** The player pressed left or right on a page without tabs. */
  protected nudge(_row: PageRow, _by: 1 | -1): readonly PageSignal[] {
    return [];
  }

  /** The player wants to go back. */
  protected back(): readonly PageSignal[] {
    return [sound('cancel'), { type: 'closed' }];
  }

  /** What the player gave after `importing`, `listening` or `moving`. Most pages never ask for anything. */
  receive(_text: string): readonly PageSignal[] {
    return [];
  }

  /** What the page shows right now. */
  get view(): PageView {
    const list = this.#menu;
    const row = list?.selected ?? null;
    const side = this.side(row);
    const stepper = this.#stepper;
    return {
      title: this.title,
      tabs: this.tabs(),
      tab: this.tab,
      corner: this.corner(),
      list,
      empty: this.empty(),
      side:
        side?.kind === 'party' && this.#picker !== null
          ? { ...side, cursor: this.#picker.index }
          : side,
      detail: this.#note ?? row?.reason ?? row?.detail ?? '',
      question: this.#question,
      stepper:
        stepper === null ? null : { ...stepper, total: `${stepper.count * stepper.price} gold` },
    };
  }

  /** What it sounds like when the cursor has moved. */
  get cursorSound(): string {
    return 'cursor';
  }

  /** Reacts to a button. */
  press(action: MenuAction): readonly PageSignal[] {
    if (this.#question !== null) {
      return this.#answer(this.#question, action);
    }
    if (this.#stepper !== null) {
      return this.#step(this.#stepper, action);
    }
    if (this.#picker !== null) {
      return this.#pickHero(this.#picker, action);
    }
    return this.#useList(action);
  }

  /** Puts the cursor on something. Tells whether anything changed. */
  point(part: PagePart, index: number): boolean {
    if (!this.#isOpen(part)) {
      return false;
    }
    switch (part) {
      case 'answer':
        return (this.#question as Question).answers.select(index);
      case 'hero': {
        const picker = this.#picker as Picker;
        const hasMoved = picker.index !== index;
        this.#moveTo(picker, index);
        return hasMoved;
      }
      case 'tab':
        return this.#turnTo(index);
      case 'row': {
        const hasMoved = this.#menu?.select(index) ?? false;
        this.#note = hasMoved ? null : this.#note;
        return hasMoved;
      }
    }
  }

  /** Reacts to a click or a tap. What cannot be used right now is ignored. */
  tap(part: PagePart | PageButton, index = 0): readonly PageSignal[] {
    switch (part) {
      case 'back':
        return this.press('cancel');
      case 'less':
      case 'more':
      case 'accept': {
        const actions = { less: 'down', more: 'up', accept: 'confirm' } as const;
        return this.#stepper === null ? [] : this.press(actions[part]);
      }
      default: {
        if (!this.#isOpen(part)) {
          return [];
        }
        const hasMoved = this.point(part, index);
        if (part === 'tab') {
          return hasMoved ? [sound('cursor')] : [];
        }
        return this.press('confirm');
      }
    }
  }

  /** Whether a part of the page can be used right now. */
  #isOpen(part: PagePart): boolean {
    if (this.#question !== null) {
      return part === 'answer';
    }
    if (this.#stepper !== null) {
      return false;
    }
    return this.#picker === null ? part === 'row' || part === 'tab' : part === 'hero';
  }

  /** What was said about one hero does not hold for the next. */
  #moveTo(picker: Picker, index: number): void {
    if (picker.index !== index) {
      picker.index = index;
      this.#note = null;
    }
  }

  /** Says something at the bottom of the page until the cursor moves or a button is pressed. */
  protected say(text: string): void {
    this.#note = text;
  }

  /** Asks a question with two answers. */
  protected ask(text: string, yes: string, no: string, then: () => readonly PageSignal[]): void {
    const items = [
      { id: 'no', label: no },
      { id: YES, label: yes },
    ];
    this.#question = {
      text,
      answers: new MenuModel(items),
      then: (answer) => (answer === YES ? then() : []),
    };
  }

  /**
   * Asks for something that has to come from outside the page. The only answer
   * is the way out.
   *
   * @param lead What listeners hear before the answer.
   */
  protected askOutside(text: string, leave: string, then: () => readonly PageSignal[], lead = 'Or'): void {
    this.#question = { text, answers: new MenuModel([{ id: 'no', label: leave }]), lead, then };
  }

  /** Asks for a number of things that cost something each. */
  protected askCount(
    label: string,
    most: number,
    price: number,
    then: (count: number) => readonly PageSignal[],
  ): void {
    this.#stepper = { label, count: 1, most, price, then };
  }

  /** Lets the player pick heroes, one after the other, until they go back. */
  protected askHero(first: number, count: number, then: (hero: number) => readonly PageSignal[]): void {
    this.#picker = { index: first, count, then };
  }

  /** Stops picking heroes, or takes back a question. */
  protected stopAsking(): void {
    this.#picker = null;
    this.#question = null;
  }

  /** Makes the list anew, for when something else is in it. */
  protected startOver(line = 0): void {
    this.#list = null;
    this.#start = line;
    this.#note = null;
  }

  /** The list as it is now, with the cursor where it was. */
  get #menu(): MenuModel<PageRow> | null {
    const rows = this.rows();
    if (rows.length === 0) {
      this.#list = null;
    } else if (this.#list === null || !isSame(this.#list.items, rows)) {
      this.#list = this.#list?.with(rows) ?? new MenuModel(rows, this.#start);
    }
    return this.#list;
  }

  #useList(action: MenuAction): readonly PageSignal[] {
    const menu = this.#menu;
    switch (action) {
      case 'cancel':
        return this.back();
      case 'confirm': {
        if (menu === null) {
          return [];
        }
        // Whatever was said before gives way to the reason, if there is one.
        this.#note = null;
        return menu.selected.reason === undefined ? this.pick(menu.selected) : [sound('bump')];
      }
      case 'up':
      case 'down':
        if (menu?.move(action === 'up' ? -1 : 1) !== true) {
          return [];
        }
        this.#note = null;
        return [sound(this.cursorSound)];
      case 'left':
      case 'right': {
        const by = action === 'left' ? -1 : 1;
        const count = this.tabs().length;
        if (count === 0) {
          return menu === null ? [] : this.nudge(menu.selected, by);
        }
        return this.#turnTo(wrapAround(this.tab + by, count)) ? [sound('cursor')] : [];
      }
    }
  }

  #turnTo(tab: number): boolean {
    if (tab === this.tab) {
      return false;
    }
    this.tab = tab;
    this.startOver();
    return true;
  }

  #answer(question: Question, action: MenuAction): readonly PageSignal[] {
    if (action === 'confirm' || action === 'cancel') {
      this.#question = null;
      const answer = action === 'confirm' ? question.answers.selected.id : 'no';
      return [sound(answer === YES ? 'confirm' : 'cancel'), ...question.then(answer)];
    }
    const by = action === 'up' || action === 'left' ? -1 : 1;
    return question.answers.move(by) ? [sound('cursor')] : [];
  }

  #step(stepper: Stepper, action: MenuAction): readonly PageSignal[] {
    if (action === 'cancel') {
      this.#stepper = null;
      return [sound('cancel')];
    }
    if (action === 'confirm') {
      this.#stepper = null;
      return stepper.then(stepper.count);
    }
    const by = action === 'up' || action === 'right' ? 1 : -1;
    // Below one comes the most, as when a cursor leaves a list.
    const count = wrapAround(stepper.count - 1 + by, stepper.most) + 1;
    if (count === stepper.count) {
      return [];
    }
    this.#stepper = { ...stepper, count };
    return [sound('cursor')];
  }

  #pickHero(picker: Picker, action: MenuAction): readonly PageSignal[] {
    if (action === 'cancel') {
      this.#picker = null;
      return [sound('cancel')];
    }
    if (action === 'confirm') {
      return picker.then(picker.index);
    }
    const by = action === 'up' || action === 'left' ? -1 : 1;
    const index = wrapAround(picker.index + by, picker.count);
    if (index === picker.index) {
      return [];
    }
    this.#moveTo(picker, index);
    return [sound('cursor')];
  }
}

const isSame = (a: readonly PageRow[], b: readonly PageRow[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** A table as a list: every line says whom and what it is about. */
export const listOf = ({ heads, rows }: Table): readonly Fact[] =>
  rows.flatMap(({ label, values, note }): readonly Fact[] =>
    note === undefined
      ? values.map((value, index) => ({ label: `${label}: ${heads[index] as string}`, ...value }))
      : [{ label, value: note }],
  );

const allFacts = ({ facts, table }: Extract<SideView, { kind: 'facts' }>): readonly Fact[] =>
  table === undefined ? facts : [...facts, ...listOf(table)];

const factWords = ({ label, value, next }: Fact): string =>
  [label, value, next === undefined ? '' : `to ${next}`].filter(Boolean).join(' ');

/** Puts sentences after each other. Some of them already end with a full stop. */
const sentences = (...parts: readonly string[]): string =>
  parts
    .filter(Boolean)
    .map((part, index, all) => (index < all.length - 1 && !/[.!?]$/.test(part) ? `${part}.` : part))
    .join(' ');

/**
 * What stands at the side about the line the cursor is on, in words. That is
 * all of it when the line is what it is about, and otherwise what would change.
 */
const factsOf = ({ side, list }: PageView): string => {
  if (side?.kind !== 'facts' || list === null) {
    return '';
  }
  const { label, value } = list.selected;
  return allFacts(side)
    .filter((fact) => (side.title === label ? fact.label !== value : fact.next !== undefined))
    .map(factWords)
    .join(', ');
};

/**
 * What stands at the side no matter where the cursor is, in words. It is null
 * while something else is in front of it, or while it shows what would change.
 */
const sideOf = ({ side, corner, list, question, stepper }: PageView): string | null => {
  if (question !== null || stepper !== null) {
    return null;
  }
  if (side === null) {
    return '';
  }
  if (side.kind === 'party') {
    return side.cursor === null ? side.heroes.map((hero) => cardWords(hero, true)).join('. ') : null;
  }
  const { title } = side;
  if (side.kind === 'word') {
    const letters = side.places.flatMap((place) => (place === null ? [] : [place.letter]));
    return [title, ...letters, `${side.places.length - letters.length} to go`].join(', ');
  }
  if (side.kind === 'map') {
    // The list says what is marked on it. Some places have the same name as the region around them.
    return title === list?.selected.label || title === corner ? '' : `Map of ${title}`;
  }
  const facts = allFacts(side);
  if (facts.some(({ next }) => next !== undefined)) {
    return null;
  }
  return title === list?.selected.label ? '' : [title, ...facts.map(factWords)].join(', ');
};

/** What the cursor of a page is on, in words. */
const focusOf = (view: PageView): string => {
  const { list, empty, side, detail, question, stepper } = view;
  if (question !== null) {
    const { lead, answers } = question;
    return lead === undefined ? answers.selected.label : `${lead}: ${answers.selected.label}`;
  }
  if (stepper !== null) {
    return sentences(`${stepper.label}: ${stepper.count}`, stepper.total);
  }
  if (side?.kind === 'party' && side.cursor !== null) {
    return sentences(cardWords(side.heroes[side.cursor] as HeroCard), detail);
  }
  if (list === null) {
    return sentences(empty, detail);
  }
  const { value } = list.selected;
  const label = list.selected.label === UNKNOWN ? 'Unknown' : list.selected.label;
  return sentences(value === undefined ? label : `${label}: ${value}`, detail, factsOf(view));
};

/** Puts pages into words, for people who cannot see them. */
export class PageNarrator {
  #title = '';
  #tab = '';
  #question = '';
  #focus = '';
  #line = 0;
  #side = '';
  #about = '';

  /** The question that the last words belong to, or an empty text when they already held it. */
  get about(): string {
    return this.#about;
  }

  /** What to say now, or null when nothing is new. */
  tell(view: PageView): string | null {
    // What stands apart on the screen is told as sentences of its own.
    const title = sentences(view.title, ...view.corner.split(/ {2,}/));
    const tab = view.tabs[view.tab] ?? '';
    const question = view.question?.text ?? '';
    const focus = focusOf(view);
    const side = sideOf(view) ?? this.#side;
    const line = view.list?.index ?? 0;
    // Two lines can read the same. Their number tells that the cursor has moved.
    const place =
      focus === this.#focus && line !== this.#line ? `${line + 1} of ${view.list?.items.length}` : '';
    const isElsewhere = title !== this.#title || tab !== this.#tab || question !== this.#question;
    const news = [
      title === this.#title ? '' : title,
      tab === this.#tab ? '' : tab,
      question === this.#question ? '' : question,
      focus === this.#focus && place === '' && !isElsewhere ? '' : focus,
      isElsewhere ? '' : place,
      side === this.#side ? '' : side,
    ];
    this.#about = question === this.#question ? question : '';
    this.#title = title;
    this.#tab = tab;
    this.#question = question;
    this.#focus = focus;
    this.#line = line;
    this.#side = side;
    return sentences(...news) || null;
  }
}
