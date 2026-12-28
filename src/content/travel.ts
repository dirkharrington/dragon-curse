import type { Condition } from '../core/state/conditions';
import type { TravelPlace } from '../core/world/travel';

const VALE = 'Aldermere Vale';
const WOOD = 'Thornwood';
const COAST = 'The Grey Coast';
const SOUTH = 'Dunmarrow';
const DESERT = 'The Long Sand';
const NORTH = 'The North';
const PEAK = 'Ashen Peak';
const SPIRE = 'The Spire';

/** A shrine that everybody has passed by the time the first journey begins. */
const passed = (
  mapId: string,
  name: string,
  region: string,
  [x, y]: readonly [x: number, y: number],
  about: string,
  when: readonly Condition[] = [],
): TravelPlace => ({ id: mapId, name, region, about, to: { mapId, x, y, facing: 'up' }, when });

/** Known from the moment that a flag is set. */
const since = (flag: string): readonly Condition[] => [{ flag, isSet: true }];

/** The shrines that lead to each other, in the order of the story. */
export const TRAVEL: readonly TravelPlace[] = [
  passed('hearthmere', 'Hearthmere', VALE, [23, 19], 'The green in the middle of the village. It smells of bread and hot iron.'),
  passed('aldercrest', 'Aldercrest', VALE, [13, 26], 'The capital, below the castle where a king stands and waits.'),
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
  passed('pit-head', 'The Pit Head', SOUTH, [10, 10], 'Outside the east gate of Dunmarrow, next to the great wheel.'),
  passed('mine-two', 'Galleries 7 to 14', SOUTH, [36, 20], 'Deep in the mines. Somebody keeps the lamps at number 14 filled.', since('found-gallery-fourteen')),
  passed('oasis', 'Nine Palms', DESERT, [11, 19], 'Water, shade and lentils, and somebody who sings the way.', since('heard-of-wind')),
  passed('qasr-upper', 'The Hall of Hours', DESERT, [17, 30], 'Below the Sea of Glass, where the sun comes in through the roof.', since('first-hours')),
  passed('qasr-lower', 'The Hall Without Hours', DESERT, [34, 32], 'Two floors under the sand, in front of a door that asks questions.', since('found-asking-place')),
  passed('frostgate', 'Frostgate', NORTH, [26, 18], 'Logs, snow, and a gate of ice. Dress warmly.', since('saw-frostgate')),
  passed('snowfield', 'The Snowfield', NORTH, [28, 9], 'In front of the glacier, where the path to the pass turns off.', since('saw-glacier')),
  passed('glacier-two', 'Deeper in the Ice', NORTH, [26, 13], 'Halfway down, in a long hall with a cup of tea in it.', since('saw-long-hall')),
  passed('glacier-three', 'Where It Is Quiet', NORTH, [25, 5], 'Deep in the ice, in front of a hall full of beds.', since('found-isvarra')),
  passed('last-camp', 'The Last Camp', PEAK, [21, 13], 'Three tents, a smith, and a man who sells umbrellas.', since('saw-camp')),
  passed('peak-two', 'The Listening Halls', PEAK, [27, 41], 'Inside the mountain, below pipes that go up to the crater.', since('saw-listening-halls')),
  passed('peak-three', 'Under the Fire', PEAK, [26, 39], 'So close below the crater that the walls tick.', since('saw-fire')),
  passed('warm-valley', 'The Warm Valley', PEAK, [18, 20], 'It is not on any map. The goat has eaten the map.', since('saw-valley')),
  passed('spire-moor', 'The Moor', SPIRE, [26, 23], 'Heather, a swept path, and somebody with a cart who asks whether you are real.', since('saw-moor')),
  passed('spire-three', 'The Long Table', SPIRE, [29, 38], 'Halfway up the Spire. Somebody dusts it.', since('saw-long-table')),
  passed('spire-five', 'The Study', SPIRE, [39, 7], 'All the way up, next to a purple door. There is a cushion.', since('saw-last-door')),
  passed('forge-fire', 'The First Forge', VALE, [8, 22], 'Under a statue in Aldercrest. It is warm there again.', since('forge-lit')),
];
