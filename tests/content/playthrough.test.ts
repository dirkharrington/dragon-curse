import { describe, expect, it } from 'vitest';

import { buildContent } from '../../tools/content/build';
import { Robot } from '../../tools/play/robot';
import { follow, ROUTES } from '../../tools/play/routes';
import { complaints, weigh } from '../../tools/play/trials';

const content = buildContent();

/** The games that are played on every route, each with its own luck. */
const GAMES = Array.from({ length: 12 }, (_none, index) => index + 1);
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

/** Every flag that some script can set. */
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
  return [...new Set(flags)].sort();
};

describe('the whole game', () => {
  it.each(GAMES)('can be played to the end of the story, game %i', (seed) => {
    const { state, diary } = play('story', seed);
    expect(state.flags).toMatchObject({ 'beat-gnawbrand': true, 'told-brannoc': true });
    expect(state.position.mapId).toBe('hearthmere');
    expect(diary.defeats).toBeLessThanOrEqual(MOST_DEFEATS);
  });

  it.each(GAMES)('gives up every one of its secrets, game %i', (seed) => {
    const { state, diary } = play('secrets', seed);
    expect(Object.keys(state.flags).sort()).toEqual(flagsOfTheGame());
    expect(diary.defeats).toBeLessThanOrEqual(MOST_DEFEATS);
  });

  it('is neither too hard nor too easy', () => {
    expect(complaints(weigh(content, { boss: 1000, wild: 200 }))).toEqual([]);
  });
});
