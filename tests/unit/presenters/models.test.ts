import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { DialogueModel } from '../../../src/game/presenters/dialogue';
import { MenuModel } from '../../../src/game/presenters/menu';
import {
  adjust,
  beatMs,
  cycle,
  DEFAULT_SETTINGS,
  encounterRate,
  lettersPerSecond,
  parseSettings,
} from '../../../src/game/presenters/settings';
import { measure, paginate, shortened, wrap } from '../../../src/game/presenters/text';
import { cameraScroll, fitZoom, inRows, isBoxOnTop, isSignBelow, spreadOut, tabsInSight } from '../../../src/game/presenters/view';

const WIDTHS = Object.fromEntries(Array.from('abcdefghijklmnopqrstuvwxyz ', (letter) => [letter, 1]));

describe('text', () => {
  it('measures only letters the font has', () => {
    expect(measure('ab?', WIDTHS)).toBe(2);
  });

  it('breaks lines between words', () => {
    expect(wrap('one two three', WIDTHS, 7)).toEqual(['one two', 'three']);
    expect(wrap('abcdefgh i', WIDTHS, 4)).toEqual(['abcdefgh', 'i']);
    expect(wrap('', WIDTHS, 4)).toEqual(['']);
  });

  it('fills pages', () => {
    expect(paginate(['a', 'b', 'c'], 2)).toEqual([['a', 'b'], ['c']]);
  });

  it('counts what does not fit', () => {
    const within = (room: number) => shortened(['one', 'two', 'three'], (text) => text.length <= room);
    expect(within(15)).toBe('one, two, three');
    expect(within(14)).toBe('one, two +1');
    expect(within(10)).toBe('one +2');
    // The first word is always there.
    expect(within(1)).toBe('one +2');
    expect(shortened([], () => true)).toBe('');
    expect(shortened(['one'], () => false)).toBe('one');
  });
});

describe('MenuModel', () => {
  const menu = (): MenuModel => new MenuModel(['a', 'b', 'c'].map((id) => ({ id, label: id })));

  it('wraps around at both ends', () => {
    const model = menu();
    expect(model.move(-1)).toBe(true);
    expect(model.selected.id).toBe('c');
    model.move(1);
    expect(model.index).toBe(0);
  });

  it('does not move when there is only one line', () => {
    expect(new MenuModel([{ id: 'a', label: 'a' }]).move(1)).toBe(false);
  });

  it('can be pointed at', () => {
    const model = menu();
    expect(model.select(2)).toBe(true);
    expect(model.select(2)).toBe(false);
    expect(model.select(9)).toBe(false);
    expect(model.selected.id).toBe('c');
  });

  it('can begin further down, but not below the last line', () => {
    const items = ['a', 'b'].map((id) => ({ id, label: id }));
    expect(new MenuModel(items, 1).selected.id).toBe('b');
    expect(new MenuModel(items, 7).selected.id).toBe('b');
  });

  it('keeps the cursor in sight when not all lines fit, and moves no more than it has to', () => {
    const lines = (count: number) =>
      Array.from({ length: count }, (_line, index) => ({ id: `${index}`, label: `${index}` }));
    const model = new MenuModel(lines(6));
    const goTo = (index: number): number => {
      model.select(index);
      return model.follow(4);
    };
    // Whatever is in sight can be pointed at without the list moving away.
    expect([0, 3, 4, 5, 2, 1, 0].map(goTo)).toEqual([0, 0, 1, 2, 2, 1, 0]);
    expect(new MenuModel(lines(2), 1).follow(4)).toBe(0);
  });

  it('stays where it was when the lines change', () => {
    const lines = (...ids: string[]) => ids.map((id) => ({ id, label: id }));
    const model = new MenuModel(lines('a', 'b', 'c', 'd', 'e'), 4);
    expect(model.follow(3)).toBe(2);
    model.select(3);
    const next = model.with(lines('a', 'b', 'c', 'x', 'e'));
    expect(next.selected.id).toBe('x');
    expect(next.follow(3)).toBe(2);
    expect(next.with(lines('a', 'b')).follow(3)).toBe(0);
  });

  it('needs at least one line', () => {
    expect(() => new MenuModel([])).toThrow('at least one line');
  });
});

