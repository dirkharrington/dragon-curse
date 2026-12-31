import type Phaser from 'phaser';
import loadContent from 'virtual:content';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { AwardPicture } from '../../src/game/ui/awardPicture';
import { Window } from '../../src/game/ui/window';
import manySecrets from '../saves/version-1-5-secrets.json?raw';
import { FlashMeter } from './flashes';
import { Play, type Visit } from './play';

const content = await loadContent();

let play: Play;

afterEach(async () => {
  await play.close();
});

/** Enough gold for one award, and nothing else that proves anything. */
const RICH: Partial<GameState> = { gold: 25_000 };
const RICH_WORDS = 'Award: Too Heavy to Carry';
/** The same, with five hundred creatures, a wish and a long walk. */
const BUSY: Partial<GameState> = {
  ...RICH,
  steps: 10_000,
  beaten: { [String(Object.keys(content.enemies)[0])]: 500 },
  flags: { wished: true },
};

/** The far end of the bridge, where the second chapter begins. */
const AT_THE_BRIDGE: Partial<GameState> = {
  position: { mapId: 'vale', x: 52, y: 22, facing: 'right' },
  flags: { 'king-cursed': true, 'sent-east': true },
};
const CHAPTER_WORDS = 'Award: Somebody Had To. It was only supposed to be a delivery.';

const open = (state: Partial<GameState>, visit: Visit = {}): Promise<Play> => Play.open({ state, isNew: true, ...visit });

const rest = (ms: number): Promise<unknown> => new Promise((resolve) => setTimeout(resolve, ms));

/** What hangs at the top right now, or null. */
const banner = (): Window | null => {
  const { list } = play.phaser.scene.getScene(SCENES.hud).children;
  return list.find((one): one is Window => one instanceof Window && one.visible && one.y < 60) ?? null;
};

const hasPicture = (): boolean => banner()?.list.some((part) => part instanceof AwardPicture) === true;

const heard = (text: string): number => play.spoken.filter((words) => words.includes(text)).length;

