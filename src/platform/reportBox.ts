import { make, makeBox, type Box } from './box';
import { MOST_WORDS, type Report, type Sent } from './reports';

/** The words of the box, so that they stay with the other words of the game. */
export interface ReportWords {
  readonly title: string;
  readonly notice: string;
  /** Goes behind the notice when the player has to go to GitHub. */
  readonly account: string;
  readonly happened: string;
  readonly expected: string;
  readonly along: string;
  readonly send: string;
  readonly sending: string;
  readonly form: string;
  readonly copy: string;
  readonly close: string;
  /** What is said when nothing has been written. */
  readonly empty: string;
  /** What is said when the saved game has to be taken to GitHub by hand. */
  readonly byHand: string;
  readonly copied: string;
  readonly notCopied: string;
  readonly failed: Readonly<Record<'offline' | 'busy' | 'trouble', string>>;
  readonly thanksTitle: string;
  readonly thanks: string;
  readonly see: string;
}

/** The ways that a report can take. */
export interface ReportWays {
  /** Sends it directly. Null as long as there is no service that takes it. */
  readonly send: ((report: Report) => Promise<Sent>) | null;
  /** The address of a form on GitHub that has the report in it. */
  readonly form: (report: Report) => string;
  /** Finds the clipboard, which browsers leave out of pages that are not secure. */
  readonly clipboard: () => Pick<Clipboard, 'writeText'> | undefined;
}

/** A saved game that the player may add, and what is said about it. */
export interface AddedSave {
  readonly label: string;
  readonly text: string;
}

/**
 * A box of the page itself that asks what went wrong. What has been written stays
 * there until it is sent, also when the box is closed in between.
 */
export class ReportBox {
  readonly #box: Box;
  readonly #form: HTMLElement;
  readonly #happened: HTMLTextAreaElement;
  readonly #expected: HTMLTextAreaElement;
  readonly #facts: HTMLUListElement;
  readonly #tick: HTMLInputElement;
  readonly #tickLine: HTMLElement;
  readonly #tickWords: HTMLElement;
  readonly #hint: HTMLElement;
  readonly #status: HTMLElement;
  readonly #link: HTMLAnchorElement;
  readonly #copy: HTMLButtonElement;
  readonly #send: HTMLButtonElement;
  #save: AddedSave | null = null;
  #isSending = false;
  /** Whether the way through the service has been tried in vain. */
  #hasFailed = false;
  /** Where the last report is, until somebody writes the next one. */
  #address: string | null = null;

