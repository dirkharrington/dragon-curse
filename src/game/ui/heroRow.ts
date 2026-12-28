import Phaser from 'phaser';

import { FALLEN, type HeroCard } from '../presenters/party';
import { shortened } from '../presenters/text';
import { Gauge } from './gauge';
import { Label } from './label';
import type { Pointing } from './menuList';
import { THEME } from './theme';

const GAUGE_DROP = 10;
/** From the top of a line to the middle of the large number beside it. */
const NUMBER_DROP = 8;

const { space } = THEME;
const { width: WIDTH, name: NAME, hpGauge: HP_WIDTH, mpGauge: MP_WIDTH } = THEME.battle.party;
/** The right end of the line in a battle. What is wrong with a hero stands there. */
const END = WIDTH - space.window * 2;
const HP_X = space.cursor + NAME;
const MP_X = HP_X + HP_WIDTH + space.gap;

/** Where the parts of a hero go: on one line in a battle, on two in the menu, and there closer together for four. */
const LAYOUTS = {
  wide: { hp: [HP_X, 0], mp: [MP_X, 0], ailments: [END, 0], level: null },
  tall: { hp: [space.cursor, 12], mp: [88, 12], ailments: null, level: 164 },
  snug: { hp: [space.cursor, 11], mp: [88, 11], ailments: null, level: 164 },
} as const;

/** One hero at a glance: name, health, magic, and what is wrong. */
export class HeroRow extends Phaser.GameObjects.Container {
  readonly #name: Label;
  readonly #hp: Label;
  readonly #mp: Label;
  readonly #hpGauge: Gauge;
  readonly #mpGauge: Gauge;
  readonly #end: Label;
  readonly #cursor: Phaser.GameObjects.Image;
  readonly #shield: Phaser.GameObjects.Image;
  #pause: Phaser.Time.TimerEvent | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly layout: keyof typeof LAYOUTS,
  ) {
    super(scene, x, y);
    const { hp, mp, ailments, level } = LAYOUTS[layout];
    this.#cursor = new Phaser.GameObjects.Image(scene, 0, -1, 'sprites', 'ui/cursor').setOrigin(0, 0);
    // The shield is wider than the cursor. It ends where the cursor ends, so that it does not touch the name.
    this.#shield = new Phaser.GameObjects.Image(scene, this.#cursor.width, -2, 'sprites', 'ui/shield').setOrigin(1, 0);
    this.#name = new Label(scene, THEME.space.cursor, 0, '');
    this.#hp = new Label(scene, hp[0], hp[1], '');
    this.#mp = new Label(scene, mp[0], mp[1], '');
    this.#hpGauge = new Gauge(scene, hp[0], hp[1] + GAUGE_DROP, HP_WIDTH, 'hp');
    this.#mpGauge = new Gauge(scene, mp[0], mp[1] + GAUGE_DROP, MP_WIDTH, 'mp');
    this.#end = new Label(scene, ailments?.[0] ?? level ?? 0, 0, '', 'quiet').setOrigin(1, 0);
    this.add([this.#shield, this.#cursor, this.#name, this.#hp, this.#mp, this.#hpGauge, this.#mpGauge, this.#end]);
  }

  /** Where the middle of a number about this hero comes to rest in a battle, seen from the party's window. */
  get numberAt(): { readonly x: number; readonly y: number } {
    return { x: this.x + MP_X + MP_WIDTH + THEME.battle.party.numberAt, y: this.y + NUMBER_DROP };
  }

  /** Shows a hero. The marked one is the one the cursor is on, or whose turn it is. */
  show(card: HeroCard, mark: 'cursor' | 'active' | null): this {
    const { name, level, hp, maxHp, mp, maxMp, ailments, isShielded, isFrozen } = card;
    // Whoever has fallen looks like it, whatever else is wrong.
    const isCold = isFrozen && hp > 0;
    const plain = isCold ? 'cold' : 'normal';
    this.#cursor.setVisible(mark === 'cursor');
    this.#shield.setVisible(isShielded && mark !== 'cursor');
    this.#name.setText(name).setTone(hp === 0 ? 'quiet' : mark === null ? plain : 'accent');
    this.#hp.setText(`HP ${hp}/${maxHp}`).setTone(hp === 0 ? 'worse' : plain);
    this.#mp.setText(`MP ${mp}/${maxMp}`).setTone(plain);
    this.#hpGauge.show(hp / maxHp);
    this.#mpGauge.show(maxMp === 0 ? 0 : mp / maxMp);
    if (this.layout === 'wide') {
      const room = END - this.#mp.x - this.#mp.width - space.gap;
      const wrong = shortened(ailments, (text) => this.#end.setText(text).width <= room);
      this.#end.setText(hp === 0 ? FALLEN : wrong).setTone(isCold ? 'cold' : 'worse');
    } else {
      this.#end.setText(`Level ${level}`);
    }
    return this;
  }

  /** Hides what is wrong for as long as a number floats in its place. */
  makeRoom(): void {
    this.#pause?.remove();
    this.#end.setVisible(false);
    this.#pause = this.scene.time.delayedCall(THEME.time.float, () => {
      this.#end.setVisible(true);
    });
  }

  /** Lets a mouse or a finger pick this hero. */
  listen(index: number, width: number, height: number, pointing: Pointing): this {
    const zone = new Phaser.GameObjects.Zone(this.scene, width / 2, height / 2 - 2, width, height);
    zone.setInteractive({ useHandCursor: true });
    zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => {
      pointing.onPoint(index);
    });
    zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      pointing.onTap(index);
    });
    return this.add(zone);
  }
}
