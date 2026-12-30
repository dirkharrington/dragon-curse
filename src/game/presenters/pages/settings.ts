import { capitalised } from '../text';
import { AdjustingPage, HOW, type SettingsHolder } from './adjusting';
import { sound, type PageRow, type PageSignal } from './page';

const volumeLabel = (value: number): string => (value === 0 ? 'Off' : String(value));

const TOUCH: PageRow = {
  id: 'touch',
  label: 'Touch buttons',
  detail: 'Choose how large the buttons on the screen are, and where.',
};

/** Everything the player can adjust. */
export class SettingsPage extends AdjustingPage {
  protected readonly title = 'Settings';

  constructor(
    holder: SettingsHolder,
    /** Whether there are buttons on the screen. */
    private readonly hasTouch: boolean,
  ) {
    super(holder);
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
      ...(this.hasTouch ? [TOUCH] : []),
      { id: 'report', label: 'Report a problem', detail: 'Is something wrong with the game? Say so here.' },
      { id: 'back', label: 'Back', detail: 'Settings are kept as soon as you change them.' },
    ];
  }

  protected pick(row: PageRow): readonly PageSignal[] {
    const { id } = row;
    switch (id) {
      case 'keys':
      case 'touch':
        return [sound('confirm'), { type: 'opened', page: id }];
      case 'report':
        return [sound('confirm'), { type: 'reporting' }];
      case 'back':
        return this.back();
      default:
        return this.cycle(row);
    }
  }
}
