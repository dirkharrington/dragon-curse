import { describe, expect, it } from 'vitest';

import { knownQuests } from '../../../src/core/journal/journal';
import type { GameState } from '../../../src/core/state/state';
import type { Instruction, Script } from '../../../src/core/script/instructions';
import { knownPlaces, marksOn } from '../../../src/core/world/chart';
import type { WorldMap } from '../../../src/core/world/map';
import type { Point } from '../../../src/core/world/direction';
import { buildContent } from '../../../tools/content/build';
import { play } from '../../../tools/play/journeys';

const content = buildContent();
const { regions, maps } = content;
const secret = new Set(regions.flatMap((region) => region.secret));

/** What nobody has to go to, but anybody can see from afar, or walk past, or is told about. */
const OPTIONAL = ['gull-skerry', 'bell-rock', 'seal-islet'];

/** What is not one of the 50 secrets, because it is only there once the story has ended. */
const AFTER_THE_END = ['second-edition'];

/** One line of the window is for the name of the region. */
const QUESTS_THAT_FIT = 7;

/** Every square on a map that leads to a secret place, and the middle of each two of them. */
const secretWays = (mapId: string): readonly Point[] => {
  const { exits, spots } = maps[mapId] as WorldMap;
  const ways = [
    ...exits.filter(({ to }) => secret.has(to.mapId)),
    ...spots.filter(({ script }) =>
      (content.scripts[script] as Script).some((step) => step.op === 'warp' && secret.has(step.to.mapId)),
    ),
  ];
  return ways.flatMap((a) => ways.map((b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })));
};

/** What everybody and everything on some maps can do, script by script. */
const scriptsOn = (places: readonly string[]): readonly Script[] =>
  places
    .flatMap((mapId) => [...(maps[mapId] as WorldMap).actors, ...(maps[mapId] as WorldMap).spots])
    .map(({ script }) => content.scripts[script] as Script);

describe('the places that no map tells of', () => {
  const found = new Set(content.secrets.map((entry) => entry.found));
  const finds = (steps: readonly Instruction[]): boolean =>
    steps.some((step) => (step.op === 'set' && found.has(step.flag)) || (step.op === 'give' && found.has(step.once ?? '')));

  /** The place, and all others that no map tells of and that one can walk to from there. */
  const together = (mapId: string, known: readonly string[] = [mapId]): readonly string[] => {
    const next = known
      .flatMap((id) => (maps[id] as WorldMap).exits.map(({ to }) => to.mapId))
      .find((id) => secret.has(id) && !known.includes(id));
    return next === undefined ? known : together(mapId, [...known, next]);
  };

  it.each([...secret].filter((mapId) => !AFTER_THE_END.includes(mapId)))('%s belongs to one of the 50 secrets', (mapId) => {
    const places = together(mapId);
    const leadsThere = (steps: readonly Instruction[]): boolean =>
      steps.some((step) => step.op === 'warp' && places.includes(step.to.mapId));
    const doors = scriptsOn(Object.keys(maps)).filter(leadsThere);
    expect([...scriptsOn(places), ...doors].some(finds)).toBe(true);
  });

  it.each(AFTER_THE_END)('%s can only be entered after an ending', (mapId) => {
    const leadsThere = (steps: readonly Instruction[]): boolean =>
      steps.some((step) => step.op === 'warp' && step.to.mapId === mapId);
    const elsewhere = Object.values(maps).filter(({ id }) => id !== mapId);
    expect(elsewhere.flatMap(({ exits }) => exits).filter(({ to }) => to.mapId === mapId)).toEqual([]);
    const doors = elsewhere
      .flatMap(({ actors, spots }) => [...actors, ...spots])
      .filter(({ script }) => leadsThere(content.scripts[script] as Script));
    expect(doors.length).toBeGreaterThan(0);
    for (const { when } of doors) {
      expect(when).toContainEqual({ flag: 'saw-an-ending', isSet: true });
    }
  });

  it('are all the places that one gets to by finding a secret', () => {
    const behind = scriptsOn(Object.keys(maps))
      .filter(finds)
      .flatMap((steps) => steps.flatMap((step) => (step.op === 'warp' ? [step.to.mapId] : [])));
    expect(behind.length).toBeGreaterThan(0);
    expect(behind.filter((mapId) => !secret.has(mapId))).toEqual([]);
    expect(content.secrets).toHaveLength(50);
  });
});

describe('the map, for somebody who plays the whole game', () => {
  it.each([
    ['story', new Set([...secret, ...OPTIONAL])],
    ['secrets', new Set<string>()],
  ])(
    'gives no secret away and leaves nothing out, on the route "%s"',
    (route, never) => {
      const shown = new Set<string>();
      let before = content.start.mapId;
      const look = (state: GameState): void => {
        // The place where they were, as it looked when they left, and the one where they are.
        for (const mapId of new Set([before, state.position.mapId])) {
          for (const { id, x, y, to } of marksOn(content, state, mapId)) {
            const isWay = to !== undefined;
            if (isWay && !secret.has(mapId) && secretWays(mapId).some((way) => way.x === x && way.y === y)) {
              throw new Error(`The map of ${mapId} shows a way to a secret, ${id}`);
            }
          }
        }
        const open = knownQuests(state.flags, content.quests).filter(({ isDone }) => !isDone);
        for (const region of regions) {
          const places = knownPlaces(state, region);
          places.forEach((mapId) => shown.add(mapId));
          // Whoever has played with the map from the start only finds places on it that they have been to.
          expect(places.filter((mapId) => !Object.hasOwn(state.seen, mapId))).toEqual([]);
          // More of them would not fit next to the list.
          expect(open.filter((quest) => quest.region === region.name).length).toBeLessThanOrEqual(QUESTS_THAT_FIT);
        }
        before = state.position.mapId;
      };
      const { state } = play(content, route, 1, 'normal', look);
      expect([...shown].filter((mapId) => secret.has(mapId))).toEqual([]);
      expect([...shown].filter((mapId) => never.has(mapId))).toEqual([]);
      const listed = regions.flatMap(({ places }) => places);
      expect(listed.filter((mapId) => !shown.has(mapId) && !never.has(mapId))).toEqual([]);
      // Whoever only follows the story has never been to a secret place.
      expect(Object.keys(state.seen).filter((mapId) => never.has(mapId))).toEqual([]);
      expect(Object.keys(maps).length).toBeGreaterThan(100);
    },
    600_000,
  );
});
