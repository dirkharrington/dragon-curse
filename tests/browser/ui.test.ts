import Phaser from 'phaser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { FoeView } from '../../src/game/presenters/battle';
import type { HeroCard } from '../../src/game/presenters/party';
import { foePicture } from '../../src/game/presenters/pictures';
import { SCENES } from '../../src/game/scenes/keys';
import { FoeFigure } from '../../src/game/ui/foeFigure';
import { HeroRow } from '../../src/game/ui/heroRow';
import { Label } from '../../src/game/ui/label';
import { THEME } from '../../src/game/ui/theme';
import { Play } from './play';

let play: Play;
let scene: Phaser.Scene;

beforeEach(async () => {
  play = await Play.open();
  scene = play.phaser.scene.getScene(SCENES.title);
});

afterEach(async () => {
  await play.close();
});

/** Every word that can be seen in a part of the screen. */
const wordsIn = ({ list }: Phaser.GameObjects.Container): readonly string[] =>
  list.flatMap((part) =>
    part instanceof Phaser.GameObjects.BitmapText && part.visible && part.text !== '' ? [part.text] : [],
  );

const CARD: HeroCard = {
  name: 'Rowan',
  level: 3,
  hp: 12,
  maxHp: 40,
  mp: 2,
  maxMp: 9,
  ailments: [],
  isShielded: false,
  isFrozen: false,
};
const FOE: FoeView = {
  name: 'Rat',
  picture: 'cellar-rat',
  enemyId: 'cellar-rat',
  isStanding: true,
  isPreparing: false,
  isCovered: false,
  isHigh: false,
  ailments: [],
};

