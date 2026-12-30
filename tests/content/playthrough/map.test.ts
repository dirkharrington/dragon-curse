import { describe, expect, it } from 'vitest';

import type { GameState } from '../../../src/core/state/state';
import { knownPlaces, marksOn } from '../../../src/core/world/chart';
import { buildContent } from '../../../tools/content/build';
import { play } from '../../../tools/play/journeys';

const content = buildContent();
const { regions, maps } = content;
const secret = new Set(regions.flatMap((region) => region.secret));

/** What nobody has to go to, but anybody can see from afar, or walk past, or is told about. */
const OPTIONAL = ['gull-skerry', 'bell-rock', 'seal-islet'];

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
          for (const { to } of marksOn(content, state, mapId)) {
            if (typeof to === 'string' && secret.has(to) && !secret.has(mapId)) {
              throw new Error(`The map of ${mapId} shows the way to ${to}`);
            }
          }
        }
        for (const region of regions) {
          for (const mapId of knownPlaces(content, state, region)) {
            shown.add(mapId);
          }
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
