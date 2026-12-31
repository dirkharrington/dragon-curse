import { isDeepStrictEqual } from 'node:util';

import { expect, type Page } from '@playwright/test';

import type { Battle, Conditions, Enemy, Foe, Order, Riddle } from '../../src/core/battle/battle';
import type { Difficulty } from '../../src/core/battle/difficulty';
import { ATTACK, STATUS_RULES, type Status } from '../../src/core/battle/effects';
import { dueIn, lessonFor } from '../../src/core/battle/fight';
import { beginGame, perform } from '../../src/core/engine';
import { gearPlaces, isForgeOpen, pieceAt } from '../../src/core/forge/forge';
import { countOf } from '../../src/core/items/bag';
import { worksIn } from '../../src/core/items/use';
import { powerOf, skillsOf, type GearPiece, type Hero } from '../../src/core/party/hero';
import { readSave, writeSave } from '../../src/core/save/save';
import { openSpelling } from '../../src/core/script/spelling';
import { openShop } from '../../src/core/shop/shop';
import type { Command, GameEvent } from '../../src/core/state/events';
import { lookup } from '../../src/core/state/lookup';
import { newGame, type GameState } from '../../src/core/state/state';
import type { Direction } from '../../src/core/world/direction';
import { currentMap } from '../../src/core/world/explore';
import { isHere, isTravelOpen, travelPlaces } from '../../src/core/world/travel';
import { AwardShelf } from '../../src/game/presenters/awards';
import { beatOf } from '../../src/game/presenters/battleWords';
import { creditsOf, creditsWords } from '../../src/game/presenters/credits';
import { LINES_PER_PAGE, type Message } from '../../src/game/presenters/dialogue';
import { messageOf, REST_MS, SLIDE_MS, STEP_MS } from '../../src/game/presenters/field';
import { pieceName } from '../../src/game/presenters/gear';
import { sameAgain, type Orders } from '../../src/game/presenters/orders';
import { SpellPage } from '../../src/game/presenters/pages/spell';
import { Session } from '../../src/game/presenters/session';
import { paginate, wrap } from '../../src/game/presenters/text';
import { DIALOGUE_LINE_WIDTH, THEME } from '../../src/game/ui/theme';
import { fontWidths, GLYPHS } from '../../tools/art/font';
import { buildContent } from '../../tools/content/build';
import { forging, ordersFor, shopping } from '../../tools/play/tactics';
import { errandFor, findWay, type Place } from '../../tools/play/way';
import { press } from '../helpers/pages';

const KEYS: Readonly<Record<Direction, string>> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};
/** What stands on the button for a key. */
const THUMBS: Readonly<Record<string, string>> = {
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Enter: 'OK',
  Escape: 'Menu',
};
/** How long the screen takes to change over to a battle and back. */
const CURTAIN_MS = 900;
const STORE = 'dragon-curse/';

export const content = buildContent();
const WIDTHS = fontWidths(GLYPHS);

/** The key that somebody has chosen in place of a usual one. */
export type OwnKeys = Readonly<Record<string, string>>;

/** Which answer to give: its number, counted from 0, or what stands on it. Where that is not on offer it is the first. */
type Answer = number | string;

const optionOf = (answer: Answer, options: readonly string[]): number =>
  typeof answer === 'number' ? answer : Math.max(0, options.indexOf(answer));

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Plays the game in the browser with the keyboard. The same rules run here as
 * well, so the player always knows where the hero must be.
 */
export class Player {
  /** What everyone does in a round. A test may have other plans, and look around first. */
  plan: (state: GameState) => readonly Order[] | Promise<readonly Order[]> = (state) =>
    ordersFor(content, state);
  /** Which answer to give to a riddle. A test may get it wrong on purpose. */
  solve: (riddle: Riddle) => number = ({ right }) => right;
  /** Where to go from a shrine, when the list of places opens. */
  destination = '';
  /** What to try when a name has to be spelled, before the right one. */
  mistakes: readonly string[] = [];
  /** What is chosen in the settings of the page. The rules here have to know it too. */
  difficulty: Difficulty = 'normal';
  /** Which key to press instead of a usual one, for somebody who has chosen their own. */
  own: OwnKeys = {};
  /** Whether to play with the buttons on the screen, as on a phone. */
  hasThumbs = false;
  /** A plan that has moved the cursor sets this, and leaves the cursor on the first line. */
  hasLookedAround = false;
  /** How many battles there have been. */
  battles = 0;
  #state: GameState;
  /** What everybody did the last time they could do anything in this battle. */
  #last: Orders = [];