  constructor(
    parent: HTMLElement,
    private readonly words: ReportWords,
    private readonly ways: ReportWays,
  ) {
    const page = parent.ownerDocument;
    this.#box = makeBox(parent, 'report');
    this.#form = make(page, 'div');
    this.#form.className = 'form';
    // It moves along with the fields, because a small phone has no room for both.
    this.#form.append(make(page, 'p', ways.send === null ? `${words.notice} ${words.account}` : words.notice));
    this.#happened = this.#question(words.happened, 3);
    this.#expected = this.#question(words.expected, 2);
    this.#tickLine = make(page, 'label');
    this.#tickLine.className = 'tick';
    this.#tick = make(page, 'input');
    this.#tick.type = 'checkbox';
    this.#tickWords = make(page, 'span');
    this.#tickLine.append(this.#tick, this.#tickWords);
    this.#hint = make(page, 'p');
    this.#hint.setAttribute('aria-live', 'polite');
    this.#facts = make(page, 'ul');
    this.#form.append(this.#tickLine, this.#hint, make(page, 'p', words.along), this.#facts);
    this.#status = make(page, 'p');
    this.#status.setAttribute('role', 'status');

    this.#link = make(page, 'a');
    this.#link.target = '_blank';
    this.#link.rel = 'noopener';
    this.#link.addEventListener('click', (event) => {
      if (this.#address === null && !this.#isWritten()) {
        event.preventDefault();
      }
    });
    this.#copy = make(page, 'button', words.copy);
    this.#copy.addEventListener('click', () => {
      void this.#copySave();
    });
    this.#send = make(page, 'button');
    this.#send.addEventListener('click', () => {
      void this.#sendIt();
    });
    const close = make(page, 'button', words.close);
    close.addEventListener('click', () => {
      this.#box.dialog.close();
    });
    const buttons = make(page, 'div');
    buttons.className = 'buttons';
    buttons.append(this.#copy, this.#link, this.#send, close);

    this.#box.dialog.append(this.#form, this.#status, buttons);
    this.#form.addEventListener('input', ({ target }) => {
      this.#status.textContent = '';
      this.#draw();
      if (target === this.#tick) {
        this.#hint.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  /** Asks the player what went wrong. Is done when the box is closed. */
  async open(facts: readonly string[], save: AddedSave | null): Promise<void> {
    if (this.#address !== null) {
      this.#happened.value = '';
      this.#expected.value = '';
      this.#address = null;
    }
    this.#save = save;
    this.#tick.checked = false;
    this.#tickLine.hidden = save === null;
    this.#tickWords.textContent = save?.label ?? '';
    const page = this.#facts.ownerDocument;
    this.#facts.replaceChildren(...facts.map((fact) => make(page, 'li', fact)));
    this.#hasFailed = false;
    this.#status.textContent = '';
    this.#draw();
    this.#box.dialog.showModal();
    this.#happened.focus();
    await this.#box.closed();
  }

  get #report(): Report {
    return {
      happened: this.#happened.value,
      expected: this.#expected.value,
      facts: Array.from(this.#facts.children, (line) => line.textContent),
      save: this.#tick.checked ? (this.#save as AddedSave).text : null,
    };
  }

  #question(words: string, rows: number): HTMLTextAreaElement {
    const page = this.#form.ownerDocument;
    const label = make(page, 'label', words);
    const field = make(page, 'textarea');
    field.rows = rows;
    field.maxLength = MOST_WORDS;
    label.append(field);
    this.#form.append(label);
    return field;
  }

  /** Whether there is anything to send. Says so if there is not. */
  #isWritten(): boolean {
    if (this.#happened.value.trim() !== '') {
      return true;
    }
    this.#status.textContent = this.words.empty;
    this.#happened.focus();
    this.#makeRoom();
    return false;
  }

  /** What the box says takes room from the fields. This brings the first one back into sight. */
  #makeRoom(): void {
    this.#happened.scrollIntoView({ block: 'nearest' });
  }

  #draw(): void {
    const { words, ways } = this;
    const isSent = this.#address !== null;
    const needsForm = !this.#isSending && (ways.send === null || this.#hasFailed);
    const hasSave = needsForm && !isSent && this.#tick.checked;
    this.#box.title.textContent = isSent ? words.thanksTitle : words.title;
    this.#form.hidden = isSent;
    this.#link.textContent = isSent ? words.see : words.form;
    this.#link.href = this.#address ?? ways.form(this.#report);
    this.#link.hidden = !needsForm && !isSent;
    this.#copy.hidden = !hasSave;
    this.#hint.textContent = hasSave ? words.byHand : '';
    this.#send.hidden = ways.send === null || isSent;
    this.#send.textContent = this.#isSending ? words.sending : words.send;
  }

  async #sendIt(): Promise<void> {
    if (this.#isSending || !this.#isWritten()) {
      return;
    }
    this.#isSending = true;
    this.#status.textContent = '';
    this.#draw();
    const sent = await (this.ways.send as NonNullable<ReportWays['send']>)(this.#report);
    this.#isSending = false;
    if (sent.isSent) {
      this.#address = sent.address;
      this.#status.textContent = this.words.thanks;
    } else {
      this.#status.textContent = this.words.failed[sent.why];
      // Without a connection, GitHub cannot be reached either.
      this.#hasFailed = sent.why !== 'offline';
    }
    this.#draw();
    if (sent.isSent) {
      this.#link.focus();
    } else {
      this.#makeRoom();
    }
  }

  async #copySave(): Promise<void> {
    const { copied, notCopied } = this.words;
    const { text } = this.#save as AddedSave;
    try {
      await (this.ways.clipboard() as Pick<Clipboard, 'writeText'>).writeText(text);
      this.#status.textContent = copied;
    } catch {
      this.#status.textContent = notCopied;
    }
  }
}