describe('settings', () => {
  it('start with sensible values', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('come back as they were stored', () => {
    const own = {
      textSpeed: 'fast',
      battleSpeed: 'slow',
      largeText: 'on',
      difficulty: 'hard',
      encounters: 'fewer',
      effects: 'gentle',
      music: 0,
      sound: 10,
      touchSize: 'very large',
      touchArrows: 'right',
      touchSeeThrough: 'a lot',
      touchSideways: 'over',
    } as const;
    expect(parseSettings(JSON.stringify(own))).toEqual(own);
  });

  it.each(['{', '3', 'null', '{"textSpeed":"warp","largeText":true,"difficulty":"story","music":11,"sound":"loud"}', '{"music":-1,"sound":0.5}'])(
    'fall back when %s is stored',
    (text) => {
      expect(parseSettings(text)).toEqual(DEFAULT_SETTINGS);
    },
  );

  it('let battles go by as before for whoever has never chosen how quickly', () => {
    const speeds = ['slow', 'normal', 'fast', 'instant'].map(
      (textSpeed) => parseSettings(JSON.stringify({ textSpeed })).battleSpeed,
    );
    expect(speeds).toEqual(['slow', 'normal', 'fast', 'very fast']);
    expect(parseSettings('{"textSpeed":"slow","battleSpeed":"very fast"}').battleSpeed).toBe('very fast');
    expect(parseSettings('{"textSpeed":"fast","battleSpeed":"warp"}').battleSpeed).toBe('fast');
  });

  it('move a step at a time and stop at the ends', () => {
    expect(adjust(DEFAULT_SETTINGS, 'textSpeed', 1).textSpeed).toBe('fast');
    expect(adjust({ ...DEFAULT_SETTINGS, textSpeed: 'slow' }, 'textSpeed', -1).textSpeed).toBe('slow');
    expect(adjust(DEFAULT_SETTINGS, 'music', -1).music).toBe(5);
    expect(adjust({ ...DEFAULT_SETTINGS, sound: 10 }, 'sound', 1).sound).toBe(10);
  });

  it('go round when they are pressed', () => {
    expect(cycle(DEFAULT_SETTINGS, 'music').music).toBe(7);
    expect(cycle({ ...DEFAULT_SETTINGS, music: 10 }, 'music').music).toBe(0);
    expect(cycle({ ...DEFAULT_SETTINGS, textSpeed: 'instant' }, 'textSpeed').textSpeed).toBe('slow');
  });

  it('decide how long a battle takes and how often there is one', () => {
    const beats = (['slow', 'normal', 'fast', 'very fast'] as const).map(beatMs);
    expect(beats).toEqual([...beats].sort((a, b) => b - a));
    const rates = (['fewer', 'normal', 'more'] as const).map(encounterRate);
    expect(rates).toEqual([0.5, 1, 1.5]);
  });

  it('with a few words to choose from work like the text speed', () => {
    expect(adjust(DEFAULT_SETTINGS, 'encounters', 1).encounters).toBe('more');
    expect(adjust(DEFAULT_SETTINGS, 'effects', -1)).toBe(DEFAULT_SETTINGS);
    expect(cycle(DEFAULT_SETTINGS, 'effects').effects).toBe('gentle');
    expect(cycle(DEFAULT_SETTINGS, 'largeText').largeText).toBe('on');
    expect(adjust(DEFAULT_SETTINGS, 'difficulty', -1).difficulty).toBe('easy');
    expect(adjust(DEFAULT_SETTINGS, 'difficulty', 1).difficulty).toBe('hard');
    expect(cycle({ ...DEFAULT_SETTINGS, difficulty: 'hard' }, 'difficulty').difficulty).toBe('easy');
    expect(cycle({ ...DEFAULT_SETTINGS, encounters: 'more' }, 'encounters').encounters).toBe('fewer');
  });

  it('make text appear faster and faster', () => {
    const speeds = (['slow', 'normal', 'fast', 'instant'] as const).map(lettersPerSecond);
    expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
  });
});

describe('DialogueModel', () => {
  const make = (): DialogueModel => new DialogueModel(WIDTHS, 5);

  it('has nothing to say at first', () => {
    const model = make();
    expect(model.isOpen).toBe(false);
    expect(model.pageText).toBe('');
    expect(model.update(100, 10)).toBe(false);
    expect(model.confirm()).toEqual({ type: 'ignored' });
  });

  it('writes letter by letter', () => {
    const model = make();
    model.show({ speaker: 'Pip', text: 'abc defg' });
    expect(model.speaker).toBe('Pip');
    expect(model.lines).toEqual(['', '']);
    expect(model.update(100, 10)).toBe(true);
    expect(model.update(50, 10)).toBe(false);
    expect(model.lines).toEqual(['a', '']);
    model.update(600, 10);
    expect(model.lines).toEqual(['abc', 'defg']);
    expect(model.isPageComplete).toBe(true);
  });

  it('shows the rest at once, turns the page and finishes', () => {
    const model = make();
    model.show({ speaker: null, text: 'aaaaa bbbbb ccccc ddddd' });
    expect(model.confirm()).toEqual({ type: 'revealed' });
    expect(model.pageText).toBe('aaaaa bbbbb ccccc');
    expect(model.confirm()).toEqual({ type: 'turned' });
    expect(model.lines).toEqual(['']);
    model.update(1, Infinity);
    expect(model.lines).toEqual(['ddddd']);
    expect(model.confirm()).toEqual({ type: 'finished' });
    model.close();
    expect(model.isOpen).toBe(false);
  });

  it('shows text at once even when no time has passed', () => {
    const model = new DialogueModel(WIDTHS, 100);
    model.show({ speaker: null, text: 'abc' });
    model.update(0, 10);
    expect(model.lines).toEqual(['']);
    model.update(0, Infinity);
    expect(model.lines).toEqual(['abc']);
    expect(model.isPageComplete).toBe(true);
  });

  it('offers the answers only after the last page', () => {
    const model = make();
    model.show({ speaker: null, text: 'aaaaa bbbbb ccccc ddddd', options: ['Yes', 'No'] });
    model.confirm();
    expect(model.menu).toBeNull();
    model.confirm();
    model.update(1, Infinity);
    model.menu?.move(1);
    expect(model.confirm()).toEqual({ type: 'chosen', option: 1 });
  });
});

describe('view', () => {
  it('enlarges by whole numbers of screen pixels', () => {
    expect(fitZoom({ width: 1200, height: 700 }, 1)).toBe(3);
    expect(fitZoom({ width: 1000, height: 2000 }, 2)).toBe(2.5);
    expect(fitZoom({ width: 100, height: 100 }, 1)).toBe(1);
  });

  it('fills a small window rather than leaving a third of it empty', () => {
    expect(fitZoom({ width: 720, height: 500 }, 1)).toBe(720 / 384);
    expect(fitZoom({ width: 1000, height: 648 }, 1)).toBe(2);
  });

  it('fills the width of a phone', () => {
    expect(fitZoom({ width: 412, height: 600 }, 2.625)).toBeCloseTo(412 / 384);
  });

  it('follows the hero, but not past the edge', () => {
    const map = { width: 640, height: 480 };
    expect(cameraScroll({ x: 320, y: 240 }, map)).toEqual({ x: 128, y: 132 });
    expect(cameraScroll({ x: 0, y: 480 }, map)).toEqual({ x: 0, y: 264 });
  });

  it('puts a small room in the middle', () => {
    expect(cameraScroll({ x: 0, y: 0 }, { width: 184, height: 116 })).toEqual({ x: -100, y: -50 });
  });

  it('stands pictures next to each other', () => {
    expect(spreadOut([60], 300, 10)).toEqual([192]);
    expect(spreadOut([60, 40], 300, 10)).toEqual([167, 227]);
    // Too many for the room: they overlap, but stay inside.
    expect(spreadOut([200, 200], 300, 10)).toEqual([142, 242]);
  });

  it('shows as many tabs as there is room for, and always the chosen one', async () => {
    const sight = (chosen: number, room: number) => {
      const { first, end } = tabsInSight([30, 50, 40, 40, 50], chosen, { room, gap: 10, arrow: 10 });
      return [first, end];
    };
    expect(sight(0, 250)).toEqual([0, 5]);
    // One pixel less, and the last one has to go. The arrow takes its place.
    expect(sight(0, 249)).toEqual([0, 4]);
    expect(sight(3, 249)).toEqual([0, 4]);
    expect(sight(4, 249)).toEqual([1, 5]);
    expect(sight(2, 100)).toEqual([2, 3]);
    // Even if it has no room of its own.
    expect(sight(1, 5)).toEqual([1, 2]);
    const widths = fc.array(fc.integer({ min: 1, max: 60 }), { minLength: 1, maxLength: 8 });
    await fc.assert(
      fc.property(widths, fc.nat(7), fc.integer({ min: 80, max: 400 }), (all, chosen, room) => {
        const tab = Math.min(chosen, all.length - 1);
        const { first, end } = tabsInSight(all, tab, { room, gap: 5, arrow: 8 });
        const shown = all.slice(first, end).reduce((sum, width) => sum + width + 5, -5);
        expect(first <= tab && tab < end && end <= all.length).toBe(true);
        expect(shown + (first > 0 ? 8 : 0) + (end < all.length ? 8 : 0)).toBeLessThanOrEqual(room);
      }),
    );
  });

  it('moves the dialogue box away from the hero', () => {
    expect(isBoxOnTop(40)).toBe(false);
    expect(isBoxOnTop(180)).toBe(true);
    // A sign is not as wide, so it only makes way for somebody who stands right at the top.
    expect(isSignBelow(40)).toBe(true);
    expect(isSignBelow(100)).toBe(false);
  });
});

describe('pictures in rows', () => {
  const ROWS = { y: 76, gap: 1, perRow: 9, rows: 2 };

  it('stand in the middle of the screen', () => {
    expect(inRows(1, 80, ROWS)).toEqual([{ x: 192, y: 76 }]);
    expect(inRows(3, 40, ROWS)).toEqual([
      { x: 151, y: 76 },
      { x: 192, y: 76 },
      { x: 233, y: 76 },
    ]);
  });

  it('are divided equally when there are too many for one row', () => {
    const places = inRows(11, 40, ROWS);
    // The lowest row comes first, or the others would have to fall past those that are there.
    expect(places.map(({ y }) => y)).toEqual([...Array<number>(6).fill(96.5), ...Array<number>(5).fill(55.5)]);
    // The shorter row stands in the middle as well.
    const upper = places.slice(6).map(({ x }) => x);
    expect((Math.min(...upper) + Math.max(...upper)) / 2).toBe(192);
  });

  it('never leave the screen, and there are no more than fit', () => {
    const places = inRows(26, 40, ROWS);
    expect(places).toHaveLength(18);
    expect(Math.min(...places.map(({ x }) => x)) - 20).toBeGreaterThanOrEqual(8);
    expect(Math.max(...places.map(({ x }) => x)) + 20).toBeLessThanOrEqual(384 - 8);
    expect(new Set(places.map(({ x, y }) => `${x} ${y}`)).size).toBe(18);
  });
});
