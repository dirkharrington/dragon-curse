import { describe, expect, it } from 'vitest';

import type { Difficulty } from '../../src/core/battle/difficulty';
import { buildContent } from '../../tools/content/build';
import { play } from '../../tools/play/journeys';
import type { Robot } from '../../tools/play/robot';

const content = buildContent();

/** A game may take this many milliseconds. How fast the computer is, is not what is tested. */
const LONGEST = 600_000;

/** How often a chapter may be lost. Somebody who takes the time to prepare should hardly ever lose. */
const MOST_DEFEATS: Readonly<Record<Difficulty, number>> = { easy: 1, normal: 3, hard: 6 };

/** Whatever goes on and off again, such as a lever. How it stands at the end means nothing. */
const SWITCHES = new Set(
  Object.values(content.scripts).flatMap((script) =>
    script.flatMap((line) => (line.op === 'set' && !line.isSet ? [line.flag] : [])),
  ),
);

/** What the book in the Study does. It is there for those who have finished everything else. */
const BOOK = new Set(['open-book', ...(content.maps['second-edition']?.spots ?? []).map(({ script }) => script)]);

/** Every flag that some script sets for good. What lies behind a switch has flags of its own. */
const flagsSetBy = (isMeant: (scriptId: string) => boolean): readonly string[] => {
  const flags = Object.entries(content.scripts).flatMap(([scriptId, script]) =>
    script.flatMap((line) =>
      !isMeant(scriptId)
        ? []
        : line.op === 'set' && line.isSet
          ? [line.flag]
          : line.op === 'give' && line.once !== null
            ? [line.once]
            : [],
    ),
  );
  return [...new Set(flags)].filter((flag) => !SWITCHES.has(flag)).sort();
};

export const flagsOfTheBook = (): readonly string[] => flagsSetBy((scriptId) => BOOK.has(scriptId));
const flagsOfTheGame = (): readonly string[] => flagsSetBy((scriptId) => !BOOK.has(scriptId));

/** Potions that are still in their chest, because the robot stood before it with a full bag. */
const potionsLeft = ({ leftBehind }: Robot): readonly string[] =>
  Object.entries(content.scripts).flatMap(([scriptId, script]) =>
    script.flatMap((line) =>
      line.op === 'give' &&
      line.once !== null &&
      content.items[line.itemId]?.kind === 'potion' &&
      leftBehind.has(scriptId)
        ? [line.once]
        : [],
    ),
  );

/** What has to be true at the end of each route. */
const GOALS: Readonly<Record<string, (robot: Robot) => void>> = {
  story: ({ state }) => {
    expect(state.flags).toMatchObject({
      'dawnbrand-mended': true,
      'names-back': true,
      'light-burns': true,
      'miners-home': true,
      'noon-struck': true,
      'has-ever-ice': true,
      'king-steady': true,
      'asked-pass': true,
      'gate-open': true,
      'dawnbrand-whole': true,
      'beat-morrow': true,
      'saw-an-ending': true,
    });
    expect(state.party.map(({ id }) => id)).toEqual(['rowan', 'wren', 'osric', 'tamsin']);
    // Back at the last shrine, as if nothing had happened, so that there is more to do.
    expect(state.position.mapId).toBe('spire-five');
    expect(state.chapter).toBe(7);
  },
  secrets: (robot) => {
    const found = [...Object.keys(robot.state.flags), ...potionsLeft(robot)];
    expect(flagsOfTheGame().filter((flag) => !found.includes(flag))).toEqual([]);
  },
};

/**
 * Plays some games on a route to the end, each with its own luck. They take long, so
 * every file that calls this has a few of them, and the files run side by side.
 */
export function playToTheEnd(
  route: string,
  games: readonly number[],
  difficulty: Difficulty = 'normal',
): void {
  describe(`the route "${route}" on ${difficulty}`, () => {
    it.each(games)('leads through the whole game, game %i', (seed) => {
      const robot = play(content, route, seed, difficulty);
      GOALS[route]?.(robot);
      for (const { defeats } of robot.chapters) {
        expect(defeats).toBeLessThanOrEqual(MOST_DEFEATS[difficulty]);
      }
    }, LONGEST);
  });
}
