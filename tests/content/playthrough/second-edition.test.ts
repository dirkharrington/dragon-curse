import { describe, expect, it } from 'vitest';

import { countOf } from '../../../src/core/items/bag';
import { visibleProps } from '../../../src/core/world/explore';
import type { WorldMap } from '../../../src/core/world/map';
import { buildContent } from '../../../tools/content/build';
import { Robot } from '../../../tools/play/robot';
import { follow } from '../../../tools/play/routes';
import { flagsOfTheBook } from '../../helpers/playthrough';
import { kept } from '../../helpers/spire';

const content = buildContent();
const { rematches } = content;

describe('the second edition', () => {
  it('can be read from the first page to the last, and costs nothing', { timeout: 600_000 }, () => {
    const before = kept(content, 'release-1-secrets');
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
    const robot = new Robot(content, kept(content, 'version-1-5-story'));
    robot.visit('open-book');
    // Nothing shows them, either: not even the picture on the last page, which has everybody on it.
    const shown = visibleProps(content.maps['second-edition'] as WorldMap, robot.state.flags).map(({ prop }) => prop);
    expect(shown.filter((id) => /tallow-ghost|una|nameless|everybody/.test(id))).toEqual(['plate-everybody-shut']);
    for (const id of ['tallow-ghost', 'una', 'nameless']) {
      robot.visit(`plate-${id}-empty`);
    }
    robot.visit('plate-everybody');
    robot.visit('bookmark');
    expect(robot.diary.battles).toBe(0);
    expect(countOf(robot.state.bag, 'title-page')).toBe(0);
  });
});
