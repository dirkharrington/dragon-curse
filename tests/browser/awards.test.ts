import loadContent from 'virtual:content';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { GameState } from '../../src/core/state/state';
import { SCENES } from '../../src/game/scenes/keys';
import { AwardPicture } from '../../src/game/ui/awardPicture';
import { Window } from '../../src/game/ui/window';
import { Play } from './play';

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

/** What hangs at the top right now, or null. */
const banner = (): Window | null => {
  const { list } = play.phaser.scene.getScene(SCENES.hud).children;
  return list.find((one): one is Window => one instanceof Window && one.visible && one.y < 60) ?? null;
};

const hasPicture = (): boolean => banner()?.list.some((part) => part instanceof AwardPicture) === true;

const heard = (text: string): number => play.spoken.filter((words) => words.includes(text)).length;

describe('an award', () => {
  it('has a sign at the top, after the name of the place and only once', async () => {
    play = await Play.open({ state: RICH });
    expect(hasPicture()).toBe(false);
    const sounds = vi.spyOn(play.services, 'playSound');
    await play.hears(RICH_WORDS);
    expect(sounds).toHaveBeenCalledWith('secret');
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
    play = await Play.open({ state: { ...RICH, position: { mapId: 'hearthmere', x, y, facing: 'down' } } });
    await play.hears(RICH_WORDS);
    await play.frames(30);
    const { list } = play.phaser.scene.getScene(SCENES.hud).children;
    const sign = list.find((one): one is Window => one instanceof Window && one.list.some((part) => part instanceof AwardPicture));
    expect(sign?.y).toBeGreaterThan(108);
    expect((sign?.y ?? 0) + (sign?.height ?? 0)).toBeLessThanOrEqual(216);
  });

  it('makes room for a conversation, and comes again when nobody had the time to read it', async () => {
    play = await Play.open({
      state: { ...RICH, position: { mapId: 'hearthmere', x: 16, y: 17, facing: 'up' } },
    });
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

  it('shares its sign when there are too many of them', async () => {
    play = await Play.open({ state: BUSY });
    await play.hears('4 awards. The Journal has the list.');
    expect(banner()).not.toBeNull();
    expect(hasPicture()).toBe(false);
  });

  it('is not told again when somebody had the time to read it', async () => {
    play = await Play.open({
      state: { ...RICH, position: { mapId: 'hearthmere', x: 16, y: 17, facing: 'up' } },
    });
    await play.hears(RICH_WORDS);
    await new Promise((resolve) => setTimeout(resolve, 1700));
    await play.press('confirm');
    await play.until(() => play.game.field.dialogue.isOpen);
    await play.frames(2);
    expect(banner()).toBeNull();
    await play.readOn();
    await play.frames(20);
    expect(heard(RICH_WORDS)).toBe(1);
  });

  it('is not lost on the way back to the title', async () => {
    play = await Play.open({ state: RICH });
    await play.hears(RICH_WORDS);
    await play.press('cancel', 'up', 'confirm');
    await play.hears('Anything since your last save');
    await play.press('down', 'confirm');
    await play.hears('Awards: 1 of 40. Continue');
    await play.press('confirm');
    await play.until(() => heard(RICH_WORDS) === 2);
  });

  it('is counted on the title from the first one on, and stands in the journal', async () => {
    play = await Play.open({ state: RICH });
    expect(play.spoken[0]).toBe('Awards: 1 of 40. Continue');
    await play.press('cancel', 'down', 'down', 'down', 'confirm');
    await play.hears('Journal');
    await play.press('left');
    await play.hears('1 of 40. Awards. Somebody Had To');
  });
});