describe('an award', () => {
  it('has a sign at the top, after the name of the place and only once', async () => {
    play = await open(RICH);
    expect(hasPicture()).toBe(false);
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.hears(RICH_WORDS);
    expect(sounds).toHaveBeenCalledWith('award');
    expect(hasPicture()).toBe(true);
    const sign = banner() as Window;
    expect(Math.abs(sign.x + sign.width / 2 - 192)).toBeLessThan(1);
    await play.until(() => banner() === null);
    await play.frames(10);
    expect(heard(RICH_WORDS)).toBe(1);
    expect(play.kept.get('awards')).toContain('gold');
  });

  it('comes from below when somebody stands where it would hang', async () => {
    const [x, y] = [22, 3];
    play = await open({ ...RICH, position: { mapId: 'hearthmere', x, y, facing: 'down' } });
    await play.hears(RICH_WORDS);
    await play.frames(30);
    const { list } = play.phaser.scene.getScene(SCENES.hud).children;
    const sign = list.find((one): one is Window => one instanceof Window && one.list.some((part) => part instanceof AwardPicture));
    expect(sign?.y).toBeGreaterThan(108);
    expect((sign?.y ?? 0) + (sign?.height ?? 0)).toBeLessThanOrEqual(216);
  });

  it('makes room for a conversation, and comes again when nobody had the time to read it', async () => {
    play = await open({ ...RICH, position: { mapId: 'hearthmere', x: 16, y: 17, facing: 'up' } });
    await play.hears(RICH_WORDS);
    expect(play.game.field.listener?.id).toBe('pip');
    await play.press('confirm');
    await play.until(() => play.game.field.dialogue.isOpen);
    await play.frames(2);
    expect(hasPicture()).toBe(false);
    expect(heard(RICH_WORDS)).toBe(1);
    await play.readOn();
    await play.until(() => heard(RICH_WORDS) === 2);
    expect(hasPicture()).toBe(true);
  });

  it('drops in, bursts and flies out again, and nobody has to stand still for it', async () => {
    play = await open({ ...RICH, position: { mapId: 'hearthmere', x: 16, y: 18, facing: 'down' } }, { isCalm: false });
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.hears(RICH_WORDS);
    await play.walk('right', 3);
    expect(hasPicture()).toBe(true);
    await play.until(() => sounds.mock.calls.some(([id]) => id === 'award'));
    await play.frames(20);
    expect(banner()?.y).toBe(8);
    await play.until(() => banner() === null);
    expect(sounds.mock.calls.filter(([id]) => id === 'award')).toHaveLength(1);
    expect(play.isActive(SCENES.field)).toBe(true);
  });

  it('leaves at once when somebody goes through a door, and does not burst in the dark', async () => {
    play = await open({ ...RICH, position: { mapId: 'inn', x: 6, y: 7, facing: 'down' } }, { isCalm: false });
    const inTheDark: string[] = [];
    const playSound = play.services.playSound.bind(play.services);
    vi.spyOn(play.services, 'playSound').mockImplementation((id) => {
      if (id.startsWith('award') && play.phaser.scene.getScene(SCENES.field).cameras.main.fadeEffect.isRunning) {
        inTheDark.push(id);
      }
      playSound(id);
    });
    await play.hears(RICH_WORDS);
    await play.walk('down', 1);
    await play.until(() => play.game.field.state.position.mapId === 'hearthmere');
    await play.frames(2);
    expect(hasPicture()).toBe(false);
    await play.until(() => heard(RICH_WORDS) === 2);
    expect(play.spoken.at(-2)).toBe('Hearthmere');
    expect(inTheDark).toEqual([]);
  });

  it('is not told again when somebody had the time to read it', async () => {
    play = await open({ ...RICH, position: { mapId: 'hearthmere', x: 16, y: 17, facing: 'up' } });
    await play.hears(RICH_WORDS);
    await rest(1700);
    await play.press('confirm');
    await play.until(() => play.game.field.dialogue.isOpen);
    await play.frames(2);
    expect(banner()).toBeNull();
    await play.readOn();
    await play.frames(20);
    expect(heard(RICH_WORDS)).toBe(1);
  });

  it('is not lost on the way back to the title', async () => {
    play = await open(RICH);
    await play.hears(RICH_WORDS);
    await play.press('cancel', 'up', 'confirm');
    await play.hears('Anything since your last save');
    await play.press('down', 'confirm');
    await play.hears('Awards: 1 of 40. Continue');
    await play.press('confirm');
    await play.until(() => heard(RICH_WORDS) === 2);
  });

  it('is counted on the title from the first one on, and stands in the journal', async () => {
    play = await open(RICH);
    expect(play.spoken[0]).toBe('Awards: 1 of 40. Continue');
    await play.press('cancel', 'down', 'down', 'down', 'confirm');
    await play.hears('Journal');
    await play.press('left');
    await play.hears('1 of 40. Awards. Somebody Had To');
  });
});

