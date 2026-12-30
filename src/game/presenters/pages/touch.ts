import { hasMoved, USUAL_PLACES, type TouchPlaces } from '../../../platform/input/touchLayout';
import { USUAL_TOUCH } from '../settings';
import { capitalised } from '../text';
import { AdjustingPage, HOW, type SettingsHolder } from './adjusting';
import { sound, type PageRow, type PageSignal } from './page';

/** Where everything about the buttons on the screen is kept. */
export interface TouchHolder extends SettingsHolder {
  readonly places: TouchPlaces;
  changePlaces(places: TouchPlaces): void;
}

/** What becomes of a group of buttons that somebody has moved. */
export type Moved = 'placed' | 'refused';

/** Lets the player choose how large the buttons on the screen are, and where. */
export class TouchPage extends AdjustingPage {
  protected readonly title = 'Touch buttons';

  constructor(protected override readonly holder: TouchHolder) {
    super(holder);
  }

  protected rows(): readonly PageRow[] {
    const { settings, places } = this.holder;
    const { touchSize, touchArrows, touchSeeThrough, touchSideways } = settings;
    const isUsual =
      !hasMoved(places) &&
      touchSize === USUAL_TOUCH.touchSize &&
      touchArrows === USUAL_TOUCH.touchArrows &&
      touchSeeThrough === USUAL_TOUCH.touchSeeThrough &&
      touchSideways === USUAL_TOUCH.touchSideways;
    return [
      {
        id: 'touchSize',
        label: 'Size',
        value: capitalised(touchSize),
        detail: `How large the buttons are. They only grow as far as they fit. ${HOW}`,
      },
      {
        id: 'touchArrows',
        label: 'Sides',
        value: `Arrows ${touchArrows}`,
        detail: `Which side the arrows are on. ${HOW}`,
      },
      {
        id: 'touchSeeThrough',
        label: 'See-through',
        value: capitalised(touchSeeThrough),
        detail: `How much you can see of what is behind the buttons. ${HOW}`,
      },
      {
        id: 'touchSideways',
        label: 'Held sideways',
        value: touchSideways === 'beside' ? 'Beside the picture' : 'Over the picture',
        detail: `Over the picture, the buttons leave it the whole screen. Held upright, nothing changes. ${HOW}`,
      },
      {
        id: 'move',
        label: 'Move them',
        detail: 'Drag the buttons to where you want them. Held upright and held sideways, they have places of their own.',
      },
      {
        id: 'usual',
        label: 'Usual buttons',
        detail: 'Bring back the buttons that the game began with.',
        ...(isUsual ? { reason: 'These are the usual buttons.' } : {}),
      },
      { id: 'back', label: 'Back', detail: 'Touch buttons are kept as soon as you change them.' },
    ];
  }

  protected pick(row: PageRow): readonly PageSignal[] {
    switch (row.id) {
      case 'move':
        this.#askWhere('Drag the arrows or the round buttons to where you want them, then tap OK.');
        return [sound('confirm'), { type: 'moving', isAllowed: true }];
      case 'usual':
        this.holder.changeSettings({ ...this.holder.settings, ...USUAL_TOUCH });
        this.holder.changePlaces(USUAL_PLACES);
        return [sound('confirm')];
      case 'back':
        return this.back();
      default:
        return this.cycle(row);
    }
  }

  /** What has become of the buttons that somebody has moved. */
  override receive(moved: string): readonly PageSignal[] {
    if (moved === ('refused' satisfies Moved)) {
      this.#askWhere('Something else is there already, so they went back. Try another place.');
      return [sound('bump')];
    }
    this.#askWhere('There they are. Go on moving them, or tap OK.');
    return [sound('confirm')];
  }

  /** Waits until everything is where it should be. */
  #askWhere(text: string): void {
    this.askOutside(text, 'Done', () => [{ type: 'moving', isAllowed: false }], 'When you are finished');
  }
}
