import { MenuModel } from './menu';
import { paginate, wrap, type FontWidths } from './text';

/** How many lines fit into the dialogue box. */
export const LINES_PER_PAGE = 3;

/** Something to show in the dialogue box. */
export interface Message {
  readonly speaker: string | null;
  readonly text: string;
  /** The answers to pick from, if it is a question. */
  readonly options?: readonly string[];
}

/** What pressing the button did. */
export type DialogueStep =
  /** The rest of the page appeared at once. */
  | { readonly type: 'revealed' }
  /** The next page of the same message is showing. */
  | { readonly type: 'turned' }
  | { readonly type: 'finished' }
  | { readonly type: 'chosen'; readonly option: number }
  /** There was nothing to press the button for. */
  | { readonly type: 'ignored' };

/** The dialogue box: letters appear one by one, page after page. */
export class DialogueModel {
  #speaker: string | null = null;
  #pages: readonly (readonly string[])[] = [];
  #page = 0;
  #shown = 0;
  #options: readonly string[] = [];
  #menu: MenuModel | null = null;

  constructor(
    private readonly widths: FontWidths,
    private readonly lineWidth: number,
  ) {}

  /** Whether the box is on the screen. */
  get isOpen(): boolean {
    return this.#pages.length > 0;
  }

  /** Who is speaking, or null for narration. */
  get speaker(): string | null {
    return this.#speaker;
  }

  /** The letters that have appeared so far, line by line. */
  get lines(): readonly string[] {
    let left = Math.floor(this.#shown);
    return this.#current.map((line) => {
      const part = line.slice(0, left);
      left = Math.max(0, left - line.length);
      return part;
    });
  }

  /** Everything on the page, including the letters still to come. */
  get pageText(): string {
    return this.#current.join(' ');
  }

  /** Whether the whole page is showing. */
  get isPageComplete(): boolean {
    return this.#shown >= this.#length;
  }

  /** The answers, once the question has been shown in full. */
  get menu(): MenuModel | null {
    return this.#menu;
  }

  /** Shows a message from its first letter. */
  show(message: Message): void {
    this.#speaker = message.speaker;
    this.#pages = paginate(wrap(message.text, this.widths, this.lineWidth), LINES_PER_PAGE);
    this.#options = message.options ?? [];
    this.#page = 0;
    this.#shown = 0;
    this.#menu = null;
  }

  /** Takes the box off the screen. */
  close(): void {
    this.#pages = [];
    this.#menu = null;
  }

  /** Lets time pass. Tells whether new letters appeared. */
  update(ms: number, lettersPerSecond: number): boolean {
    if (!this.isOpen || this.isPageComplete) {
      return false;
    }
    const before = Math.floor(this.#shown);
    // Without the check, no time at all would be multiplied by an endless speed.
    const letters = Number.isFinite(lettersPerSecond) ? (ms / 1000) * lettersPerSecond : Infinity;
    this.#shown = Math.min(this.#length, this.#shown + letters);
    this.#offerAnswers();
    return Math.floor(this.#shown) > before;
  }

  /** Handles the button: shows the rest, turns the page, answers or finishes. */
  confirm(): DialogueStep {
    if (!this.isOpen) {
      return { type: 'ignored' };
    }
    if (!this.isPageComplete) {
      this.#shown = this.#length;
      this.#offerAnswers();
      return { type: 'revealed' };
    }
    if (this.#menu !== null) {
      return { type: 'chosen', option: this.#menu.index };
    }
    if (this.#page < this.#pages.length - 1) {
      this.#page += 1;
      this.#shown = 0;
      return { type: 'turned' };
    }
    return { type: 'finished' };
  }

  get #current(): readonly string[] {
    return this.#pages[this.#page] ?? [];
  }

  get #length(): number {
    return this.#current.reduce((sum, line) => sum + line.length, 0);
  }

  #offerAnswers(): void {
    const isLastPage = this.#page === this.#pages.length - 1;
    if (this.#options.length > 0 && isLastPage && this.isPageComplete) {
      this.#menu = new MenuModel(this.#options.map((label) => ({ id: label, label })));
    }
  }
}
