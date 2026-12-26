import type Phaser from 'phaser';
import content from 'virtual:content';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startGame } from '../../src/game/game';
import { SCENES } from '../../src/game/scenes/keys';
import type { Services } from '../../src/game/services';
import { Speakers } from '../../src/platform/audio/speakers';
import { ActionState, type Action } from '../../src/platform/input/actions';
import { Store } from '../../src/platform/store';

const WAIT = { timeout: 5000, interval: 16 };

let game: Phaser.Game;
let services: Services;
let spoken: string[];
let parent: HTMLElement;
let actions: ActionState;
let kept: Map<string, string>;

const open = async (isCalm: boolean): Promise<void> => {
  spoken = [];
  actions = new ActionState();
  parent = document.createElement('div');
  parent.style.cssText = 'position: fixed; inset: 0; width: 768px; height: 432px;';
  document.body.append(parent);
  services = await new Promise<Services>((resolve) => {
    game = startGame({
      parent,
      content,
      assets: '/assets/',
      actions,
      speakers: new Speakers(() => new AudioContext()),
      store: new Store(
        () => ({
          getItem: (name) => kept.get(name) ?? null,
          setItem: (name, text) => {
            kept.set(name, text);
          },
        }),
        '',
      ),
      announce: (text) => spoken.push(text),
      makeSeed: () => 7,
      isCalm,
      onReady: resolve,
    });
  });
  await hears('New Game');
};

const hears = async (text: string): Promise<void> => {
  await vi.waitFor(() => {
    expect(spoken.at(-1)).toContain(text);
  }, WAIT);
};

const frames = async (count: number): Promise<void> => {
  const goal = game.loop.frame + count;
  await vi.waitFor(() => {
    expect(game.loop.frame).toBeGreaterThanOrEqual(goal);
  }, WAIT);
};

const press = async (action: Action): Promise<void> => {
  actions.press('test', action);
  actions.release('test', action);
  await frames(3);
};

const isActive = (key: string): boolean => game.scene.isActive(key);

/** Clicks a place on the game's own screen. */
const click = async (x: number, y: number): Promise<void> => {
  const canvas = game.canvas;
  const box = canvas.getBoundingClientRect();
  const at = {
    clientX: box.left + (x * box.width) / 384,
    clientY: box.top + (y * box.height) / 216,
    bubbles: true,
    button: 0,
  };
  canvas.dispatchEvent(new MouseEvent('mousemove', at));
  await frames(2);
  canvas.dispatchEvent(new MouseEvent('mousedown', { ...at, buttons: 1 }));
  await frames(1);
  canvas.dispatchEvent(new MouseEvent('mouseup', at));
  await frames(3);
};

const begin = async (): Promise<void> => {
  await press('confirm');
  await hears('Dawn over Hearthmere');
};

/** Reads on until nobody speaks any more, giving the first answer to every question. */
const readOn = async (): Promise<void> => {
  while (services.field?.state.script !== null) {
    await press('confirm');
  }
};

/** Walks a number of steps, or fewer if something is in the way. */
const walk = async (direction: 'up' | 'down' | 'left' | 'right', steps: number): Promise<void> => {
  const field = services.field;
  const goal = (field?.state.steps ?? 0) + steps;
  actions.press('walk', direction);
  await vi.waitFor(() => {
    expect(field?.state.steps).toBeGreaterThanOrEqual(goal);
  }, WAIT);
  actions.release('walk', direction);
  await vi.waitFor(() => {
    expect(field?.isFree || field?.isTravelling || field?.dialogue.isOpen).toBe(true);
  }, WAIT);
};

beforeEach(() => {
  kept = new Map([['settings', '{"textSpeed":"instant","music":0,"sound":0}']]);
});

afterEach(async () => {
  game.destroy(true);
  await new Promise((resolve) => setTimeout(resolve, 50));
  parent.remove();
});

