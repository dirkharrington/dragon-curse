import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { MAX_LEVEL, xpForLevel } from '../../src/core/party/hero';
import { readSave } from '../../src/core/save/save';
import { lookup } from '../../src/core/state/lookup';
import type { GameState } from '../../src/core/state/state';
import { buildContent } from '../../tools/content/build';
import { Robot } from '../../tools/play/robot';
import { DAY_AFTER, follow, type Stop } from '../../tools/play/routes';

const content = buildContent();

const kept = (name: string): GameState => {
  const reading = readSave(content, readFileSync(join(import.meta.dirname, `../saves/${name}.json`), 'utf8'));
  if (!reading.isOk) {
    throw new Error(reading.why);
  }
  return reading.save.state;
};

/**
 * Somebody from an old save who has climbed the Spire since then, and is as strong as
 * anybody can be, so that no fight stands in the way of what these tests are about.
 */
function atTheLastDoor(route: string): GameState {
  const state = kept(`chapter-6-${route}`);
  const [last] = content.travel.filter(({ to }) => to.mapId === 'spire-five');
  const { to } = last as NonNullable<typeof last>;
  const seen = ['saw-moor', 'saw-spire', 'knows-bridge', 'has-bridge', 'saw-long-table', 'beat-morrow', 'saw-last-door'];
  const words = ['bridge', 'door', 'lamp', 'nothing'];
  return {
    ...state,
    chapter: 7,
    party: state.party.map((hero) => ({ ...hero, xp: xpForLevel(MAX_LEVEL) })),
    bag: { ...state.bag, ...Object.fromEntries(words.map((word) => [`word-${word}`, 1])) },
    flags: {
      ...state.flags,
      ...Object.fromEntries([...seen, ...words.flatMap((word) => [`knows-${word}`, `has-${word}`])].map((flag) => [flag, true])),
    },
    position: to,
    shrine: to,
  };
}

/** The way back to each letter for somebody who passed it by, each from the shrine that is closest. */
const FETCH: Readonly<Record<string, readonly Stop[]>> = {
  'fragment-gnawbrand': [{ travel: 'aldercrest' }, { visit: 'ilse' }, { visit: 'ilse' }],
  'fragment-bramble': [{ travel: 'oak-roots' }, { visit: 'bramble-at-rest-13' }],
  'fragment-keeper': [{ travel: 'lighthouse-stair' }, { visit: 'great-lamp-2' }],
  'fragment-ironmaw': [{ travel: 'mine-two' }, { visit: 'ironmaw-rest-0' }],
  'fragment-sphinx': [{ travel: 'qasr-lower' }, { visit: 'sphinx-2' }],
  'fragment-isvarra': [{ travel: 'frostgate' }, { visit: 'isvarra-home' }],
  'fragment-spire': [{ travel: 'spire-five' }, { visit: 'cat-bowl' }, { visit: 'big-cat-00', answer: '"Cat"' }],
};

/** Everybody and everything that gives a letter of the name, with the flag that says that it has done so. */
const LETTERS = Object.values(content.maps).flatMap(({ actors, spots }) =>
  [...actors, ...spots].flatMap(({ id, script }) =>
    lookup(content.scripts, script, 'script').flatMap((line) =>
      line.op === 'give' && line.itemId === 'name-letter' ? [{ id, letter: line.once as string }] : [],
    ),
  ),
);
/** A state in which nobody has given anybody a letter yet. */
const withoutLetters = ({ flags, bag, ...state }: GameState): GameState => ({
  ...state,
  bag: { ...bag, 'name-letter': 0 },
  flags: Object.fromEntries(Object.entries(flags).filter(([flag]) => !LETTERS.some(({ letter }) => letter === flag))),
});

const ENDINGS: Readonly<Record<string, { readonly stops: readonly Stop[]; readonly leaves: readonly string[] }>> = {
  'without a word': { stops: [{ visit: 'summit-0', answer: 'Say nothing' }, ...DAY_AFTER], leaves: ['saw-an-ending', 'seen-tune'] },
  'by its name': { stops: [{ visit: 'summit-0' }, ...DAY_AFTER], leaves: ['saw-an-ending', 'seen-name'] },
};

const raised = ({ flags }: GameState): readonly string[] => Object.keys(flags).filter((flag) => flags[flag]);

describe('the end of the story', () => {
  /** Somebody with all seven letters. */
  const ready = (): GameState => {
    const state = atTheLastDoor('secrets');
    return { ...state, flags: { ...state.flags, 'fragment-spire': true, 'letters-counted': true, 'last-door-open': true } };
  };

  it.each(Object.keys(ENDINGS))('leaves nothing behind but the memory of it, %s', (how) => {
    const { stops, leaves } = ENDINGS[how] as (typeof ENDINGS)[string];
    const before = ready();
    const robot = new Robot(content, before);
    follow(robot, { stops });
    const after = robot.state;
    expect(raised(after).filter((flag) => !raised(before).includes(flag)).sort()).toEqual([...leaves].sort());
    expect(raised(before).filter((flag) => !raised(after).includes(flag))).toEqual([]);
    expect(after.position).toEqual(before.position);
    expect(after.shrine).toEqual(before.shrine);
    expect(after.chapter).toBe(before.chapter);
    // Whoever has won keeps what they have won.
    expect(after.gold).toBeGreaterThan(before.gold);
    expect(after.armoury).toEqual(before.armoury);
  });

  it.each([
    ['without a word', 'by its name'],
    ['by its name', 'without a word'],
  ])('can be seen %s first, and %s after that', (first, second) => {
    const robot = new Robot(content, ready());
    follow(robot, { stops: [first, second].flatMap((how) => (ENDINGS[how] as (typeof ENDINGS)[string]).stops) });
    expect(robot.state.flags).toMatchObject({ 'seen-tune': true, 'seen-name': true });
  });

  it('comes just the same for whoever has no letter at all', () => {
    const robot = new Robot(content, withoutLetters(atTheLastDoor('secrets')));
    follow(robot, { stops: [{ visit: 'last-door-0' }, { visit: 'summit-0' }, ...DAY_AFTER] });
    expect(raised(robot.state)).toContain('seen-tune');
    expect(raised(robot.state)).not.toContain('seen-name');
  });

  it('lets every missing letter still be fetched from the last shrine', () => {
    const robot = new Robot(content, withoutLetters(atTheLastDoor('story')));
    const letters = [...new Set(LETTERS.map(({ letter }) => letter))];
    expect(Object.keys(FETCH).sort()).toEqual(letters.sort());
    for (const [letter, stops] of Object.entries(FETCH)) {
      expect(raised(robot.state)).not.toContain(letter);
      follow(robot, { stops });
      expect(raised(robot.state)).toContain(letter);
    }
    expect(robot.state.bag['name-letter']).toBe(7);
    follow(robot, { stops: [{ visit: 'last-door-0' }, { visit: 'summit-0' }, ...DAY_AFTER] });
    expect(raised(robot.state)).toContain('seen-name');
  });
});
