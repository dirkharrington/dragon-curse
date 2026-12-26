import type { Services } from '../services';
import { THEME } from '../ui/theme';
import { SCENES } from './keys';
import { MenuScene } from './menuScene';

/** The menu that stops the walk around the world. */
export class PauseScene extends MenuScene {
  constructor(services: Services) {
    super(SCENES.pause, services);
  }

  create(): void {
    this.showMenu(
      [
        { id: 'continue', label: 'Continue' },
        { id: 'settings', label: 'Settings' },
        { id: 'title', label: 'Back to title' },
      ],
      { minWidth: THEME.menuWidth.pause },
    );
  }

  protected choose(id: string): void {
    switch (id) {
      case 'settings':
        this.openOver(SCENES.settings);
        break;
      case 'title':
        this.services.playSound('cancel');
        this.scene.stop(SCENES.hud);
        this.scene.stop(SCENES.field);
        this.scene.start(SCENES.title);
        break;
      default:
        this.leave();
    }
  }

  protected leave(): void {
    this.services.playSound('cancel');
    this.scene.resume(SCENES.field);
    this.scene.stop();
  }
}
