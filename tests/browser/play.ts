import loadContent from 'virtual:content';
import { expect, vi } from 'vitest';

import { writeSave } from '../../src/core/save/save';
import { newGame, type GameState } from '../../src/core/state/state';
import { startGame } from '../../src/game/game';
import type { Reporter } from '../../src/game/presenters/report';
import type { Transfer } from '../../src/game/presenters/transfer';
import type { Game, Services } from '../../src/game/services';
import type { FrugalGame } from '../../src/game/ui/frugalGame';
import { Speakers } from '../../src/platform/audio/speakers';
import { ActionState, type Action } from '../../src/platform/input/actions';
import { Controls } from '../../src/platform/input/controls';
import type { TouchButtons } from '../../src/platform/input/touchPad';
import { Store } from '../../src/platform/store';
import { PixelGuard } from './guard';

const content = await loadContent();

/** What Phaser draws in place of a picture that is not there. */
const MISSING = '__MISSING';
const WAIT = { timeout: 5000, interval: 16 };
const QUIET = { textSpeed: 'instant', music: 0, sound: 0 };

/** What a test may choose about the visit. */
export interface Visit {
  /** Goes straight on with a game in this state. */
  readonly state?: Partial<GameState>;
  readonly settings?: object;
  /** What is kept about the keys. */
  readonly controls?: string;
  /** What is kept about where the buttons on the screen are. Without it, there are no such buttons. */
  readonly places?: string;
  /** What else the browser has kept, such as games that nobody goes on with. */
  readonly kept?: Readonly<Record<string, string>>;
  readonly isCalm?: boolean;
  /** Whether nobody has won an award yet. Usually all of them have been won, so that no show gets in the way. */
  readonly isNew?: boolean;
  /** Where the pictures are, if not where they should be. */
  readonly assets?: string;
}

/** One visit to the page, with everything a player can do and hear. */
export class Play {
  readonly spoken: string[] = [];
  /** How large text was moved: 1 to go on and -1 to go back. */
  readonly turned: number[] = [];
  /** Whether what is spoken is to be seen in large letters. */
  isLarge = false;
  readonly kept: Map<string, string>;
  readonly report = vi.fn<Reporter['open']>();
  readonly transfer = { show: vi.fn<Transfer['show']>(), ask: vi.fn<Transfer['ask']>() };
  /** Everything that should have been drawn when its picture was not there. */
  readonly gaps: string[] = [];
  readonly #parent = document.createElement('div');
  readonly controls = new Controls();
  /** The buttons on a touch screen. Without `touch` in the visit there are none. */
  readonly touch;
  /** What screen readers are told about the game as a whole. */
  description = '';
  readonly #actions = new ActionState();
  phaser!: FrugalGame;
  /** Compares every picture that the game leaves out. */
  guard!: PixelGuard;
  services!: Services;

  constructor({ state, settings = {}, controls, places, isNew = false, kept = {} }: Visit) {
    this.touch = {
      isThere: places !== undefined,
      show: vi.fn<TouchButtons['show']>(),
      move: vi.fn<TouchButtons['move']>(),
    };
    this.kept = new Map([['settings', JSON.stringify({ ...QUIET, ...settings })], ...Object.entries(kept)]);
    if (places !== undefined) {
      this.kept.set('touch', places);
    }
    if (controls !== undefined) {
      this.kept.set('controls', controls);
    }
    if (state !== undefined && !isNew) {
      this.kept.set('awards', JSON.stringify(content.awards.map(({ id }) => id)));
    }
    if (state !== undefined) {
      const whole = { ...newGame(content, 7), ...state };
      this.kept.set('autosave', writeSave({ state: whole, seconds: 60, savedAt: 1 }));
    }
    this.transfer.show.mockResolvedValue();
    this.transfer.ask.mockResolvedValue(null);
    this.report.mockResolvedValue();
  }

  /** Opens the game and waits for the title screen, or for the game to go on. */
  static async open(visit: Visit = {}): Promise<Play> {
    const play = new Play(visit);
    await play.#start(visit.isCalm ?? true, visit.assets ?? '/assets/');
    if (visit.state !== undefined) {
      await play.hears('Continue');
      await play.press('confirm');
      await play.until(() => play.services.game?.field.isFree === true && play.isActive('field'));
      await play.frames(2);
    }
    return play;
  }

