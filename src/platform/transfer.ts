import { make, makeBox, type Box } from './box';

/** The words of the box, so that they stay with the other words of the game. */
export interface TransferWords {
  readonly showTitle: string;
  readonly showHelp: string;
  readonly copy: string;
  readonly copied: string;
  readonly notCopied: string;
  readonly close: string;
  readonly askTitle: string;
  readonly askHelp: string;
  readonly go: string;
}

/**
 * A box of the page itself, with a text to copy or to paste. The game draws its
 * own screens, but browsers only let people copy and paste in their own fields.
 */
export class TransferBox {
  readonly #box: Box;
  readonly #help: HTMLElement;
  readonly #field: HTMLTextAreaElement;
  readonly #go: HTMLButtonElement;

  constructor(
    parent: HTMLElement,
    private readonly words: TransferWords,
    /** Finds the clipboard, which browsers leave out of pages that are not secure. */
    private readonly clipboard: () => Pick<Clipboard, 'writeText'> | undefined,
  ) {
    const { ownerDocument } = parent;
    this.#box = makeBox(parent, 'transfer');
    const { dialog, title } = this.#box;
    this.#help = make(ownerDocument, 'p');
    this.#help.setAttribute('role', 'status');
    this.#field = make(ownerDocument, 'textarea');
    this.#field.rows = 6;
    this.#field.spellcheck = false;
    this.#field.setAttribute('aria-labelledby', title.id);
    this.#go = make(ownerDocument, 'button');
    const close = make(ownerDocument, 'button', words.close);
    close.addEventListener('click', () => {
      dialog.close();
    });
    const buttons = make(ownerDocument, 'div');
    buttons.className = 'buttons';
    buttons.append(this.#go, close);
    dialog.append(this.#help, this.#field, buttons);
  }

  /** Shows a text to copy, until the box is closed. */
  async show(text: string): Promise<void> {
    const { showTitle, showHelp, copy, copied, notCopied } = this.words;
    this.#open(showTitle, showHelp, text, copy);
    this.#field.readOnly = true;
    this.#field.select();
    this.#go.onclick = () => {
      this.#field.select();
      const copying = this.clipboard()?.writeText(text) ?? Promise.reject(new Error('No clipboard'));
      copying.then(
        () => {
          this.#help.textContent = copied;
        },
        () => {
          this.#help.textContent = notCopied;
        },
      );
    };
    await this.#box.closed();
  }

  /** Asks for a text. Gives null when the box is closed without one. */
  async ask(): Promise<string | null> {
    const { askTitle, askHelp, go } = this.words;
    this.#open(askTitle, askHelp, '', go);
    this.#field.readOnly = false;
    this.#field.focus();
    let answer: string | null = null;
    this.#go.onclick = () => {
      answer = this.#field.value;
      this.#box.dialog.close();
    };
    await this.#box.closed();
    return answer;
  }

  #open(title: string, help: string, text: string, go: string): void {
    this.#box.title.textContent = title;
    this.#help.textContent = help;
    this.#field.value = text;
    this.#go.textContent = go;
    this.#box.dialog.showModal();
  }
}
