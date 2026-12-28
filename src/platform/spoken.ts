/** The smallest letters that still count as large, in pixels. */
const SMALLEST = 20;
const STEP = 2;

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
  }

  /** Says something. An empty text says that there is nothing to tell any more. */
  say(text: string): void {
    this.#element.textContent = text;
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
    if (!this.#page.classList.contains('is-large')) {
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