  async #start(isCalm: boolean, assets: string): Promise<void> {
    this.#parent.style.cssText = 'position: fixed; inset: 0; width: 768px; height: 432px;';
    document.body.append(this.#parent);
    const { kept } = this;
    this.services = await new Promise<Services>((resolve, reject) => {
      this.phaser = startGame({
        parent: this.#parent,
        loadContent,
        assets,
        actions: this.#actions,
        controls: this.controls,
        touch: this.touch,
        speakers: new Speakers(() => new AudioContext()),
        store: new Store(
          () => ({
            getItem: (name) => kept.get(name) ?? null,
            setItem: (name, text) => {
              kept.set(name, text);
            },
          }),
          '',
        ),
        transfer: this.transfer,
        reporter: { open: this.report },
        version: '1.2.3',
        browser: 'Firefox 140 on Linux',
        now: () => 1000,
        formatDate: (time) => `day ${time}`,
        announce: (text) => this.spoken.push(text),
        showLargeText: (isShown) => {
          this.isLarge = isShown;
        },
        turnText: (way) => {
          this.turned.push(way);
        },
        describe: (text) => {
          this.description = text;
        },
        makeSeed: () => 7,
        isCalm,
        onReady: resolve,
        onBroken: () => {
          this.phaser.destroy(true);
          this.#parent.remove();
          reject(new Error('The game is broken'));
        },
      });
      const { textures } = this.phaser;
      const get = textures.get.bind(textures);
      textures.get = (key) => {
        const texture = get(key);
        if (typeof key === 'string' && key !== MISSING && texture.key === MISSING) {
          this.gaps.push(`"${key}" after "${this.spoken.at(-1) ?? ''}"`);
        }
        return texture;
      };
      this.guard = new PixelGuard(this.phaser, () => `after "${this.spoken.at(-1) ?? ''}"`);
    });
    await this.until(() => this.spoken.length > 0);
  }

  /**
   * Closes the page. By then, no picture may have been left out that would have looked
   * different, and nothing may have been drawn whose picture was not there.
   */
  async close(): Promise<void> {
    this.phaser.destroy(true);
    await new Promise((resolve) => setTimeout(resolve, 50));
    this.#parent.remove();
    expect(this.guard.missed).toEqual([]);
    expect(this.gaps).toEqual([]);
  }

  /** The game being played. */
  get game(): Game {
    return this.services.game as Game;
  }

  get parent(): HTMLElement {
    return this.#parent;
  }

  isActive(key: string): boolean {
    return this.phaser.scene.isActive(key);
  }

  async until(isTrue: () => boolean): Promise<void> {
    await vi.waitFor(() => {
      expect(isTrue(), `after "${this.spoken.at(-1) ?? ''}"`).toBe(true);
    }, WAIT);
  }

  /** Waits until the last thing said contains a text. */
  async hears(text: string): Promise<void> {
    await vi.waitFor(() => {
      expect(this.spoken.at(-1)).toContain(text);
    }, WAIT);
  }

  async frames(count: number): Promise<void> {
    const goal = this.phaser.loop.frame + count;
    await this.until(() => this.phaser.loop.frame >= goal);
  }

  async press(...actions: Action[]): Promise<void> {
    for (const action of actions) {
      this.#actions.press('test', action);
      this.#actions.release('test', action);
      await this.frames(3);
    }
  }

  hold(action: Action): void {
    this.#actions.press('hold', action);
  }

  letGo(action: Action): void {
    this.#actions.release('hold', action);
  }

  /** Clicks a place on the game's own screen. */
  async click(x: number, y: number): Promise<void> {
    const { canvas } = this.phaser;
    const box = canvas.getBoundingClientRect();
    const at = {
      clientX: box.left + (x * box.width) / 384,
      clientY: box.top + (y * box.height) / 216,
      bubbles: true,
      button: 0,
    };
    canvas.dispatchEvent(new MouseEvent('mousemove', at));
    await this.frames(2);
    canvas.dispatchEvent(new MouseEvent('mousedown', { ...at, buttons: 1 }));
    await this.frames(1);
    canvas.dispatchEvent(new MouseEvent('mouseup', at));
    await this.frames(3);
  }

  /** Starts a new game from the title screen. */
  async begin(): Promise<void> {
    await this.press('confirm');
    await this.hears('Dawn over Hearthmere');
  }

  /** Reads on until nobody speaks any more, giving the first answer to every question. */
  async readOn(): Promise<void> {
    while (this.game.session.state.script !== null) {
      await this.#readMore();
    }
  }

  /** Reads on until somebody says a certain thing. */
  async readTo(text: string): Promise<void> {
    while (!(this.spoken.at(-1) ?? '').includes(text)) {
      await this.#readMore();
    }
  }

  /**
   * Presses the button, but not while a scene pauses. A line is drawn one frame
   * after it has begun, and a press in between would take it away unsaid.
   */
  async #readMore(): Promise<void> {
    if (this.spoken.at(-1) === '' && this.game.session.state.script !== null) {
      await this.frames(1);
    } else {
      await this.press('confirm');
    }
  }

  /** Walks a number of steps, or fewer if something is in the way. */
  async walk(direction: 'up' | 'down' | 'left' | 'right', steps: number): Promise<void> {
    const { field } = this.game;
    const goal = field.state.steps + steps;
    this.hold(direction);
    await this.until(() => field.state.steps >= goal);
    this.letGo(direction);
    await this.until(
      () => field.isFree || field.isTravelling || field.dialogue.isOpen || field.state.battle !== null,
    );
  }
}
