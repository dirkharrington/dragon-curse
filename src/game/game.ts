import Phaser from 'phaser';

import { PALETTE } from '../content/palette';
import type { GameContent } from '../content/types';
import { Gamepads } from '../platform/input/gamepads';
import { fitZoom, VIEW } from './presenters/view';
import { AwardScene } from './scenes/awardScene';
import { BattleScene } from './scenes/battleScene';
import { BootScene } from './scenes/bootScene';
import { ChapterScene } from './scenes/chapterScene';
import { CreditsScene } from './scenes/creditsScene';
import { FieldScene } from './scenes/fieldScene';
import { HudScene } from './scenes/hudScene';
import { SCENES } from './scenes/keys';
import { PageScene } from './scenes/pageScene';
import { TitleScene } from './scenes/titleScene';
import { Services, type Outside } from './services';
import { FrugalGame } from './ui/frugalGame';
import { Pictures } from './ui/pictures';

/** What the game needs from the page it runs on. */
export interface Host extends Outside {
  readonly parent: HTMLElement;
  readonly loadContent: () => Promise<GameContent>;
  /** Where the pictures are, ending in a slash. */
  readonly assets: string;
  /** Moves on in a large text that does not fit into its place, or back. */
  readonly turnText: (way: 1 | -1) => void;
  /** Tells the host that the title screen is about to open. */
  readonly onReady?: (services: Services) => void;
  /** Tells the host that a file did not arrive, so that there is no game. */
  readonly onBroken: () => void;
}

/** Starts the game inside an element of the page. */
export function startGame(host: Host): FrugalGame {
  const { parent, actions, controls, speakers } = host;
  const gamepads = new Gamepads(actions, controls);
  const zoom = (): number =>
    fitZoom({ width: parent.clientWidth, height: parent.clientHeight }, window.devicePixelRatio);
  let services: Services | null = null;

  const open = (): Pictures => new Pictures(game);
  const boot = new BootScene(host.assets, open, host.loadContent, (art, content) => {
    services = new Services(content, art, host);
    // Later screens lie over earlier ones.
    game.scene.add(SCENES.title, new TitleScene(services));
    game.scene.add(SCENES.field, new FieldScene(services));
    game.scene.add(SCENES.hud, new HudScene(services));
    game.scene.add(SCENES.battle, new BattleScene(services));
    game.scene.add(SCENES.page, new PageScene(services));
    game.scene.add(SCENES.chapter, new ChapterScene(services));
    game.scene.add(SCENES.credits, new CreditsScene(services));
    game.scene.add(SCENES.award, new AwardScene(services));
    host.onReady?.(services);
    game.scene.start(SCENES.title);
    game.scene.stop(SCENES.boot);
  }, host.onBroken);

  const game = new FrugalGame({
    type: Phaser.AUTO,
    pixelArt: true,
    backgroundColor: PALETTE.ink,
    banner: false,
    // The game has its own controls and its own synthesiser. What lies in front of the picture, such
    // as the touch buttons, keeps its taps to itself: the picture only feels what is meant for it.
    input: { keyboard: false, gamepad: false, windowEvents: false },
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

  let isResized = false;
  game.scale.on(Phaser.Scale.Events.RESIZE, () => {
    isResized = true;
  });
  game.events.on(Phaser.Core.Events.PRE_STEP, (_time: number, delta: number) => {
    // A window that is being resized tells so many times, but once for every picture will do.
    if (isResized) {
      game.scale.setZoom(zoom());
      isResized = false;
    }
    gamepads.poll(navigator.getGamepads());
    // Large text can be moved on every screen, so no screen has to know about it.
    if (actions.isFresh('textDown')) {
      host.turnText(1);
    } else if (actions.isFresh('textUp')) {
      host.turnText(-1);
    }
    services?.pass(delta);
    speakers.update();
  });
  game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, delta: number) => {
    actions.endFrame(delta);
  });
  return game;
}
