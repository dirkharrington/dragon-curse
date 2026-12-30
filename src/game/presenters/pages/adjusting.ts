import { adjust, cycle, type SettingName, type Settings } from '../settings';
import { Page, sound, type PageRow, type PageSignal } from './page';

/** Where the settings are kept. */
export interface SettingsHolder {
  readonly settings: Settings;
  changeSettings(settings: Settings): void;
}

/** What is said about every line with a setting. */
export const HOW = 'Left and right change it.';

/** A page with settings on it: every line with a value is one, and has its name. */
export abstract class AdjustingPage extends Page {
  constructor(protected readonly holder: SettingsHolder) {
    super();
  }

  protected side(): null {
    return null;
  }

  /** Pressing the button on a setting takes it a step further, and round again. */
  protected cycle({ id }: PageRow): readonly PageSignal[] {
    return this.#change(cycle(this.holder.settings, id as SettingName));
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