  private constructor(
    readonly page: Page,
    state: GameState,
  ) {
    this.#state = state;
  }

  /** Opens the page and waits for the title. */
  static async open(page: Page, address = '/?seed=7'): Promise<void> {
    // Remembers everything that is said, because some of it is gone in a moment.
    await page.addInitScript(() => {
      const heard: string[] = [];
      Object.assign(window, { heard });
      document.addEventListener('DOMContentLoaded', () => {
        const spoken = document.querySelector('#spoken') as Element;
        new MutationObserver(() => heard.push(spoken.textContent)).observe(spoken, { childList: true });
      });
    });
    await page.goto(address);
    await expect(page.locator('#spoken')).toHaveText(
      /^((Awards: 40 of 40\. )?(Keyboard: .+\. )?New Game|(Awards: \d+ of 40\. )?(Endings: \d of 2\. )?(Keyboard: .+\. )?Continue)$/,
    );
  }

  /** Puts something into the page's storage before it opens. */
  static async store(page: Page, name: string, text: string): Promise<void> {
    await page.addInitScript(
      ([key, value]) => {
        if (window.localStorage.getItem(key) === null) {
          window.localStorage.setItem(key, value);
        }
      },
      [STORE + name, text] as const,
    );
  }

  /** Puts awards on the shelf before the page opens. With all of them, no show gets in the way of what a journey looks at. */
  static async award(page: Page, won: readonly string[] = content.awards.map(({ id }) => id)): Promise<void> {
    await Player.store(page, 'awards', JSON.stringify(won));
  }

  /** Starts a new game from the title and reads the opening, with text that appears at once. */
  static async begin(page: Page, address?: string): Promise<Player> {
    await Player.award(page);
    await Player.store(page, 'settings', '{"textSpeed":"instant"}');
    await Player.open(page, address);
    await page.keyboard.press('Enter', { delay: 50 });
    const { state, events } = beginGame(content, 7);
    const player = new Player(page, state);
    await player.#listen(events);
    return player;
  }

  /**
   * Goes on with a saved game in the given state. All awards have been won long ago. If a
   * journey is about them, `awards` leaves only those that this state proves.
   */
  static async resume(
    page: Page,
    changes: Partial<GameState>,
    own: OwnKeys = {},
    awards: 'all' | 'proven' = 'all',
  ): Promise<Player> {
    const save = { state: { ...newGame(content, 7), ...changes }, seconds: 3600, savedAt: 0 };
    const text = writeSave(save);
    const shelf = new AwardShelf(content);
    shelf.add(save);
    await Player.award(page, awards === 'all' ? undefined : shelf.won);
    await Player.store(page, 'settings', '{"textSpeed":"instant"}');
    await Player.store(page, 'autosave', text);
    // The party looks around as soon as the save opens, on the page and here.
    const reading = readSave(content, text);
    if (!reading.isOk) {
      throw new Error(`The save is ${reading.why}`);
    }
    const { state } = reading.save;
    await Player.open(page);
    await page.keyboard.press(own['Enter'] ?? 'Enter', { delay: 50 });
    const player = new Player(page, state);
    player.own = own;
    await expect(player.spoken).toHaveText(currentMap(content, state).name);
    await page.waitForTimeout(CURTAIN_MS);
    return player;
  }

  get state(): GameState {
    return this.#state;
  }

  /** What the game says right now, as a screen reader would hear it. */
  get spoken(): ReturnType<Page['locator']> {
    return this.page.locator('#spoken');
  }

  /** Everything the game has said since a moment, and how much that is by now. */
  async heard(since = 0): Promise<readonly string[]> {
    return this.page.evaluate(
      (from) => (window as unknown as { heard: readonly string[] }).heard.slice(from),
      since,
    );
  }

  /** What was saved, or null. */
  async saved(name: string): Promise<GameState | null> {
    const text = await this.page.evaluate((key) => window.localStorage.getItem(key), STORE + name);
    const reading = text === null ? null : readSave(content, text);
    return reading?.isOk === true ? reading.save.state : null;
  }

  async press(...keys: string[]): Promise<void> {
    for (const key of keys) {
      await this.#touch(key);
      await this.page.waitForTimeout(40);
    }
  }

