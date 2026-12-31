import type { GameContent } from '../content/types';
import { beginGame } from '../core/engine';
import { canSave, type Save } from '../core/save/save';
import type { GameEvent } from '../core/state/events';
import type { Speakers } from '../platform/audio/speakers';
import type { ActionState } from '../platform/input/actions';
import type { Controls } from '../platform/input/controls';
import type { Chosen } from '../platform/input/keys';
import { readPlaces, type TouchPlaces } from '../platform/input/touchLayout';
import type { TouchButtons } from '../platform/input/touchPad';
import type { Store } from '../platform/store';
import { AwardShelf } from './presenters/awards';
import type { Motion } from './presenters/awardShow';
import { DialogueModel } from './presenters/dialogue';
import { FieldModel } from './presenters/field';
import { describeGame } from './presenters/keyNames';
import type { MenuModel } from './presenters/menu';
import { EquipmentPage } from './presenters/pages/equipment';
import { ForgePage } from './presenters/pages/forge';
import { ItemsPage } from './presenters/pages/items';
import { JournalPage } from './presenters/pages/journal';
import { KeysPage } from './presenters/pages/keys';
import { MainMenuPage } from './presenters/pages/mainMenu';
import { MapPage } from './presenters/pages/map';
import type { Page, PageId } from './presenters/pages/page';
import { SettingsPage } from './presenters/pages/settings';
import { ShopPage } from './presenters/pages/shop';
import { SkillsPage } from './presenters/pages/skills';
import { LoadPage, SavePage } from './presenters/pages/slots';
import { SpellPage } from './presenters/pages/spell';
import { TouchPage, type Moved } from './presenters/pages/touch';
import { TravelPage } from './presenters/pages/travel';
import { mapPictures } from './presenters/pictures';
import { reportFacts, SAVE_LABELS, type Reporter } from './presenters/report';
import { AUTOSAVE, SaveSlots, toTransfer } from './presenters/saves';
import { Session } from './presenters/session';
import { parseSettings, touchLook, type Settings } from './presenters/settings';
import type { FontWidths } from './presenters/text';
import type { TileSheet } from './presenters/tiles';
import { planChart, type Dot, type DotSheet } from './presenters/chart';
import type { Transfer } from './presenters/transfer';
import type { Pointing } from './ui/menuList';
import type { Pictures } from './ui/pictures';
import { DIALOGUE_LINE_WIDTH } from './ui/theme';

const SETTINGS_NAME = 'settings';
const CONTROLS_NAME = 'controls';
const TOUCH_NAME = 'touch';
const VOLUME_STEPS = 10;

/** What the art builder tells the game about its pictures. */
export interface ArtInfo {
  readonly pictures: Pictures;
  readonly sheet: TileSheet;
  readonly widths: FontWidths;
  /** What everything looks like on the map. */
  readonly dots: DotSheet;
}

/** What the screens need from the world outside the game. */
export interface Outside {
  readonly actions: ActionState;
  /** What every key and button does. */
  readonly controls: Controls;
  /** The buttons on a touch screen. */
  readonly touch: TouchButtons;
  readonly speakers: Speakers;
  readonly store: Store;
  readonly transfer: Transfer;
  readonly reporter: Reporter;
  /** Which version of the game this is, and what it runs in. */
  readonly version: string;
  readonly browser: string;
  /** Hands a text to screen readers, and what it belongs to for whoever reads it in large letters. */
  readonly announce: (text: string, about: string) => void;
  /** Shows what is announced in large letters, or stops doing so. */
  readonly showLargeText: (isShown: boolean) => void;
  /** Tells screen readers what the game is and how it is played. */
  readonly describe: (text: string) => void;
  /** Picks the luck of a new game. */
  readonly makeSeed: () => number;
  /** The time, in milliseconds since 1970. */
  readonly now: () => number;
  /** Writes a moment the way the player's device does. */
  readonly formatDate: (time: number) => string;
  /** Whether the player asked their device for less motion. */
  readonly isCalm: boolean;
}

/** A page of the menu, or one that other things open. */
export type AnyPageId = PageId | 'menu' | 'shop' | 'forge' | 'travel' | 'spell';

