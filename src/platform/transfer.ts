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
  readonly #dialog: HTMLDialogElement;
  readonly #title: HTMLElement;
  readonly #help: HTMLElement;
  readonly #field: HTMLTextAreaElement;
  readonly #go: HTMLButtonElement;
  readonly #close: HTMLButtonElement;

  constructor(
    parent: HTMLElement,
    private readonly words: TransferWords,
    /** Finds the clipboard, which browsers leave out of pages that are not secure. */
    private readonly clipboard: () => Pick<Clipboard, 'writeText'> | undefined,
  ) {
    const { ownerDocument } = parent;
    this.#dialog = ownerDocument.createElement('dialog');
    this.#dialog.className = 'transfer';
    this.#title = ownerDocument.createElement('h2');
    this.#title.id = 'transfer-title';
    this.#help = ownerDocument.createElement('p');
    this.#help.setAttribute('role', 'status');
    this.#field = ownerDocument.createElement('textarea');
    this.#field.rows = 6;
    this.#field.spellcheck = false;
    this.#field.setAttribute('aria-labelledby', this.#title.id);
    this.#go = ownerDocument.createElement('button');
    this.#close = ownerDocument.createElement('button');
    this.#close.textContent = words.close;
    const buttons = ownerDocument.createElement('div');
    buttons.append(this.#go, this.#close);
    this.#dialog.setAttribute('aria-labelledby', this.#title.id);
    this.#dialog.append(this.#title, this.#help, this.#field, buttons);
    for (const type of ['keydown', 'keyup', 'pointerup'] as const) {
      // What is typed here is not meant for the game.
      this.#dialog.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    }
    this.#close.addEventListener('click', () => {
      this.#dialog.close();
    });
    parent.append(this.#dialog);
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
    await this.#closed();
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
      this.#dialog.close();
    };
    await this.#closed();
    return answer;
  }

  #open(title: string, help: string, text: string, go: string): void {
    this.#title.textContent = title;
    this.#help.textContent = help;
    this.#field.value = text;
    this.#go.textContent = go;
    this.#dialog.showModal();
  }

  #closed(): Promise<void> {
    return new Promise((resolve) => {
      this.#dialog.addEventListener(
        'close',
        () => {
          resolve();
        },
        { once: true },
      );
    });
  }
}
