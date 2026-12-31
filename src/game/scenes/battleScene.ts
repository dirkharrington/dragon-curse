import Phaser from 'phaser';

import type { GameEvent } from '../../core/state/events';
import { BattleModel, type BattleSignal } from '../presenters/battle';
import type { Look } from '../presenters/battleWords';
import type { MenuModel } from '../presenters/menu';
import { isCrowded } from '../presenters/party';
import { backdropOf, battlePictures, foePicture } from '../presenters/pictures';
import { beatMs } from '../presenters/settings';
import { wrap } from '../presenters/text';
import { spreadOut, VIEW } from '../presenters/view';
import type { Game, Services } from '../services';
import { floatNumber } from '../ui/floatingNumber';
import { FoeFigure } from '../ui/foeFigure';
import { HeroRow } from '../ui/heroRow';
import { Label, type TextTone } from '../ui/label';
import { MenuList, menuSize, type Pointing } from '../ui/menuList';
import { heroSpacing, isLit, THEME } from '../ui/theme';
import { Window } from '../ui/window';
import { SCENES } from './keys';

const { battle: LAYOUT, space: SPACE, font: FONT, time: TIME, more: MORE } = THEME;
const PADDING = SPACE.window;
const LINES = 2;

const TONES: Partial<Readonly<Record<Look['kind'], TextTone>>> = {
  critical: 'accent',
  heal: 'better',
  magic: 'better',
};

interface OpenMenu {
  readonly window: Window;
  readonly list: MenuList;
}

/** A battle: the enemies, what is happening, the orders and the party. */
export class BattleScene extends Phaser.Scene {
  #start!: GameEvent;
  #game!: Game;
  #model!: BattleModel;
  #foes: readonly FoeFigure[] = [];
  /** Which group of enemies these are. */
  #wave = 0;
  #rows: readonly HeroRow[] = [];
  #party!: Window;
  #message!: Window;
  #more!: Phaser.GameObjects.Image;
  /** The arrow that takes back the last choice, for a mouse or a finger. */
  #back!: Phaser.GameObjects.Container;
  #text: { readonly key: string; readonly labels: readonly Label[] } = { key: '', labels: [] };
  readonly #menus = new Map<MenuModel, OpenMenu>();
  #said = '';
  #isLeaving = false;
  /** What is seen behind the fighters, or will be in a moment. */
  #background = '';
  /** Every picture that only this battle needs. */
  #pictures: string[] = [];

  constructor(private readonly services: Services) {
    super(SCENES.battle);
  }

  init({ start }: { readonly start: GameEvent }): void {
    this.#start = start;
  }

