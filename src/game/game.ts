import Phaser from 'phaser';

import { PALETTE } from '../content/palette';
import type { GameContent } from '../content/types';
import type { Speakers } from '../platform/audio/speakers';
import type { ActionState } from '../platform/input/actions';
import { pollGamepads } from '../platform/input/devices';
import type { Store } from '../platform/store';
import { fitZoom, VIEW } from './presenters/view';
import { BootScene } from './scenes/bootScene';
import { FieldScene } from './scenes/fieldScene';
import { HudScene } from './scenes/hudScene';
import { SCENES } from './scenes/keys';
import { PauseScene } from './scenes/pauseScene';
import { SettingsScene } from './scenes/settingsScene';
import { TitleScene } from './scenes/titleScene';
import { Services } from './services';

/** What the game needs from the page it runs on. */
export interface Host {
  readonly parent: HTMLElement;
  readonly content: GameContent;
  readonly actions: ActionState;
  readonly speakers: Speakers;
  readonly store: Store;
  /** Where the pictures are, ending in a slash. */
  readonly assets: string;
  /** Hands a text to screen readers. */
  readonly announce: (text: string) => void;
  readonly makeSeed: () => number;
  /** Whether the player asked their device for less motion. */
  readonly isCalm: boolean;
  /** Tells the host that the title screen is about to open. */
  readonly onReady?: (services: Services) => void;
}

/** Starts the game inside an element of the page. */
export function startGame(host: Host): Phaser.Game {
  const { parent, actions, speakers } = host;
  const zoom = (): number =>
    fitZoom({ width: parent.clientWidth, height: parent.clientHeight }, window.devicePixelRatio);

  const boot = new BootScene(host.assets, (art) => {
    const services = new Services(
      host.content,
      art,
      actions,
      speakers,
      host.store,
      host.announce,
      host.makeSeed,
      host.isCalm,
    );
    // Later screens lie over earlier ones.
    game.scene.add(SCENES.title, new TitleScene(services));
    game.scene.add(SCENES.field, new FieldScene(services));
    game.scene.add(SCENES.hud, new HudScene(services));
    game.scene.add(SCENES.pause, new PauseScene(services));
    game.scene.add(SCENES.settings, new SettingsScene(services));
    host.onReady?.(services);
    game.scene.start(SCENES.title);
    game.scene.stop(SCENES.boot);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    pixelArt: true,
    backgroundColor: PALETTE.ink,
    banner: false,
    // The game has its own controls and its own synthesiser.
    input: { keyboard: false, gamepad: false },
    audio: { noAudio: true },
    scale: {
      parent,
      mode: Phaser.Scale.NONE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: VIEW.width,
      height: VIEW.height,
      zoom: zoom(),
    },
    scene: [boot],
  });

  game.scale.on(Phaser.Scale.Events.RESIZE, () => {
    const next = zoom();
    if (next !== game.scale.zoom) {
      game.scale.setZoom(next);
    }
  });
  game.events.on(Phaser.Core.Events.PRE_STEP, () => {
    pollGamepads(navigator.getGamepads(), actions);
    speakers.update();
  });
  game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, delta: number) => {
    actions.endFrame(delta);
  });
  return game;
}
