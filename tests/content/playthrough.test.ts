import { describe, expect, it } from 'vitest';

import { buildContent } from '../../tools/content/build';
import { Robot } from '../../tools/play/robot';
import { follow, ROUTES } from '../../tools/play/routes';
import { complaints, weigh } from '../../tools/play/trials';

const content = buildContent();

const play = (id: string): Robot => {
  const robot = new Robot(content, 1);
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
  it('can be played to the end of the story', () => {
    const { state, diary } = play('story');
    expect(state.flags).toMatchObject({ 'beat-gnawbrand': true, 'told-brannoc': true });
    expect(state.position.mapId).toBe('hearthmere');
    // Somebody who takes the time to prepare should hardly ever lose.
    expect(diary.defeats).toBeLessThan(4);
  });

  it('gives up every one of its secrets', () => {
    const { state } = play('secrets');
    expect(Object.keys(state.flags).sort()).toEqual(flagsOfTheGame());
  });

  it('is neither too hard nor too easy', () => {
    expect(complaints(weigh(content, { boss: 1000, wild: 200 }))).toEqual([]);
  });
});
