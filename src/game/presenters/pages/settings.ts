import { adjust, cycle, type SettingName, type Settings } from '../settings';
import { capitalised } from '../text';
import { Page, sound, type PageRow, type PageSignal } from './page';

/** Where the settings are kept. */
export interface SettingsHolder {
  readonly settings: Settings;
  changeSettings(settings: Settings): void;
}

const volumeLabel = (value: number): string => (value === 0 ? 'Off' : String(value));

const HOW = 'Left and right change it.';

/** Everything the player can adjust. */
export class SettingsPage extends Page {
  protected readonly title = 'Settings';

  constructor(private readonly holder: SettingsHolder) {
    super();
  }

  protected rows(): readonly PageRow[] {
    const { textSpeed, battleSpeed, largeText, encounters, difficulty, effects, music, sound: sounds } =
      this.holder.settings;
    return [
      {
        id: 'textSpeed',
        label: 'Text speed',
        value: capitalised(textSpeed),
        detail: `How quickly people speak. ${HOW}`,
      },
      {
        id: 'battleSpeed',
        label: 'Battle speed',
        value: capitalised(battleSpeed),
        detail: `How quickly battles go by. They are quicker still while you hold down OK. ${HOW}`,
      },
      {
        id: 'largeText',
        label: 'Large text',
        value: capitalised(largeText),
        detail: `Shows what is said and what is chosen in large letters, below the picture. ${HOW}`,
      },
      {
        id: 'encounters',
        label: 'Battles',
        value: capitalised(encounters),
        detail: `How often wild creatures turn up. ${HOW}`,
      },
      {
        id: 'difficulty',
        label: 'Difficulty',
        value: capitalised(difficulty),
        detail: `How hard enemies hit. ${HOW}`,
      },
      {
        id: 'effects',
        label: 'Effects',
        value: capitalised(effects),
        detail: `Gentle keeps the screen from shaking and flashing, and snow and ash from falling. ${HOW}`,
      },
      { id: 'music', label: 'Music', value: volumeLabel(music), detail: `How loud the music is. ${HOW}` },
      {
        id: 'sound',
        label: 'Sounds',
        value: volumeLabel(sounds),
        detail: `How loud everything else is. ${HOW}`,
      },
      { id: 'keys', label: 'Keys', detail: 'Choose which keys and buttons do what.' },
      { id: 'report', label: 'Report a problem', detail: 'Is something wrong with the game? Say so here.' },
      { id: 'back', label: 'Back', detail: 'Settings are kept as soon as you change them.' },
    ];
  }

  protected side(): null {
    return null;
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    switch (id) {
      case 'keys':
        return [sound('confirm'), { type: 'opened', page: id }];
      case 'report':
        return [sound('confirm'), { type: 'reporting' }];
      case 'back':
        return this.back();
      default:
        return this.#change(cycle(this.holder.settings, id as SettingName));
    }
  }

  protected override nudge({ value, id }: PageRow, by: 1 | -1): readonly PageSignal[] {
    // Lines without a value lead somewhere else.
    return value === undefined ? [] : this.#change(adjust(this.holder.settings, id as SettingName, by));
  }

  #change(settings: Settings): readonly PageSignal[] {
    // At the end of the range there is nothing left to change.
    if (settings === this.holder.settings) {
      return [];
    }
    this.holder.changeSettings(settings);
    return [sound('cursor')];
  }
}
