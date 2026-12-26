import { describe, expect, it } from 'vitest';

import { buildContent } from '../../tools/content/build';
import { costOfChapters, Robot } from '../../tools/play/robot';
import { follow, ROUTES } from '../../tools/play/routes';

const content = buildContent();

/** Somebody who takes the time to prepare should hardly ever lose. */
const MOST_DEFEATS = 3;

const play = (id: string, seed: number): Robot => {
  const robot = new Robot(content, seed);
  const route = ROUTES.find((one) => one.id === id);
  if (route === undefined) {
    throw new Error(`There is no route "${id}"`);
  }
  follow(robot, route);
  return robot;
};

/** Whatever goes on and off again, such as a lever. How it stands at the end means nothing. */
const SWITCHES = new Set(
  Object.values(content.scripts).flatMap((script) =>
    script.flatMap((line) => (line.op === 'set' && !line.isSet ? [line.flag] : [])),
  ),
);

/** Every flag that some script sets for good. What lies behind a switch has flags of its own. */
const flagsOfTheGame = (): readonly string[] => {
  const flags = Object.values(content.scripts).flatMap((script) =>
    script.flatMap((line) =>
      line.op === 'set' && line.isSet
        ? [line.flag]
        : line.op === 'give' && line.once !== null
          ? [line.once]
          : [],
    ),
  );
  return [...new Set(flags)].filter((flag) => !SWITCHES.has(flag)).sort();
};

/** What has to be true at the end of each route. */
const GOALS: Readonly<Record<string, (robot: Robot) => void>> = {
  story: ({ state }) => {
    expect(state.flags).toMatchObject({
      'dawnbrand-mended': true,
      'names-back': true,
      'light-burns': true,
      'miners-home': true,
      'noon-struck': true,
      'asked-north': true,
    });
    expect(state.party.map(({ id }) => id)).toEqual(['rowan', 'wren', 'osric', 'tamsin']);
    expect(state.position.mapId).toBe('saltwick');
    expect(state.chapter).toBe(4);
  },
  secrets: ({ state }) => {
    expect(Object.keys(state.flags)).toEqual(expect.arrayContaining([...flagsOfTheGame()]));
  },
};

/**
 * Plays some games on a route to the end, each with its own luck. They take long, so
 * every file that calls this has a few of them, and the files run side by side.
 */
export function playToTheEnd(route: string, games: readonly number[]): void {
  describe(`the route "${route}"`, () => {
    it.each(games)('leads through the whole game, game %i', (seed) => {
      const robot = play(route, seed);
      GOALS[route]?.(robot);
      for (const { defeats } of costOfChapters(robot.diary)) {
        expect(defeats).toBeLessThanOrEqual(MOST_DEFEATS);
      }
    });
  });
}
