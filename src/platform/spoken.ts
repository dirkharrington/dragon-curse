/** The smallest letters that still count as large, in pixels. */
const SMALLEST = 20;
const STEP = 2;
/** How much of what can be seen the keys for a page move on by. */
const PAGE = 0.8;
const PAGE_KEYS: Readonly<Record<string, 1 | -1>> = { PageDown: 1, PageUp: -1 };

/**
 * What the game says in words. Screen readers read it out. Whoever wants large
 * letters sees the same words below the picture.
 */
export class Spoken {
  readonly #element: HTMLElement;
  readonly #page: HTMLElement;

  /**
   * Takes over the place where the words go.
   *
   * @param element Where the words go.
   * @param page What gets the class `is-large` while the letters are large.
   */
  constructor(element: HTMLElement, page: HTMLElement) {
    this.#element = element;
    this.#page = page;
    // The place for the words changes when a phone is turned, for example.
    new ResizeObserver(() => {
      this.#fit();
    }).observe(element);
    element.ownerDocument.addEventListener('keydown', (event) => {
      const way = PAGE_KEYS[event.code];
      const isPlain = !event.ctrlKey && !event.altKey && !event.metaKey;
      if (way !== undefined && isPlain && this.#isLarge) {
        event.preventDefault();
        element.scrollBy({ top: way * PAGE * element.clientHeight });
      }
    });
  }

  get #isLarge(): boolean {
    return this.#page.classList.contains('is-large');
  }

  /**
   * Says something. An empty text says that there is nothing to tell any more.
   *
   * @param about What it belongs to. It stands before large letters, and screen readers leave it out.
   */
  say(text: string, about = ''): void {
    if (about === '' || !this.#isLarge) {
      this.#element.textContent = text;
    } else {
      const before = this.#element.ownerDocument.createElement('span');
      before.setAttribute('aria-hidden', 'true');
      // A question ends as questions do. A name needs something to tell it from the next one.
      before.textContent = `${about}${/[\p{L}\p{N}]$/u.test(about) ? ':' : ''} `;
      this.#element.replaceChildren(before, text);
    }
    this.#fit();
  }

  /** Shows the words in large letters, or leaves them to screen readers. */
  enlarge(isLarge: boolean): void {
    this.#page.classList.toggle('is-large', isLarge);
    this.#fit();
  }

  /** Makes the letters of a long text smaller, step by step, until all of it can be seen. */
  #fit(): void {
    const { style, ownerDocument } = this.#element;
    style.fontSize = '';
    if (!this.#isLarge) {
      return;
    }
    this.#element.scrollTop = 0;
    const view = ownerDocument.defaultView as Window;
    let size = Number.parseFloat(view.getComputedStyle(this.#element).fontSize);
    while (size > SMALLEST && this.#element.scrollHeight > this.#element.clientHeight) {
      size = Math.max(SMALLEST, size - STEP);
      style.fontSize = `${size}px`;
    }
  }
}
