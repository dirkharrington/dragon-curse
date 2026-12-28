import { describe, expect, it } from 'vitest';

import { lookup } from '../../src/core/state/lookup';
import type { GameState } from '../../src/core/state/state';
import { buildContent } from '../../tools/content/build';
import { Robot } from '../../tools/play/robot';
import { DAY_AFTER, follow, type Stop } from '../../tools/play/routes';
import { atTheLastDoor, withTheName } from '../helpers/spire';

const content = buildContent();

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

/** Somebody who has been everywhere, the cellar of the Spire included, and so has seen an ending already. */
const EVERYTHING = [
  ...['fenn-five', 'fenn-ten', 'fenn-fifteen', 'fenn-twenty', 'ember-doorstep', 'found-first-forge', 'forge-lit', 'met-una', 'beat-una'],
  ...['fenn-sat-down', 'stone-name-asked', 'stone-name-done', 'found-cellar', 'met-nameless', 'beat-nameless', 'named-robin', 'knows-robin'],
  'saw-an-ending',
];
const withEverything = (): GameState => {
  const state = withTheName(content);
  return { ...state, flags: { ...state.flags, ...Object.fromEntries(EVERYTHING.map((flag) => [flag, true] as const)) } };
};
const WHO: Readonly<Record<string, () => GameState>> = {
  'the name': () => withTheName(content),
  'every secret': withEverything,
};

const raised = ({ flags }: GameState): readonly string[] => Object.keys(flags).filter((flag) => flags[flag]);

describe('the end of the story', () => {
  it.each(
    Object.keys(ENDINGS).flatMap((how) => Object.keys(WHO).map((who) => [how, who] as const)),
  )('leaves nothing behind but the memory of it, %s, for somebody with %s', (how, who) => {
    const { stops, leaves } = ENDINGS[how] as (typeof ENDINGS)[string];
    const before = (WHO[who] as () => GameState)();
    const robot = new Robot(content, before);
    follow(robot, { stops });
    const after = robot.state;
    expect(raised(after).filter((flag) => !raised(before).includes(flag)).sort()).toEqual(
      leaves.filter((flag) => !raised(before).includes(flag)).sort(),
    );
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
    const robot = new Robot(content, withTheName(content));
    follow(robot, { stops: [first, second].flatMap((how) => (ENDINGS[how] as (typeof ENDINGS)[string]).stops) });
    expect(robot.state.flags).toMatchObject({ 'seen-tune': true, 'seen-name': true });
  });

  it('comes just the same for whoever has no letter at all', () => {
    const robot = new Robot(content, withoutLetters(atTheLastDoor(content, 'secrets')));
    follow(robot, { stops: [{ visit: 'last-door-0' }, { visit: 'summit-0' }, ...DAY_AFTER] });
    expect(raised(robot.state)).toContain('seen-tune');
    expect(raised(robot.state)).not.toContain('seen-name');
  });

  it('lets every missing letter still be fetched from the last shrine', () => {
    const robot = new Robot(content, withoutLetters(atTheLastDoor(content, 'story')));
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
