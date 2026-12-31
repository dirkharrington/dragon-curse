import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { countOf } from '../../../src/core/items/bag';
import { readSave } from '../../../src/core/save/save';
import type { GameState } from '../../../src/core/state/state';
import { buildContent } from '../../../tools/content/build';
import { Robot } from '../../../tools/play/robot';
import { follow } from '../../../tools/play/routes';
import { flagsOfTheBook } from '../../helpers/playthrough';

const content = buildContent();
const { rematches } = content;

/** A game that somebody has finished. */
const finished = (name: string): GameState => {
  const reading = readSave(content, readFileSync(join(import.meta.dirname, `../../saves/${name}.json`), 'utf8'));
  if (!reading.isOk) {
    throw new Error(reading.why);
  }
  return reading.save.state;
};

describe('the second edition', () => {
  it('can be read from the first page to the last, and costs nothing', { timeout: 600_000 }, () => {
    const before = finished('release-1-secrets');
    const robot = new Robot(content, before);
    robot.visit('open-book');
    expect(robot.state.position.mapId).toBe('second-edition');
    for (const { id, won } of rematches) {
      follow(robot, { stops: [{ until: won, stops: [{ visit: `plate-${id}` }] }] });
    }
    const { flags, bag, gold, armoury, party } = robot.state;
    expect(flagsOfTheBook().filter((flag) => flags[flag] !== true)).toEqual([]);
    expect(robot.diary.battles).toBeGreaterThanOrEqual(rematches.length);
    expect(robot.diary.defeats).toBe(0);
    expect({ bag, gold }).toEqual({ bag: before.bag, gold: before.gold });
    // One piece for everybody, and only once.
    const owned = [...armoury, ...party.flatMap(({ gear }) => Object.values(gear))].map((piece) => piece?.itemId);
    const looks = Object.values(content.items).filter((item) => item.kind === 'gear' && item.look !== undefined);
    expect(looks.map(({ id }) => owned.filter((itemId) => itemId === id).length)).toEqual([1, 1, 1, 1]);
    robot.visit('plate-everybody', 'Read on');
    robot.visit('ribbon');
    expect(robot.state.position.mapId).toBe('spire-five');
  });

  it('leaves a page empty for whoever has not been met, and the last one shut', () => {
    const robot = new Robot(content, finished('version-1-5-story'));
    robot.visit('open-book');
    for (const id of ['tallow-ghost', 'una', 'nameless']) {
      robot.visit(`plate-${id}-empty`);
    }
    robot.visit('plate-everybody');
    robot.visit('bookmark');
    expect(robot.diary.battles).toBe(0);
    expect(countOf(robot.state.bag, 'title-page')).toBe(0);
  });
});
