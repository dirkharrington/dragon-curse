import type { Region } from '../../src/core/world/chart';
import type { WorldMap } from '../../src/core/world/map';

/** The sheet with everything that can be needed at any time. */
export const ANY_TIME = 'sprites';

/**
 * Says for everything that stands on a map on which sheet its picture goes. What is only seen
 * in one part of the world goes on the sheet of that part, and what is seen in several goes
 * on the one that is always there.
 */
export function homesOf(
  maps: readonly Pick<WorldMap, 'id' | 'props'>[],
  regions: readonly Pick<Region, 'name' | 'places' | 'inside' | 'secret'>[],
): ReadonlyMap<string, string> {
  const homes = new Map<string, string>();
  for (const { id, props } of maps) {
    const region = regions.find(({ places, inside, secret }) => [places, inside, secret].some((ids) => ids.includes(id)));
    const home = region === undefined ? ANY_TIME : `props/${region.name}`;
    for (const { prop } of props) {
      homes.set(prop, (homes.get(prop) ?? home) === home ? home : ANY_TIME);
    }
  }
  return homes;
}
