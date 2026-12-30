import type { TravelPlace } from '../core/world/travel';
import { COAST, DESERT, NORTH, PEAK, SOUTH, SPIRE, VALE, WOOD } from './regions';

/** A shrine, and a flag that tells whether the party knows it. Nobody can go to any before Tamsin has joined. */
const passed = (
  mapId: string,
  name: string,
  region: string,
  [x, y]: readonly [x: number, y: number],
  about: string,
  flag: string,
): TravelPlace => ({
  id: mapId,
  name,
  region,
  about,
  to: { mapId, x, y, facing: 'up' },
  when: [{ flag, isSet: true }],
});

/** The shrines that lead to each other, in the order of the story. */
export const TRAVEL: readonly TravelPlace[] = [
  passed('hearthmere', 'Hearthmere', VALE, [23, 19], 'The green in the middle of the village. It smells of bread and hot iron.', 'cellar-open'),
  passed('aldercrest', 'Aldercrest', VALE, [13, 26], 'The capital, below the castle where a king stands and waits.', 'king-cursed'),
  passed('vale', 'Aldermere Vale', VALE, [36, 21], 'Beside the road between the village and the city.', 'king-cursed'),
  passed('old-barrow', 'The Old Barrow', VALE, [22, 17], 'Below the hills, where the stones have names. All but one.', 'king-cursed'),
  passed('undercroft-lower', 'The Deep Undercroft', VALE, [25, 16], 'Under the great hall, among kings who do not move either.', 'sent-east'),
  passed('thornwood', 'Thornwood', WOOD, [3, 14], 'Where the road goes in under the trees.', 'names-back'),
  passed('thornhollow', 'Thornhollow', WOOD, [26, 15], 'The village that has its words back.', 'names-back'),
  passed('oak-clearing', 'The Hollow Oak', WOOD, [18, 16], 'The clearing in front of the oldest tree there is.', 'names-back'),
  passed('oak-roots', 'Among the Roots', WOOD, [12, 13], 'Deep below the oak, where it is dark and rather warm.', 'names-back'),
  passed('grey-coast', 'The Grey Coast', COAST, [42, 11], 'Between the wood and the sea. Mind the wind.', 'light-burns'),
  passed('saltwick', 'Saltwick', COAST, [22, 16], 'The harbour, with the ship and the gulls.', 'light-burns'),
  passed('lighthouse-stair', 'Under the Lamp', COAST, [22, 5], 'High up in the lighthouse. There are many steps below you.', 'light-burns'),
  passed('pit-head', 'The Pit Head', SOUTH, [10, 10], 'Outside the east gate of Dunmarrow, next to the great wheel.', 'tamsin-joined'),
  passed('mine-two', 'Galleries 7 to 14', SOUTH, [36, 20], 'Deep in the mines. Somebody keeps the lamps at number 14 filled.', 'found-gallery-fourteen'),
  passed('oasis', 'Nine Palms', DESERT, [11, 19], 'Water, shade and lentils, and somebody who sings the way.', 'heard-of-wind'),
  passed('qasr-upper', 'The Hall of Hours', DESERT, [17, 30], 'Below the Sea of Glass, where the sun comes in through the roof.', 'first-hours'),
  passed('qasr-lower', 'The Hall Without Hours', DESERT, [34, 32], 'Two floors under the sand, in front of a door that asks questions.', 'found-asking-place'),
  passed('frostgate', 'Frostgate', NORTH, [26, 18], 'Logs, snow, and a gate of ice. Dress warmly.', 'saw-frostgate'),
  passed('snowfield', 'The Snowfield', NORTH, [28, 9], 'In front of the glacier, where the path to the pass turns off.', 'saw-glacier'),
  passed('glacier-two', 'Deeper in the Ice', NORTH, [26, 13], 'Halfway down, in a long hall with a cup of tea in it.', 'saw-long-hall'),
  passed('glacier-three', 'Where It Is Quiet', NORTH, [25, 5], 'Deep in the ice, in front of a hall full of beds.', 'found-isvarra'),
  passed('last-camp', 'The Last Camp', PEAK, [21, 13], 'Three tents, a smith, and a man who sells umbrellas.', 'saw-camp'),
  passed('peak-two', 'The Listening Halls', PEAK, [27, 41], 'Inside the mountain, below pipes that go up to the crater.', 'saw-listening-halls'),
  passed('peak-three', 'Under the Fire', PEAK, [26, 39], 'So close below the crater that the walls tick.', 'saw-fire'),
  passed('warm-valley', 'The Warm Valley', PEAK, [18, 20], 'It is not on any map. The goat has eaten the map.', 'saw-valley'),
  passed('spire-moor', 'The Moor', SPIRE, [26, 23], 'Heather, a swept path, and somebody with a cart who asks whether you are real.', 'saw-moor'),
  passed('spire-three', 'The Long Table', SPIRE, [29, 38], 'Halfway up the Spire. Somebody dusts it.', 'saw-long-table'),
  passed('spire-five', 'The Study', SPIRE, [39, 7], 'All the way up, next to a purple door. There is a cushion.', 'saw-last-door'),
  passed('forge-fire', 'The First Forge', VALE, [8, 22], 'Under a statue in Aldercrest. It is warm there again.', 'forge-lit'),
];