/** A game being played, with the walk around its world. */
export interface Game {
  readonly session: Session;
  readonly field: FieldModel;
}

/** Everything the screens share. */
export class Services {
  /** The game being played, from starting it until going back to the title. */
  game: Game | null = null;
  readonly slots: SaveSlots;
  /** What the player has won, in whichever game. */
  readonly awards: AwardShelf;

  #settings: Settings;
  #places: TouchPlaces;

  constructor(
    readonly content: GameContent,
    readonly art: ArtInfo,
    private readonly outside: Outside,
  ) {
    this.slots = new SaveSlots(content, outside.store);
    this.awards = new AwardShelf(content, outside.store);
    for (const save of this.slots.games) {
      this.awards.add(save);
    }
    this.#settings = parseSettings(outside.store.read(SETTINGS_NAME));
    this.#places = readPlaces(outside.store.read(TOUCH_NAME));
    this.#applySettings();
    this.controls.restore(outside.store.read(CONTROLS_NAME));
    outside.describe(describeGame(this.controls));
  }

  get controls(): Controls {
    return this.outside.controls;
  }

  get actions(): ActionState {
    return this.outside.actions;
  }

  get transfer(): Transfer {
    return this.outside.transfer;
  }

  /** Whether the player asked their device for less motion. */
  get isCalm(): boolean {
    return this.outside.isCalm;
  }

  /** Whether the screen must not shake or flash. */
  get isGentle(): boolean {
    return this.isCalm || this.#settings.effects === 'gentle';
  }

  /** How much of a show may move. */
  get motion(): Motion {
    return this.isCalm ? 'none' : this.isGentle ? 'gentle' : 'full';
  }

  get settings(): Settings {
    return this.#settings;
  }

  /** Uses new settings from now on, and keeps them for the next visit. */
  changeSettings(settings: Settings): void {
    this.#settings = settings;
    this.#applySettings();
    this.outside.store.write(SETTINGS_NAME, JSON.stringify(settings));
  }

  /** Where the buttons on a touch screen have been moved to. */
  get places(): TouchPlaces {
    return this.#places;
  }

  /** Puts the buttons on a touch screen somewhere else, and keeps that for the next visit. */
  changePlaces(places: TouchPlaces): void {
    this.#places = places;
    this.#showTouch();
    this.outside.store.write(TOUCH_NAME, JSON.stringify(places));
  }

  /** Lets the buttons on a touch screen be moved, or stops that when it is called with null. */
  moveTouch(onMoved: ((moved: Moved) => void) | null): void {
    this.outside.touch.move(
      onMoved === null
        ? null
        : (places) => {
            if (places !== null) {
              this.changePlaces(places);
            }
            onMoved(places === null ? 'refused' : 'placed');
          },
    );
  }

  /** Uses other keys and buttons from now on, and keeps them for the next visit. */
  changeControls(chosen: Chosen): void {
    this.controls.choose(chosen);
    this.outside.describe(describeGame(this.controls));
    this.outside.store.write(CONTROLS_NAME, this.controls.text);
  }

  /** Starts a new game. */
  startNew(): void {
    const { state, events } = beginGame(this.content, this.outside.makeSeed());
    this.#play(new Session(this.content, state, 0, this.awards), events);
  }

  /** Goes on with a saved game. */
  startFrom(save: Save): void {
    // It may come from another device, with everything that was won there.
    this.awards.add(save);
    this.#play(new Session(this.content, save.state, save.seconds, this.awards), []);
  }

  /** Counts the time that a game has been played. */
  pass(ms: number): void {
    this.game?.session.pass(ms);
  }

  /** Fills the slot that the player does not have to think about. */
  autosave(): void {
    const session = this.game?.session;
    if (session !== undefined && canSave(session.state)) {
      this.slots.write(AUTOSAVE, session.toSave(this.outside.now()));
    }
  }

