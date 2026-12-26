import type { TravelPlace } from '../core/world/travel';

const VALE = 'Aldermere Vale';
const WOOD = 'Thornwood';
const COAST = 'The Grey Coast';

/** A shrine that everybody has passed by the time the first journey begins. */
const passed = (
  mapId: string,
  name: string,
  region: string,
  [x, y]: readonly [x: number, y: number],
  about: string,
): TravelPlace => ({ id: mapId, name, region, about, to: { mapId, x, y, facing: 'up' }, when: [] });

/** The shrines that lead to each other, in the order of the story. */
export const TRAVEL: readonly TravelPlace[] = [
  passed('hearthmere', 'Hearthmere', VALE, [23, 19], 'The green in the middle of the village. It smells of bread and hot iron.'),
  passed('vale', 'Aldermere Vale', VALE, [36, 21], 'Beside the road between the village and the city.'),
  passed('old-barrow', 'The Old Barrow', VALE, [22, 17], 'Below the hills, where the stones have names. All but one.'),
  passed('undercroft-lower', 'The Deep Undercroft', VALE, [25, 16], 'Under the great hall, among kings who do not move either.'),
  passed('thornwood', 'Thornwood', WOOD, [3, 14], 'Where the road goes in under the trees.'),
  passed('thornhollow', 'Thornhollow', WOOD, [26, 15], 'The village that has its words back.'),
  passed('oak-clearing', 'The Hollow Oak', WOOD, [18, 16], 'The clearing in front of the oldest tree there is.'),
  passed('oak-roots', 'Among the Roots', WOOD, [12, 13], 'Deep below the oak, where it is dark and rather warm.'),
  passed('grey-coast', 'The Grey Coast', COAST, [42, 11], 'Between the wood and the sea. Mind the wind.'),
  passed('saltwick', 'Saltwick', COAST, [22, 16], 'The harbour, with the ship and the gulls.'),
  passed('lighthouse-stair', 'Under the Lamp', COAST, [22, 5], 'High up in the lighthouse. There are many steps below you.'),
];
