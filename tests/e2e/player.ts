import { expect, type Page } from '@playwright/test';

import { beginGame, perform } from '../../src/core/engine';
import type { Command, GameEvent } from '../../src/core/state/events';
import type { GameState } from '../../src/core/state/state';
import { DIRECTIONS, stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import { canEnter, currentMap } from '../../src/core/world/explore';
import { HERO_NAME } from '../../src/content/characters';
import { LINES_PER_PAGE, type Message } from '../../src/game/presenters/dialogue';
import { messageOf } from '../../src/game/presenters/field';
import { paginate, wrap } from '../../src/game/presenters/text';
import { DIALOGUE_LINE_WIDTH } from '../../src/game/ui/theme';
import { fontWidths, GLYPHS } from '../../tools/art/font';
import { buildContent } from '../../tools/content/build';

const KEYS: Readonly<Record<Direction, string>> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};

const content = buildContent();
const WIDTHS = fontWidths(GLYPHS);

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** The way to a square, not counting the exits next to the road. */
function findWay(state: GameState, target: Point): readonly Direction[] {
  const map = currentMap(content, state);
  const start = state.position;
  const ways = new Map<string, readonly Direction[]>([[`${start.x},${start.y}`, []]]);
  const open: Point[] = [start];
  for (let here = open.shift(); here !== undefined; here = open.shift()) {
    const way = ways.get(`${here.x},${here.y}`) as readonly Direction[];
    if (same(here, target)) {
      return way;
    }
    for (const direction of DIRECTIONS) {
      const next = stepFrom(here, direction);
      const isExit = map.exits.some((exit) => same(exit, next));
      const isKnown = ways.has(`${next.x},${next.y}`);
      if (!isKnown && canEnter(content, map, state.flags, next) && (!isExit || same(next, target))) {
        ways.set(`${next.x},${next.y}`, [...way, direction]);
        open.push(next);
      }
    }
  }
  throw new Error(`There is no way to ${target.x},${target.y} on ${map.id}`);
}

/**
 * Plays the game in the browser with the keyboard. The same rules run here as
 * well, so the player always knows where the hero must be.
 */
export class Player {
  #state: GameState;

  private constructor(
    readonly page: Page,
    state: GameState,
  ) {
    this.#state = state;
  }

  /** Opens the page and waits for the title. */
  static async open(page: Page): Promise<void> {
    await page.goto('/?seed=7');
    await expect(page.locator('#spoken')).toHaveText('New Game');
  }

  /** Starts a new game from the title and reads the opening, with text that appears at once. */
  static async begin(page: Page): Promise<Player> {
    await page.addInitScript(() => {
      window.localStorage.setItem('dragon-curse/settings', '{"textSpeed":"instant"}');
    });
    await Player.open(page);
    await page.keyboard.press('Enter', { delay: 50 });
    const { state, events } = beginGame(content, 7, HERO_NAME);
    const player = new Player(page, state);
    await player.#listen(events);
    return player;
  }

  get state(): GameState {
    return this.#state;
  }

  /** What the game says right now, as a screen reader would hear it. */
  get spoken(): ReturnType<Page['locator']> {
    return this.page.locator('#spoken');
  }

  async press(key: string): Promise<void> {
    await this.page.keyboard.press(key, { delay: 40 });
  }

  /** Walks to a square, through a door if it is one. */
  async walkTo(x: number, y: number): Promise<void> {
    for (const direction of findWay(this.#state, { x, y })) {
      await this.#step(direction);
    }
  }

  /** Walks next to a square, turns to it and presses the button. Answers questions as told. */
  async use(x: number, y: number, from: Direction, answer = 0): Promise<void> {
    const beside = stepFrom({ x, y }, from);
    await this.walkTo(beside.x, beside.y);
    const towards = DIRECTIONS.find((way) => same(stepFrom(beside, way), { x, y })) as Direction;
    if (this.#state.position.facing !== towards) {
      await this.#step(towards);
    }
    await this.press('Enter');
    const events = this.#do({ type: 'interact' });
    expect(events, `nothing to use at ${x},${y}`).not.toHaveLength(0);
    await this.#listen(events, answer);
  }

  /** Walks out of the house. */
  async leave(): Promise<void> {
    const [door] = currentMap(content, this.#state).exits;
    if (door === undefined) {
      throw new Error('There is no way out');
    }
    await this.walkTo(door.x, door.y);
  }

  #do(command: Command): readonly GameEvent[] {
    const { state, events } = perform(content, this.#state, command);
    this.#state = state;
    return events;
  }

  async #step(direction: Direction): Promise<void> {
    await this.page.keyboard.press(KEYS[direction], { delay: 40 });
    await this.page.waitForTimeout(170);
    const events = this.#do({ type: 'move', direction });
    if (events.some(({ type }) => type === 'mapChanged')) {
      await expect(this.spoken).toHaveText(currentMap(content, this.#state).name);
    }
    await this.#listen(events);
  }

  /** Checks that the game says what the rules say, page by page, and reads on to the end. */
  async #listen(events: readonly GameEvent[], answer = 0): Promise<void> {
    for (const event of events) {
      const message = messageOf(event, content.items);
      if (message !== null) {
        await this.#read(message, answer);
        await this.#listen(
          this.#do(
            event.type === 'asked' ? { type: 'choose', option: answer } : { type: 'continue' },
          ),
          answer,
        );
      } else if (event.type === 'waited') {
        await this.#listen(this.#do({ type: 'continue' }), answer);
      }
    }
  }

  async #read({ speaker, text, options }: Message, answer: number): Promise<void> {
    // The name of a new place comes first when somebody speaks at once.
    const place = escape(currentMap(content, this.#state).name);
    const says = (words: string): RegExp => new RegExp(`^(${place}\\. )?${escape(words)}$`);
    const pages = paginate(wrap(text, WIDTHS, DIALOGUE_LINE_WIDTH), LINES_PER_PAGE);
    for (const [index, page] of pages.entries()) {
      const words = (speaker === null ? '' : `${speaker}: `) + page.join(' ');
      if (options !== undefined && index === pages.length - 1) {
        await expect(this.spoken).toHaveText(says(`${words}: ${options[0] as string}`));
        for (let step = 0; step < answer; step += 1) {
          await this.press('ArrowDown');
          await expect(this.spoken).toHaveText(options[step + 1] as string);
        }
      } else {
        await expect(this.spoken).toHaveText(says(words));
        // The letters appear one frame after the page.
        await this.page.waitForTimeout(40);
      }
      await this.press('Enter');
    }
  }
}