  create(): void {
    const { game, content, actions, settings } = this.services;
    const battle = game?.session.state.battle ?? null;
    if (game === null || battle === null) {
      throw new Error('The battle screen needs a battle');
    }
    this.#game = game;
    this.#model = new BattleModel(game.session, this.#start, settings.difficulty);
    this.#text = { key: '', labels: [] };
    this.#menus.clear();
    this.#said = '';
    this.#isLeaving = false;
    this.#foes = [];
    actions.stopRepeating();
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      // Tapping anywhere reads on, but orders are given by tapping them.
      if (this.#model.menu === null && this.#model.picking === null) {
        this.services.tap();
      }
    });

    // They are ready by now. The field has seen to that.
    this.#pictures = [...battlePictures(content, battle.formation)];
    this.#paint(this.#model.background);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.#pictures.forEach((name) => {
        this.services.art.pictures.drop(name);
      });
    });
    this.#addFoes();
    this.#addMessage();
    this.#addParty();
    if (battle.formation.rounds === undefined) {
      // A battle that is part of a scene is fought to the music of the scene.
      const isBoss = battle.formation.foes.some((id) => content.enemies[id]?.isBoss === true);
      this.services.playMusic(battle.formation.music ?? (isBoss ? 'boss' : 'battle'));
    }
    this.cameras.main.fadeIn(TIME.fade * 2);
  }

  override update(time: number, delta: number): void {
    if (this.#isLeaving) {
      return;
    }
    const { actions, settings } = this.services;
    const signals = this.#model.update(
      delta,
      {
        cursor: actions.cursor,
        confirm: actions.isFresh('confirm'),
        cancel: actions.isFresh('cancel'),
        isHurrying: actions.isHeld('confirm'),
      },
      beatMs(settings.battleSpeed),
    );
    this.#sync(this.services.clock(time));
    signals.forEach((signal) => {
      this.#handle(signal);
    });
  }

  // Building

  /**
   * Shows what is behind the fighters, and behind everything that is there already. If the
   * light changes, the old picture fades away in front of the new one.
   */
  #paint(background: string): void {
    const name = backdropOf(background);
    const old = this.children.getByName(backdropOf(this.#background));
    this.#background = background;
    this.#pictures.push(name);
    this.services.art.pictures.prepare([name], () => {
      if (!this.textures.exists(name)) {
        // The battle was over before it came.
        return;
      }
      this.children.sendToBack(this.add.image(0, 0, name).setOrigin(0, 0).setName(name));
      if (old !== null) {
        this.tweens.add({
          targets: old,
          alpha: 0,
          duration: TIME.fade * 2,
          onComplete: () => {
            old.destroy();
          },
        });
      }
    });
  }

  /** Puts the enemies in their places, instead of those who were there before. */
  #addFoes(): void {
    const { foes, wave } = this.#model;
    this.#wave = wave;
    this.#foes.forEach((figure) => {
      figure.destroy();
    });
    const widths = foes.map(
      ({ picture }) => this.textures.getFrame(foePicture(picture)).realWidth,
    );
    const places = spreadOut(widths, LAYOUT.room, LAYOUT.gap);
    this.#foes = foes.map(
      ({ picture }, index) =>
        new FoeFigure(this, places[index] as number, index, picture, this.#pointingAt('foe'), this.#partyTop),
    );
    // Whoever comes later must not stand in front of the windows.
    if (wave > 0) {
      this.#foes.forEach((figure) => {
        this.children.moveBelow(figure, this.#message);
      });
    }
  }

  #addMessage(): void {
    const { x, y, width } = LAYOUT.message;
    this.#message = new Window(this, x, y, { width, height: this.#messageHeight(LINES) });
    this.#more = new Phaser.GameObjects.Image(this, width - MORE.right, 0, 'sprites', 'ui/more');
    this.#back = this.#makeBack();
    this.#message.add([this.#more, this.#back]);
  }

  #makeBack(): Phaser.GameObjects.Container {
    const arrow = new Phaser.GameObjects.Image(this, PADDING, PADDING + 1, 'sprites', 'ui/back');
    const width = PADDING * 2 + arrow.width;
    const height = this.#messageHeight(LINES);
    const zone = new Phaser.GameObjects.Zone(this, width / 2, height / 2, width, height);
    zone.setInteractive({ useHandCursor: true });
    zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      this.services.tap('cancel');
    });
    return new Phaser.GameObjects.Container(this, 0, 0, [arrow.setOrigin(0, 0), zone]);
  }

  #messageHeight(lines: number): number {
    return lines * FONT.lineHeight + PADDING * 2 - 3;
  }

  /** Where the window of the party begins. */
  get #partyTop(): number {
    const { length } = this.#model.heroes;
    return LAYOUT.bottom - length * heroSpacing(LAYOUT.party, length) - PADDING * 2 + 4;
  }

  #addParty(): void {
    const { x, width } = LAYOUT.party;
    const { heroes } = this.#model;
    const heroHeight = heroSpacing(LAYOUT.party, heroes.length);
    const y = this.#partyTop;
    this.#party = new Window(this, x, y, { width, height: LAYOUT.bottom - y });
    this.#rows = heroes.map((_hero, index) => {
      const row = new HeroRow(this, PADDING, PADDING + index * heroHeight, 'wide');
      row.listen(index, width - PADDING * 2, heroHeight, this.#pointingAt('hero'));
      this.#party.add(row);
      return row;
    });
  }

  /** Lets a mouse or a finger pick someone, while someone is being picked. */
  #pointingAt(part: 'foe' | 'hero'): Pointing {
    return {
      onPoint: (index) => {
        if (this.#model.point(part, index)) {
          this.services.playSound('cursor');
        }
      },
      onTap: (index) => {
        this.#model.point(part, index);
        const { picking } = this.#model;
        const isPicked = picking?.side === (part === 'foe' ? 'foes' : 'party') && picking.index === index;
        if (isPicked) {
          this.services.tap();
        }
      },
    };
  }

  /** Lets a mouse or a finger use a menu, but only while nothing is open in front of it. */
  #pointingAtMenu(menu: MenuModel): Pointing {
    const isOpen = (): boolean => this.#model.menu === menu;
    return {
      onPoint: (index) => {
        if (isOpen() && this.#model.point('row', index)) {
          this.services.playSound('cursor');
        }
      },
      onTap: (index) => {
        if (isOpen()) {
          this.#model.point('row', index);
          this.services.tap();
        }
      },
    };
  }

  // Keeping up with the model

  #sync(now: number): void {
    const { foes, heroes, picking, activeHero, isWaiting, background } = this.#model;
    if (background !== this.#background) {
      this.#paint(background);
    }
    if (this.#model.wave !== this.#wave) {
      this.#addFoes();
    }
    this.#foes.forEach((figure, index) => {
      figure.sync(
        foes[index] as (typeof foes)[number],
        picking?.side === 'foes' && picking.index === index,
      );
    });
    this.#rows.forEach((row, index) => {
      const isPicked = picking?.side === 'party' && picking.index === index;
      row.show(
        heroes[index] as (typeof heroes)[number],
        isPicked ? 'cursor' : index === activeHero ? 'active' : null,
      );
    });
    this.#syncMessage();
    this.#more.setVisible(isWaiting && isLit(now));
    this.#syncMenus();
    const { words, about } = this.#model;
    if (words !== this.#said && words !== '') {
      this.services.announce(words, about);
      this.#said = words;
    }
  }

  #syncMessage(): void {
    const { lines, canGoBack } = this.#model;
    const key = [canGoBack, ...lines].join('\n');
    if (key === this.#text.key) {
      return;
    }
    this.#text.labels.forEach((label) => {
      label.destroy();
    });
    this.#back.setVisible(canGoBack);
    const { width } = LAYOUT.message;
    const left = PADDING + (canGoBack ? SPACE.cursor : 0);
    const room = width - left - PADDING - MORE.room;
    const wrapped = lines.flatMap((line) => wrap(line, this.services.art.widths, room));
    const height = this.#messageHeight(Math.max(LINES, wrapped.length));
    const labels = wrapped.map(
      (line, index) => new Label(this, left, PADDING + index * FONT.lineHeight, line),
    );
    this.#message.resize({ width, height }).add([...labels]);
    this.#more.setY(height - MORE.bottom);
    this.#text = { key, labels };
  }

  #syncMenus(): void {
    const { menus, menu, isAsking } = this.#model;
    for (const [model, { window }] of this.#menus) {
      if (!menus.includes(model)) {
        window.destroy();
        this.#menus.delete(model);
      }
    }
    menus.forEach((model, depth) => {
      // The answers to a riddle are long, and go where the skills go.
      const open = this.#menus.get(model) ?? this.#openMenu(model, depth === 0 && !isAsking);
      open.list.refresh(model === menu);
    });
  }

  #openMenu(model: MenuModel, isFirst: boolean): OpenMenu {
    const { widths } = this.services.art;
    const size = menuSize(model.items, widths, THEME.menuWidth.battle, isFirst ? LAYOUT.orders : LAYOUT.lines);
    const window = isFirst
      ? new Window(this, SPACE.screen, LAYOUT.bottom - size.height, size)
      : new Window(this, LAYOUT.party.x, this.#party.y - SPACE.gap - size.height, size);
    const open = { window, list: new MenuList(this, window, model, this.#pointingAtMenu(model)) };
    this.#menus.set(model, open);
    return open;
  }

  // Showing what happens

  #handle(signal: BattleSignal): void {
    switch (signal.type) {
      case 'sound':
        this.services.playSound(signal.soundId);
        break;
      case 'look':
        this.#look(signal.look);
        break;
      case 'decided':
        this.services.playMusic(null);
        break;
      case 'over':
        this.#leave(signal.events);
        break;
    }
  }

  #look(look: Look): void {
    const { isGentle, isCalm } = this.services;
    const { who, kind, amount } = look;
    const isBlow = kind === 'hurt' || kind === 'critical';
    if (who.side === 'foes') {
      this.#foes[who.index]?.play(look, isGentle);
    } else if (isBlow && !isGentle) {
      this.cameras.main.shake(TIME.look * 2, LAYOUT.shake / VIEW.width);
    }
    if (kind === 'critical' && !isGentle) {
      this.cameras.main.flash(TIME.look);
    }
    if (amount !== undefined) {
      const tone = TONES[kind] ?? (who.side === 'foes' ? 'normal' : 'worse');
      const rise = isCalm ? 0 : LAYOUT.rise[who.side];
      floatNumber(this, this.#numberAt(who, rise), String(amount), tone, rise);
      if (who.side === 'party') {
        this.#rows[who.index]?.makeRoom();
      }
    }
  }

  /** Where a number starts to rise: at the head of an enemy, or below its place in the row of a hero. */
  #numberAt({ side, index }: Look['who'], rise: number): { readonly x: number; readonly y: number } {
    if (side === 'foes') {
      return (this.#foes[index] as FoeFigure).head;
    }
    const { x, y } = (this.#rows[index] as HeroRow).numberAt;
    // Where the lines are close together, the number on the next one would touch this one.
    const aside = isCrowded(this.#rows.length) && index % 2 === 1 ? LAYOUT.party.aside : 0;
    return { x: this.#party.x + x + aside, y: this.#party.y + y + rise };
  }

  #leave(events: readonly GameEvent[]): void {
    this.#isLeaving = true;
    this.cameras.main.fadeOut(TIME.fade * 2);
    this.time.delayedCall(TIME.fade * 2, () => {
      this.services.announce('');
      this.#game.field.comeBack(events);
      this.scene.resume(SCENES.field);
      this.scene.stop();
    });
  }
}