  /** Asks the player about a problem with the game. Is done when they have sent it or changed their mind. */
  report(): Promise<void> {
    const { reporter, version, browser, now } = this.outside;
    const session = this.game?.session;
    const { difficulty } = this.#settings;
    const position = session?.state.position ?? null;
    const facts = reportFacts(this.content, { version, browser, difficulty, controls: this.controls, position });
    const save = session?.toSave(now()) ?? this.slots.newest;
    const label = session === undefined ? SAVE_LABELS.newest : SAVE_LABELS.now;
    return reporter.open(facts, save === null ? null : { label, text: toTransfer(save) });
  }

  /** Makes a page of the menu. */
  makePage(id: AnyPageId): Page {
    const { formatDate, now } = this.outside;
    switch (id) {
      case 'load':
        return new LoadPage(this.content, this.slots, formatDate);
      case 'settings':
        return new SettingsPage(this, this.outside.touch.isThere);
      case 'keys':
        return new KeysPage(this.controls, (chosen) => {
          this.changeControls(chosen);
        });
      case 'touch':
        return new TouchPage(this);
      case 'menu':
        return new MainMenuPage(this.#session);
      case 'items':
        return new ItemsPage(this.#session);
      case 'equipment':
        return new EquipmentPage(this.#session);
      case 'skills':
        return new SkillsPage(this.#session);
      case 'journal':
        return new JournalPage(this.#session);
      case 'map':
        return new MapPage(this.#session);
      case 'save':
        return new SavePage(this.#session, this.slots, formatDate, now);
      case 'shop':
        return new ShopPage(this.#session);
      case 'forge':
        return new ForgePage(this.#session);
      case 'travel':
        return new TravelPage(this.#session);
      case 'spell':
        return new SpellPage(this.#session);
    }
  }

  /** Draws a place as the party knows it, with one dot for each square. */
  chart(mapId: string): readonly (readonly Dot[])[] {
    return planChart(this.content, this.#session.state, this.art.dots, mapId);
  }

  /** The time for things that move without end, which stand still for calm players. */
  clock(time: number): number {
    return this.isCalm ? 0 : time;
  }

  /**
   * Hands a text to screen readers. An empty one says that there is nothing to tell any more.
   *
   * @param about What the text belongs to, such as the question above an answer. Listeners have heard it already.
   */
  announce(text: string, about = ''): void {
    this.outside.announce(text, about);
  }

  /** Plays a sound effect by name. */
  playSound(soundId: string): void {
    const sound = this.content.sounds[soundId];
    if (sound !== undefined) {
      this.outside.speakers.playSound(sound);
    }
  }

  /** Plays a song by name, or none. A song that already plays goes on. */
  playMusic(songId: string | null): void {
    this.outside.speakers.playMusic(songId === null ? null : (this.content.songs[songId] ?? null));
  }

  /** Presses a button for one frame, for taps and clicks. */
  tap(action: 'confirm' | 'cancel' = 'confirm'): void {
    this.actions.press('tap', action);
    this.actions.release('tap', action);
  }

  /** Lets a mouse or a finger use a menu. */
  pointingAt(menu: MenuModel): Pointing {
    return {
      onPoint: (index) => {
        if (menu.select(index)) {
          this.playSound('cursor');
        }
      },
      onTap: (index) => {
        menu.select(index);
        this.tap();
      },
    };
  }

  get #session(): Session {
    if (this.game === null) {
      throw new Error('This page needs a game to be started first');
    }
    return this.game.session;
  }

  #play(session: Session, events: readonly GameEvent[]): void {
    const dialogue = new DialogueModel(this.art.widths, DIALOGUE_LINE_WIDTH);
    const field = new FieldModel(session, events, dialogue);
    this.game = { session, field };
    // By the time the title has faded out, what stands around the hero is ready.
    this.art.pictures.prepare(mapPictures(field.map));
  }

  #applySettings(): void {
    const { music, sound, largeText } = this.#settings;
    this.outside.speakers.setVolumes(music / VOLUME_STEPS, sound / VOLUME_STEPS);
    this.outside.showLargeText(largeText === 'on');
    this.#showTouch();
  }

  #showTouch(): void {
    this.outside.touch.show(touchLook(this.#settings), this.#places);
  }
}