describe('an award that is worth stopping for', () => {
  const isUp = (): boolean => play.isActive(SCENES.award);

  it('fills the screen after the card between two chapters, and leaves when somebody has seen it', async () => {
    play = await open(AT_THE_BRIDGE, { isCalm: false });
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.walk('right', 1);
    await play.hears('smell of resin');
    await play.press('confirm', 'confirm');
    await play.hears('Chapter 2');
    await rest(600);
    await play.press('confirm');
    await play.hears(CHAPTER_WORDS);
    expect(isUp()).toBe(true);
    expect(play.isActive(SCENES.field)).toBe(false);
    // Somebody who is still walking does not notice, and neither does the first moment.
    play.hold('right');
    await play.press('confirm');
    await play.until(() => sounds.mock.calls.some(([id]) => id === 'award-lands'));
    expect(isUp()).toBe(true);
    play.letGo('right');
    await play.press('confirm');
    expect(isUp()).toBe(true);
    expect(sounds).toHaveBeenCalledWith('award-grand');
    await play.press('confirm');
    await play.until(() => play.isActive(SCENES.field) && !isUp());
    expect(play.spoken.at(-1)).toBe('');
    const { steps } = play.game.field.state;
    await play.walk('right', 1);
    expect(play.game.field.state.steps).toBeGreaterThan(steps);
    await play.frames(20);
    expect(heard(CHAPTER_WORDS)).toBe(1);
    expect(play.guard.compared).toBeGreaterThan(0);
  });

  it('shares its screen when there are too many of them, and a tap closes it', async () => {
    play = await open(BUSY);
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.hears('4 awards. The Journal has the list.');
    expect(isUp()).toBe(true);
    const { list } = play.phaser.scene.getScene(SCENES.award).children;
    expect(list.filter((one) => one instanceof AwardPicture && one.visible)).toHaveLength(4);
    await rest(450);
    expect(sounds.mock.calls.map(([id]) => id)).toEqual(['award-grand']);
    await play.click(190, 100);
    await play.until(() => play.isActive(SCENES.field));
    await play.frames(20);
    expect(isUp()).toBe(false);
    expect(heard('4 awards')).toBe(1);
  });

  it('does not come together with the menu, even if somebody asks for that in the same moment', async () => {
    play = await open({ chapter: 2 });
    const { awards } = play.services;
    const nextSign = awards.nextSign.bind(awards);
    vi.spyOn(awards, 'nextSign').mockImplementationOnce(() => {
      play.hold('cancel');
      return nextSign();
    });
    await play.hears(CHAPTER_WORDS);
    await play.frames(5);
    play.letGo('cancel');
    expect(isUp()).toBe(true);
    expect(play.isActive(SCENES.page)).toBe(false);
    await rest(450);
    await play.press('confirm');
    await play.until(() => play.isActive(SCENES.field));
    await play.press('cancel');
    await play.hears('Menu');
  });

  it.each([
    ['full', 1],
    ['gentle', 0],
  ] as const)('shakes the screen when its picture lands, but not with gentle effects: %s', async (effects, times) => {
    play = await open({ chapter: 2 }, { isCalm: false, settings: { effects } });
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.hears(CHAPTER_WORDS);
    const shake = vi.spyOn(play.phaser.scene.getScene(SCENES.award).cameras.main, 'shake');
    await play.until(() => sounds.mock.calls.some(([id]) => id === 'award-grand'));
    expect(shake).toHaveBeenCalledTimes(times);
  });

  it.each([
    ['one at the top of the map', { state: RICH, isNew: true }, RICH_WORDS],
    ['one that fills the screen', { state: { chapter: 2 }, isNew: true }, CHAPTER_WORDS],
    ['every picture there is room for', { kept: { autosave: manySecrets } }, '26 awards. The Journal has the list.'],
  ] as const)('is safe for those whom flashing light makes ill: %s', async (_what, visit, words) => {
    play = await Play.open({ ...visit, isCalm: false });
    if (!('state' in visit)) {
      await play.press('confirm');
    }
    await play.hears(words);
    const meter = new FlashMeter(play.phaser);
    await rest(4500);
    // With fewer pictures, it could have missed something.
    expect(meter.pictures).toBeGreaterThan(100);
    // White would be 1.
    expect(meter.whole.most).toBeLessThan(0.25);
    expect(meter.whole.flashes).toEqual([]);
    expect(Math.max(...meter.squares.map(({ inASecond }) => inASecond))).toBeLessThanOrEqual(2);

    // It would have seen it.
    const [scene] = play.phaser.scene.getScenes(true).slice(-1);
    const white = (scene as Phaser.Scene).add.rectangle(192, 108, 384, 216, 0xffffff).setDepth(Infinity);
    await play.frames(4);
    white.destroy();
    await play.until(() => meter.whole.flashes.length === 1);
  });

  it('needs an award', async () => {
    play = await Play.open();
    const scene = play.phaser.scene.getScene<Phaser.Scene & { create: () => void }>(SCENES.award);
    expect(() => {
      scene.create();
    }).toThrow('There has to be an award');
  });
});