describe('the title screen', () => {
  it('opens the settings and comes back', async () => {
    await open(false);
    await press('cancel');
    expect(isActive(SCENES.title)).toBe(true);
    await press('down');
    await hears('Settings');
    await press('left');
    await press('confirm');
    await hears('Text speed: Instant');
    await press('confirm');
    await hears('Text speed: Slow');
    await press('right');
    await hears('Text speed: Normal');
    await press('up');
    await hears('Back');
    await press('left');
    await press('confirm');
    await hears('Settings');
    expect(isActive(SCENES.settings)).toBe(false);
    expect(kept.get('settings')).toContain('"textSpeed":"normal"');
  });

  it('makes a sound only when a setting really changes', async () => {
    await open(true);
    await press('down');
    await press('confirm');
    await hears('Left and right change a setting');
    const play = vi.spyOn(services, 'playSound');
    await press('right');
    expect(play).not.toHaveBeenCalled();
    await press('left');
    expect(play).toHaveBeenCalledExactlyOnceWith('cursor');
  });

  it('can be used with a mouse', async () => {
    await open(true);
    await click(140, 182);
    await hears('Text speed');
    await press('cancel');
    await hears('Settings');
  });

  it('grows with the page', async () => {
    await open(true);
    expect(game.scale.zoom).toBe(2);
    parent.style.width = '384px';
    parent.style.height = '216px';
    window.dispatchEvent(new Event('resize'));
    await vi.waitFor(() => {
      expect(game.scale.zoom).toBe(1);
    }, WAIT);
  });
});

describe('the field', () => {
  it('plays the opening and lets the hero walk, talk and find things', async () => {
    await open(false);
    await begin();
    await readOn();
    expect(services.field?.isFree).toBe(true);

    await walk('left', 5);
    expect(services.field?.listener?.id).toBe('brannoc');
    await press('confirm');
    await hears('Brannoc: There you are');
    await press('confirm');
    await press('confirm');
    await press('confirm');
    await hears("I'll take it");
    // Point at the second answer and click it.
    await click(330, 141);
    await hears('You hammered half of it');
    await readOn();
    expect(services.field?.state.bag).toEqual({ 'kings-blade': 1 });
  });

  it('goes through doors and draws the next map', async () => {
    await open(true);
    await begin();
    await readOn();
    await walk('down', 2);
    await walk('left', 4);
    await walk('down', 2);
    await hears('Hearthmere');
    await vi.waitFor(() => {
      expect(services.field?.isFree).toBe(true);
    }, WAIT);
    expect(services.field?.map.id).toBe('hearthmere');
    await frames(40);
  });

  it('opens the menu in the middle of a walk', async () => {
    await open(true);
    await begin();
    await readOn();
    actions.press('walk', 'down');
    await vi.waitFor(() => {
      expect(services.field?.isFree).toBe(false);
    }, WAIT);
    await press('cancel');
    await hears('Continue');
    // The direction is still held, but it was meant for walking.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(spoken.at(-1)).toBe('Continue');
    actions.release('walk', 'down');
    await press('down');
    await hears('Settings');
  });

  it('takes a click for a key, except when there is a question', async () => {
    await open(true);
    await begin();
    await click(200, 40);
    await hears('Brannoc');
    await readOn();
    await walk('left', 5);
    await press('confirm');
    await press('confirm');
    await press('confirm');
    await press('confirm');
    await hears("I'll take it");
    await click(200, 20);
    await hears("I'll take it");
  });

  it('stops for the menu and goes back to the title', async () => {
    await open(true);
    await begin();
    await press('cancel');
    expect(isActive(SCENES.pause)).toBe(false);
    await readOn();

    await press('cancel');
    await hears('Continue');
    await press('confirm');
    expect(isActive(SCENES.field)).toBe(true);

    await press('cancel');
    await press('down');
    await press('confirm');
    await hears('Text speed');
    await press('cancel');
    await hears('Settings');
    await press('cancel');
    expect(isActive(SCENES.pause)).toBe(false);

    await press('cancel');
    await press('up');
    await press('confirm');
    await hears('New Game');
    expect(services.field).toBeNull();
    // A second game starts from the beginning.
    await begin();
  });
});

describe('services', () => {
  it('cope with sounds and songs that do not exist', async () => {
    await open(true);
    expect(() => {
      services.playSound('nothing');
      services.playMusic('nothing');
    }).not.toThrow();
  });
});
