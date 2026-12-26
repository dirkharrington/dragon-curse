import type { GameContent } from '../content/types';
import type { ActionState } from '../platform/input/actions';
import type { Speakers } from '../platform/audio/speakers';
import type { Store } from '../platform/store';
import type { FieldModel } from './presenters/field';
import { parseSettings, type Settings } from './presenters/settings';
import type { FontWidths } from './presenters/text';
import type { TileSheet } from './presenters/tiles';

const SETTINGS_NAME = 'settings';
const VOLUME_STEPS = 10;

/** What the art builder tells the game about its pictures. */
export interface ArtInfo {
  readonly sheet: TileSheet;
  readonly widths: FontWidths;
}

/** Everything the screens share. */
export class Services {
  /** The walk around the world, from starting a game until going back to the title. */
  field: FieldModel | null = null;

  #settings: Settings;

  constructor(
    readonly content: GameContent,
    readonly art: ArtInfo,
    readonly actions: ActionState,
    readonly speakers: Speakers,
    private readonly store: Store,
    /** Hands a text to screen readers. */
    readonly announce: (text: string) => void,
    /** Picks the luck of a new game. */
    readonly makeSeed: () => number,
    /** Whether the player asked their device for less motion. */
    readonly isCalm: boolean,
  ) {
    this.#settings = parseSettings(store.read(SETTINGS_NAME));
    this.#applyVolumes();
  }

  get settings(): Settings {
    return this.#settings;
  }

  /** Uses new settings from now on, and keeps them for the next visit. */
  changeSettings(settings: Settings): void {
    this.#settings = settings;
    this.#applyVolumes();
    this.store.write(SETTINGS_NAME, JSON.stringify(settings));
  }

  /** The time for things that move without end, which stand still for calm players. */
  clock(time: number): number {
    return this.isCalm ? 0 : time;
  }

  /** Plays a sound effect by name. */
  playSound(soundId: string): void {
    const sound = this.content.sounds[soundId];
    if (sound !== undefined) {
      this.speakers.playSound(sound);
    }
  }

  /** Plays a song by name. A song that already plays goes on. */
  playMusic(songId: string): void {
    this.speakers.playMusic(this.content.songs[songId] ?? null);
  }

  /** Presses the main button for one frame, for taps and clicks. */
  tap(): void {
    this.actions.press('tap', 'confirm');
    this.actions.release('tap', 'confirm');
  }

  #applyVolumes(): void {
    this.speakers.setVolumes(
      this.#settings.music / VOLUME_STEPS,
      this.#settings.sound / VOLUME_STEPS,
    );
  }
}
