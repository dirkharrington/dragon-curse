import { adjust, cycle, isSettingName, settingsMenu, type Settings } from '../presenters/settings';
import type { Services } from '../services';
import { Label } from '../ui/label';
import { THEME } from '../ui/theme';
import { SCENES } from './keys';
import { MenuScene } from './menuScene';

/** Text speed and volumes. Opens on top of the screen it was called from. */
export class SettingsScene extends MenuScene {
  #from: string = SCENES.title;

  constructor(services: Services) {
    super(SCENES.settings, services);
  }

  init(data: { readonly from: string }): void {
    this.#from = data.from;
  }

  create(): void {
    const window = this.showMenu(settingsMenu(this.services.settings), { minWidth: 176 });
    const { width, height } = window;
    window.resize({ width, height: height + THEME.font.lineHeight + THEME.space.gap });
    const hint = new Label(this, width / 2, height, 'Left and right change a setting', 'quiet');
    window.add(hint.setX(Math.round((width - hint.width) / 2)));
  }

  protected choose(id: string): void {
    if (isSettingName(id)) {
      this.#change(cycle(this.services.settings, id));
    } else {
      this.leave();
    }
  }

  protected override nudge(id: string, by: 1 | -1): void {
    if (isSettingName(id)) {
      this.#change(adjust(this.services.settings, id, by));
    }
  }

  protected leave(): void {
    this.services.playSound('cancel');
    this.scene.resume(this.#from);
    this.scene.stop();
  }

  #change(settings: Settings): void {
    this.services.changeSettings(settings);
    this.services.playSound('cursor');
    this.list.refresh(settingsMenu(settings));
  }
}