  async #touch(key: string): Promise<void> {
    if (this.hasThumbs) {
      await this.page.getByRole('button', { name: THUMBS[key] as string }).tap();
    } else {
      await this.page.keyboard.press(this.own[key] ?? key, { delay: 40 });
    }
  }

  /** Walks to a square, or to any other place, through doors if necessary. */
  async walkTo(mapId: string, isThere: (place: Place) => boolean = () => true): Promise<void> {
    const isGoal = (place: Place): boolean => place.mapId === mapId && isThere(place);
    while (!isGoal(this.#state.position)) {
      const way = findWay(content, this.#state, isGoal);
      if (way === null) {
        throw new Error(`There is no way to ${mapId}`);
      }
      await this.#follow(way);
    }
  }

  /** Goes to a person or a thing and uses it. Answers questions as told. */
  async visit(id: string, answer: Answer = 0): Promise<void> {
    let errand = errandFor(content, this.#state, id);
    while (!(await this.#follow(errand.way, answer))) {
      errand = errandFor(content, this.#state, id);
    }
    const { facing } = errand;
    if (facing !== null) {
      if (this.#state.position.facing !== facing) {
        await this.step(facing);
      }
      await this.press('Enter');
      await this.#listen(this.do({ type: 'interact' }), answer);
    }
  }

  /** Follows the rules in step with something that was done on the screen. */
  do(command: Command): readonly GameEvent[] {
    const { state, events } = perform(content, this.#state, command);
    expect(events, `${command.type} did nothing`).not.toHaveLength(0);
    this.#state = state;
    return events;
  }

  /** Takes a step, or turns. */
  async step(direction: Direction, answer: Answer = 0): Promise<void> {
    await this.#touch(KEYS[direction]);
    await this.page.waitForTimeout(170);
    const events = this.do({ type: 'move', direction });
    // On ice there may be more of the way still to come.
    const slides = events.filter(({ type }) => type === 'moved').length - 1;
    await this.page.waitForTimeout(Math.max(0, slides) * SLIDE_MS);
    if (events.some(({ type }) => type === 'mapChanged')) {
      await expect(this.spoken).toHaveText(currentMap(content, this.#state).name);
    }
    // A door has been waited for already.
    await this.#listen(
      events.filter(({ type }) => type !== 'mapChanged'),
      answer,
    );
  }

  /** Follows a way until it ends or something else happens. Tells whether it got to the end. */
  async #follow(way: readonly Direction[], answer: Answer = 0): Promise<boolean> {
    for (const [index, direction] of way.entries()) {
      const { party } = this.#state;
      await this.step(direction, answer);
      if (this.#state.party !== party) {
        return index === way.length - 1;
      }
    }
    return true;
  }

  /** Checks that the game shows what the rules say, and goes on to the end of the script. */
  async #listen(events: readonly GameEvent[], answer: Answer = 0): Promise<void> {
    let option = 0;
    for (const event of events) {
      const message = messageOf(event, content, this.#state.party);
      if (message !== null) {
        option = optionOf(answer, message.options ?? []);
        await this.#read(message, option);
      } else if (event.type === 'rested') {
        await this.page.waitForTimeout(REST_MS);
      } else if (event.type === 'waited') {
        await this.page.waitForTimeout(event.ms);
      } else if (event.type === 'mapChanged') {
        await this.page.waitForTimeout(CURTAIN_MS);
      } else if (event.type === 'actorWalked') {
        await this.page.waitForTimeout(event.way.length * STEP_MS);
      } else if (event.type === 'chapterBegan') {
        const name = content.chapters[event.chapter] as string;
        await expect(this.spoken).toHaveText(`Chapter ${event.chapter}. ${name}.`);
        await this.press('Enter');
        await this.page.waitForTimeout(THEME.time.chapter + CURTAIN_MS);
      } else if (event.type === 'creditsBegan') {
        await this.#credits();
      }
    }
    const { battle, script } = this.#state;
    if (battle !== null) {
      await this.#fight(answer);
    } else if (script !== null) {
      if (openShop(content, this.#state) !== null) {
        await this.#shop();
      } else if (isForgeOpen(content, this.#state)) {
        await this.#forge();
      } else if (isTravelOpen(content, this.#state)) {
        await this.#travel();
        return;
      } else if (openSpelling(content, this.#state) !== null) {
        await this.#listen(await this.#spell(), answer);
        return;
      }
      const line = lookup(content.scripts, script.scriptId, 'script')[script.line];
      await this.#listen(
        this.do(line?.op === 'ask' ? { type: 'choose', option } : { type: 'continue' }),
        answer,
      );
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

  // Shops

  async #shop(): Promise<void> {
    const shop = openShop(content, this.#state) as NonNullable<ReturnType<typeof openShop>>;
    await expect(this.spoken).toContainText(shop.name);
    let at = 0;
    for (let wish = shopping(content, this.#state, shop); wish?.type === 'buy'; ) {
      const row = shop.stock.indexOf(wish.itemId);
      await this.press(...Array<string>(Math.abs(row - at)).fill(row > at ? 'ArrowDown' : 'ArrowUp'));
      at = row;
      await this.press('Enter');
      await expect(this.spoken).toContainText('Buy ');
      await this.press('Enter');
      this.do(wish);
      await expect(this.spoken).toContainText(`${this.#state.gold} gold`);
      await expect(this.spoken).toContainText('Bought!');
      wish = shopping(content, this.#state, shop);
    }
    await this.press('Escape');
  }

  /** Improves what the party wears for as long as it can pay. */
  async #forge(): Promise<void> {
    await expect(this.spoken).toContainText('Forge.');
    let at = 0;
    for (let wish = forging(content, this.#state); wish?.type === 'upgrade'; ) {
      const { place } = wish;
      const row = gearPlaces(this.#state).findIndex(
        (one) => JSON.stringify(one) === JSON.stringify(place),
      );
      await this.press(...Array<string>(Math.abs(row - at)).fill(row > at ? 'ArrowDown' : 'ArrowUp'));
      at = row;
      await this.press('Enter');
      await expect(this.spoken).toContainText('Forge it?');
      await this.press('ArrowRight', 'Enter');
      this.do(wish);
      const better = pieceName(content, pieceAt(this.#state, place) as GearPiece);
      await expect(this.spoken).toContainText(`Done: ${better}.`);
      wish = forging(content, this.#state);
    }
    await this.press('Escape');
  }

  /** Goes from one shrine to another. The cursor begins where the party is. */
  async #travel(): Promise<void> {
    const places = travelPlaces(content, this.#state);
    const from = places.findIndex((place) => isHere(this.#state, place));
    const to = places.findIndex(({ id }) => id === this.destination);
    await expect(this.spoken).toContainText('You are here.');
    await this.press(...Array<string>(Math.abs(to - from)).fill(to > from ? 'ArrowDown' : 'ArrowUp'));
    await expect(this.spoken).toContainText(places[to]?.name ?? 'nowhere');
    await this.press('Enter');
    this.do({ type: 'travel', placeId: this.destination });
    await expect(this.spoken).toHaveText(currentMap(content, this.#state).name);
    await this.page.waitForTimeout(CURTAIN_MS);
  }

  /** Spells what has to be spelled, after everything else that was planned. Returns what happens then. */
  async #spell(): Promise<readonly GameEvent[]> {
    const { word } = openSpelling(content, this.#state) as NonNullable<ReturnType<typeof openSpelling>>;
    // The same page runs here as well, so that it is always known where the cursor must be.
    const page = new SpellPage(new Session(content, this.#state));
    const pick = async (label: string): Promise<void> => {
      while (page.view.list?.selected.label !== label) {
        press(page, 'down');
        await this.press('ArrowDown');
      }
      await expect(this.spoken).toContainText(label);
      press(page, 'confirm');
      await this.press('Enter');
    };
    await expect(this.spoken).toContainText('A name.');
    let events: readonly GameEvent[] = [];
    for (const attempt of [...this.mistakes, word]) {
      await expect(this.spoken).toContainText(page.view.detail);
      for (const letter of attempt) {
        await pick(letter);
      }
      await pick('Say it');
      events = this.do({ type: 'spell', word: attempt });
    }
    return events;
  }

  /** Reads one screen of the credits after the other. */
  async #credits(): Promise<void> {
    for (const card of creditsOf(new Session(content, this.#state))) {
      // Nobody but the game knows how long it has been played.
      const words = escape(creditsWords(card)).replace(/Time played: 0:00/, 'Time played: \\d+:\\d\\d');
      await expect(this.spoken).toHaveText(new RegExp(`^${words}$`));
      await this.press('Enter');
    }
    await this.page.waitForTimeout(THEME.time.chapter + CURTAIN_MS);
  }

  // Battles

  async #fight(answer: Answer): Promise<void> {
    this.battles += 1;
    // Who appears is only said for a moment, before the first question.
    const lesson = lessonFor(content, this.#state.battle);
    const begins = lesson === undefined ? '' : `|${[lesson.begins, lesson.rounds[0]?.says ?? ''].map(escape).join('|')}`;
    await expect(this.spoken).toHaveText(new RegExp(`((appears?|blocks the way)!|\\. Attack${begins})$`));
    let after: readonly GameEvent[] = [];
    this.#last = [];
    while (this.#state.battle !== null) {
      const due = dueIn(content, this.#state.battle);
      if (due !== undefined) {
        await expect(this.spoken).toHaveText(due.says, { timeout: 20_000 });
        await this.press('Enter');
      }
      if (due?.due === 'flee') {
        await this.#isAsked(0);
        await this.press('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
        this.do({ type: 'flee', difficulty: this.difficulty });
        break;
      }
      if (this.#state.battle.riddle !== null) {
        await this.#answer(this.#state.battle);
        continue;
      }
      const orders = await this.plan(this.#state);
      const awake = orders.flatMap((_order, index) => (this.#isAwake(index) ? [index] : []));
      const same = due === undefined ? sameAgain(content, this.#state, this.#state.battle, this.#last) : [];
      const above = same.some((order) => order !== null) ? 1 : 0;
      if (awake.length > 0 && awake.every((index) => isDeepStrictEqual(same[index], orders[index]))) {
        await this.#isAsked(awake[0] as number);
        await this.press('Enter');
      } else if (awake.length > 1 && this.#isPlain(orders)) {
        await this.#isAsked(awake[0] as number);
        await this.press(...Array<string>(above + 1).fill('ArrowDown'), 'Enter');
      } else {
        for (const index of awake) {
          const isFirst = index === awake[0];
          await this.#give(index, orders, isFirst ? above : 0, isFirst && awake.length > 1 ? 1 : 0);
        }
      }
      this.#last = orders.map((order, index) => (awake.includes(index) ? order : (this.#last[index] ?? null)));
      const against = this.#state.battle.foes.map(({ enemyId }) => lookup(content.enemies, enemyId, 'enemy'));
      const before = (await this.heard()).length;
      const events = this.do({ type: 'fight', orders, difficulty: this.difficulty });
      const end = events.findIndex(({ type }) => type === 'battleEnded');
      after = end < 0 ? [] : events.slice(end + 1);
      await this.#watch(events, before, against);
    }
    await this.page.waitForTimeout(CURTAIN_MS);
    await this.#listen(after, answer);
  }

  /** Answers what somebody has asked in the middle of a battle. */
  async #answer({ foes, riddle }: Battle): Promise<void> {
    const { foe, index } = riddle as NonNullable<Battle['riddle']>;
    const asker = lookup(content.enemies, (foes[foe] as Foe).enemyId, 'enemy').riddles as NonNullable<Enemy['riddles']>;
    const { question, answers, ...rest } = asker.list[index] as Riddle;
    const option = this.solve({ question, answers, ...rest });
    await expect(this.spoken).toHaveText(`${question} ${answers[0] as string}`, { timeout: 20_000 });
    for (let step = 1; step <= option; step += 1) {
      await this.press('ArrowDown');
      await expect(this.spoken).toHaveText(answers[step] as string);
    }
    const before = (await this.heard()).length;
    await this.press('Enter');
    this.do({ type: 'answer', option });
    const { says } = option === rest.right ? asker.right : asker.wrong;
    await expect.poll(async () => (await this.heard(before)).join(' ')).toContain(says);
  }

  /** Checks all damage that is done, and reads everything that waits for a button. */
  async #watch(events: readonly GameEvent[], since: number, against: readonly Enemy[]): Promise<void> {
    for (const event of events) {
      if (event.type === 'hurt') {
        const words = `${event.amount} ${event.by === null ? 'damage' : 'HP'}.`;
        await expect
          .poll(async () => (await this.heard(since)).join(' '), { timeout: 20_000 })
          .toContain(words);
      }
      // Only heroes are named in what waits for a button.
      const nameOf = ({ index }: { readonly index: number }): string => {
        const { id } = this.#state.party[index] ?? { id: 'rowan' };
        return lookup(content.heroes, id, 'hero').name;
      };
      const beat = beatOf(content, event, nameOf, ({ index }) => against[index]);
      if (beat.time === 'press') {
        await expect(this.spoken).toHaveText(beat.lines.join(' '), { timeout: 20_000 });
        await this.press('Enter');
      }
    }
  }

  #isAwake(index: number): boolean {
    const { conditions } = this.#state.battle as Battle;
    const { hp } = this.#state.party[index] as Hero;
    const ailments = Object.keys(conditions[index] as Conditions) as Status[];
    return hp > 0 && !ailments.some((status) => STATUS_RULES[status].skipsTurn);
  }

  /** Whether everyone just strikes the first enemy, for which there is a line of its own. */
  #isPlain(orders: readonly Order[]): boolean {
    const first = (this.#state.battle as Battle).foes.findIndex(({ hp }) => hp > 0);
    return orders.every(
      (order, index) =>
        !this.#isAwake(index) ||
        (order.type === 'skill' && order.skillId === ATTACK && order.target === first),
    );
  }

  /** Waits until a hero is asked for an order. */
  async #isAsked(index: number): Promise<void> {
    if (this.hasLookedAround) {
      this.hasLookedAround = false;
      await expect(this.spoken).toHaveText('Attack');
      return;
    }
    const { name } = lookup(content.heroes, (this.#state.party[index] as Hero).id, 'hero');
    // Against an enemy in the air it says at once who cannot strike it, and also that somebody has the word for it.
    // In a lesson it says what to do, before the line or after it.
    const but = `(\\. ${name} cannot reach that high\\.|\\. The word for that is gone, .*|\\. Not now\\. .*)?`;
    // From the second round on, the first line is to do the same again.
    const asked = new RegExp(`${name}, .*\\. (Attack${but}|Same again\\. .*)$`);
    await expect(this.spoken).toHaveText(asked, { timeout: 20_000 });
  }

  /**
   * Gives a hero an order.
   *
   * @param above How many lines there are above "Attack": one, if it offers "Same again".
   * @param below How many lines more there are right below it: one, if it offers "All attack".
   */
  async #give(index: number, orders: readonly Order[], above: number, below: number): Promise<void> {
    const order = orders[index] as Order;
    await this.#isAsked(index);
    const down = (count: number): Promise<void> => this.press(...Array<string>(count).fill('ArrowDown'));
    const hero = this.#state.party[index] as Hero;
    const { party } = this.#state;
    const extra = above + below;
    const pickHero = async (target: number): Promise<void> => {
      await down((target - index + party.length) % party.length);
      await this.press('Enter');
    };
    if (order.type === 'guard') {
      await down(3 + extra);
      await this.press('Enter');
      return;
    }
    if (order.type === 'item') {
      // What the others have been told to use is not offered again.
      const planned = (id: string): number =>
        orders.slice(0, index).filter((one) => one.type === 'item' && one.itemId === id).length;
      const bag = Object.values(content.items).filter(
        (item) =>
          item.kind === 'potion' &&
          countOf(this.#state.bag, item.id) > planned(item.id) &&
          worksIn(item, 'battle'),
      );
      await down(2 + extra);
      await this.press('Enter');
      await down(bag.findIndex(({ id }) => id === order.itemId));
      await this.press('Enter');
      await pickHero(order.target);
      return;
    }
    if (order.skillId !== ATTACK) {
      await down(1 + extra);
      await this.press('Enter');
      await down(skillsOf(content, hero).indexOf(order.skillId));
    } else {
      await down(above);
    }
    await this.press('Enter');
    if (lookup(content.skills, order.skillId, 'skill').target === 'one-foe') {
      const { foes } = this.#state.battle as Battle;
      const isBefore = foes.filter(({ hp }, at) => hp > 0 && at < order.target);
      await this.press(...isBefore.map(() => 'ArrowRight'), 'Enter');
    } else if (lookup(content.skills, order.skillId, 'skill').target === 'one-ally') {
      await pickHero(order.target);
    }
  }

  /** The most health the hero in front can have. */
  get maxHp(): number {
    return powerOf(content, this.#state.party[0] as Hero).maxHp;
  }
}