describe('what is wrong with someone', () => {
  it('is written next to a hero in words, not only shown in a colour', () => {
    const row = new HeroRow(scene, 0, 0, 'wide');
    expect(wordsIn(row.show(CARD, null))).toEqual(['Rowan', 'HP 12/40', 'MP 2/9']);
    expect(wordsIn(row.show({ ...CARD, ailments: ['Poisoned', 'Asleep'] }, null))).toContain(
      'Poisoned, Asleep',
    );
    expect(wordsIn(row.show({ ...CARD, hp: 0 }, null))).toContain('Fallen');
  });

  it('counts what would run across the magic', () => {
    const row = new HeroRow(scene, 0, 0, 'wide');
    const full = { ...CARD, mp: 188, maxMp: 188, ailments: ['Poisoned', 'Stunned', 'Stronger'] };
    row.show(full, null);
    const [end, magic] = ['Poisoned +2', 'MP 188/188'].map((text) =>
      row.list.find((part) => part instanceof Phaser.GameObjects.BitmapText && part.text === text),
    ) as [Label, Label];
    expect(end.x - end.width).toBeGreaterThan(magic.x + magic.width);
  });

  it('makes room for a number that floats beside the hero, and comes back', async () => {
    const row = new HeroRow(scene, 0, 0, 'wide').show({ ...CARD, hp: 0 }, null);
    row.makeRoom();
    expect(wordsIn(row)).not.toContain('Fallen');
    await play.until(() => wordsIn(row).includes('Fallen'));
  });

  it('gives way to a small shield when it is nothing wrong at all', () => {
    const row = new HeroRow(scene, 0, 0, 'wide');
    const shields = () =>
      row.list.filter(
        (part) => part instanceof Phaser.GameObjects.Image && part.visible && part.frame.name === 'ui/shield',
      );
    row.show(CARD, null);
    expect(shields()).toHaveLength(0);
    row.show({ ...CARD, isShielded: true }, 'active');
    expect(shields()).toHaveLength(1);
    // The cursor needs the same place.
    row.show({ ...CARD, isShielded: true }, 'cursor');
    expect(shields()).toHaveLength(0);
  });

  it('turns the whole line cold when a hero is frozen', () => {
    const row = new HeroRow(scene, 0, 0, 'wide');
    const tints = () =>
      row.list.flatMap((part) => (part instanceof Label && part.text !== '' ? [part.tintTopLeft] : []));
    row.show({ ...CARD, ailments: ['Frozen'], isFrozen: true }, null);
    expect(tints()).toEqual([1, 2, 3, 4].map(() => THEME.text.cold));
    // Whoever is picked can still be told from the others.
    row.show({ ...CARD, ailments: ['Frozen'], isFrozen: true }, 'cursor');
    expect(tints()[0]).toBe(THEME.text.accent);
    // Whoever has fallen looks like all the others who have.
    const fallen = { ...CARD, hp: 0, ailments: ['Frozen'] };
    row.show(fallen, null);
    const before = tints();
    row.show({ ...fallen, isFrozen: true }, null);
    expect(tints()).toEqual(before);
  });

  /** An enemy whose picture is there, as it is in a battle. */
  const foe = async (x: number, id: string, lowest?: number): Promise<FoeFigure> => {
    await play.services.art.pictures.show(foePicture(id));
    return new FoeFigure(scene, x, 0, id, { onPoint: () => undefined, onTap: () => undefined }, lowest);
  };

  it('lifts an enemy off the ground, but not its shadow or its words', async () => {
    const rat = await foe(100, 'cellar-rat');
    const partOf = (name: string) =>
      rat.list.find(
        (part) => part instanceof Phaser.GameObjects.Image && (part.texture.key === name || part.frame.name === name),
      ) as Phaser.GameObjects.Image;
    rat.sync(FOE, true);
    const [picture, shadow, cursor] = [partOf('enemy/cellar-rat'), partOf('ui/foe-shadow'), partOf('ui/target')];
    const before = { picture: picture.y, shadow: shadow.y, width: shadow.displayWidth, cursor: cursor.y };
    rat.sync({ ...FOE, isHigh: true, ailments: ['In the air'] }, true);
    expect(picture.y).toBe(before.picture - THEME.battle.flight);
    expect(cursor.y).toBe(before.cursor - THEME.battle.flight);
    expect(shadow.y).toBe(before.shadow);
    expect(shadow.displayWidth).toBeLessThan(before.width);
    expect(wordsIn(rat)).toEqual(['In the air']);
    rat.sync(FOE, true);
    expect([picture.y, cursor.y, shadow.displayWidth]).toEqual([before.picture, before.cursor, before.width]);
  });

  it('is written below an enemy', async () => {
    const rat = await foe(100, 'cellar-rat');
    rat.sync(FOE, false);
    expect(wordsIn(rat)).toEqual([]);
    rat.sync({ ...FOE, ailments: ['Stunned'] }, false);
    expect(wordsIn(rat)).toEqual(['Stunned']);
    rat.sync({ ...FOE, ailments: ['In the air', 'Scales open'] }, false);
    expect(wordsIn(rat)).toEqual(['In the air, Scales open']);
  });

  it('does not begin behind the orders, but stays with its enemy', async () => {
    const leftOf = async (x: number, ailments: readonly string[]): Promise<number> => {
      const rat = await foe(x, 'cellar-rat');
      rat.sync({ ...FOE, ailments }, false);
      return (rat.list.find((part) => part instanceof Phaser.GameObjects.BitmapText) as Label).getBounds().left;
    };
    expect(await leftOf(110, ['Poisoned'])).toBeGreaterThanOrEqual(THEME.battle.party.x);
    expect(await leftOf(60, ['Stunned', 'Exposed'])).toBeLessThan(THEME.battle.party.x);
    expect(await leftOf(200, ['Poisoned'])).toBeLessThan(200 - 15);
  });

  it('is never hidden by the window of the party, however high that reaches', async () => {
    const top = 138;
    for (const id of ['cellar-rat', 'sphinx', 'drowned-keeper']) {
      const enemy = await foe(100, id, top);
      enemy.sync({ ...FOE, picture: id, ailments: ['Exposed'] }, false);
      const words = enemy.list.find((part) => part instanceof Phaser.GameObjects.BitmapText) as Label;
      expect(words.getBounds().bottom, id).toBeLessThanOrEqual(top);
    }
  });
});
