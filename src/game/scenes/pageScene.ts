import Phaser from 'phaser';

import type { GameEvent } from '../../core/state/events';
import { ACTIONS } from '../../platform/input/actions';
import type { Device } from '../../platform/input/keys';
import { PageNarrator, type Page, type PageSignal } from '../presenters/pages/page';
import { VIEW } from '../presenters/view';
import type { AnyPageId, Services } from '../services';
import { PageBoard } from '../ui/pageBoard';
import { THEME } from '../ui/theme';
import { SCENES } from './keys';

/** What to open, and which screen to go back to. */
export interface PageOpening {
  readonly page: AnyPageId;
  readonly from: string;
}

/** What the last page leaves behind for the screen below it. */
export interface PageClosing {
  readonly events: readonly GameEvent[] | undefined;
}

/** The pages of the menu, each on top of the one it was opened from. */
export class PageScene extends Phaser.Scene {
  #opening!: PageOpening;
  #pages: Page[] = [];
  #board: PageBoard | null = null;
  #narrator = new PageNarrator();
  /** Whether the page waits for the box to copy from or to paste into. */
  #isWaiting = false;

  constructor(private readonly services: Services) {
    super(SCENES.page);
  }

  init(opening: PageOpening): void {
    this.#opening = opening;
  }

  create(): void {
    this.#board = null;
    this.#isWaiting = false;
    this.#narrator = new PageNarrator();
    this.#pages = [this.services.makePage(this.#opening.page)];
    this.services.actions.stopRepeating();
    this.add
      .graphics()
      .fillStyle(THEME.window.shade, THEME.alpha.veil)
      .fillRect(0, 0, VIEW.width, VIEW.height);
    this.#draw();
  }

  override update(): void {
    const { actions } = this.services;
    if (this.#isWaiting) {
      return;
    }
    const { cursor } = actions;
    for (const action of ACTIONS) {
      if (action === cursor || ((action === 'confirm' || action === 'cancel') && actions.isFresh(action))) {
        this.#handle(this.#page.press(action));
        this.#draw();
        // One thing at a time: what comes next may belong to another page.
        return;
      }
    }
  }

  get #page(): Page {
    return this.#pages.at(-1) as Page;
  }

  #draw(): void {
    if (this.#pages.length === 0) {
      return;
    }
    const { view } = this.#page;
    this.#board?.destroy();
    this.#board = new PageBoard(this, view, this.services.art.widths, {
      onPoint: (part, index) => {
        if (this.#page.point(part, index)) {
          this.services.playSound(this.#page.cursorSound);
          this.#draw();
        }
      },
      onTap: (part, index) => {
        this.#handle(this.#page.tap(part, index));
        this.#draw();
      },
    });
    const words = this.#narrator.tell(view);
    if (words !== null) {
      this.services.announce(words, this.#narrator.about);
    }
  }

  #handle(signals: readonly PageSignal[]): void {
    for (const signal of signals) {
      switch (signal.type) {
        case 'sound':
          this.services.playSound(signal.soundId);
          break;
        case 'opened':
          this.#pages.push(this.services.makePage(signal.page));
          break;
        case 'closed':
          this.#pages.pop();
          if (this.#pages.length === 0) {
            this.services.announce('');
            this.scene.resume(this.#opening.from, { events: signal.events } satisfies PageClosing);
            this.scene.stop();
          }
          break;
        case 'quit':
          this.#leaveFor(SCENES.title);
          break;
        case 'loaded':
          this.services.startFrom(signal.save);
          this.#leaveFor(SCENES.field);
          break;
        case 'exported':
          void this.#waitFor(this.services.transfer.show(signal.text));
          break;
        case 'importing':
          void this.#import();
          break;
        case 'listening':
          this.#listen(signal.to);
          break;
      }
    }
  }

  /** Hands the next key or button to the page. The other device and the mouse go on as always. */
  #listen(device: Device | null): void {
    const { controls } = this.services;
    if (device === null) {
      controls.stopListening();
      return;
    }
    controls.listen(device, (part) => {
      this.#handle(this.#page.receive(part));
      this.#draw();
    });
  }

  /** Closes every other screen and opens one of them anew. */
  #leaveFor(key: string): void {
    this.#pages = [];
    this.scene.stop(SCENES.hud);
    this.scene.stop(SCENES.field);
    this.scene.stop(SCENES.title);
    this.scene.start(key);
  }

  async #waitFor<Answer>(answer: Promise<Answer>): Promise<Answer> {
    this.#isWaiting = true;
    try {
      return await answer;
    } finally {
      this.#isWaiting = false;
    }
  }

  async #import(): Promise<void> {
    const text = await this.#waitFor(this.services.transfer.ask());
    if (text !== null) {
      this.#handle(this.#page.receive(text));
      this.#draw();
    }
  }
}
