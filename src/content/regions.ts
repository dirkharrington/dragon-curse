import type { Region } from '../core/world/chart';

export const VALE = 'Aldermere Vale';
export const WOOD = 'Thornwood';
export const COAST = 'The Grey Coast';
export const SOUTH = 'Dunmarrow';
export const DESERT = 'The Long Sand';
export const NORTH = 'The North';
export const PEAK = 'Ashen Peak';
export const SPIRE = 'The Spire';

/** All parts of the world, in the order of the story, and their maps in the order in which most people see them. */
export const REGIONS: readonly Region[] = [
  {
    name: VALE,
    about: 'Wheat, geese and one goose in particular. A river runs through it, and most news runs past.',
    places: ['hearthmere', 'mill-cellar', 'old-barrow', 'barrow-nest', 'vale', 'aldercrest', 'great-hall', 'undercroft-upper', 'undercroft-lower', 'halvards-tomb'],
    inside: [
      ...['smithy', 'inn', 'maud-cottage', 'mill', 'royal-forge', 'armoury', 'apothecary', 'ember-house', 'sleeping-lion', 'library'],
      // The same places, on a day that is only there once.
      ...['after-hall', 'after-home', 'after-town'],
    ],
    secret: ['forge-stair', 'forge-halls', 'forge-fire'],
  },
  {
    name: WOOD,
    about: 'A forest in which paths go for walks. The people have learned to wait for them.',
    places: ['thornwood', 'thornhollow', 'paths-stones', 'oak-clearing', 'hollow-oak', 'oak-roots'],
    // All of the Shifting Paths have the same name, so one line is enough for them.
    inside: ['thornhollow-inn', 'thornhollow-forge', 'wrens-home', 'paths-flowers', 'paths-brook'],
    secret: ['lost-clearing'],
  },
  {
    name: COAST,
    about: 'Wind, herring and a lighthouse. Whoever lives here counts the boats in the evening.',
    places: ['grey-coast', 'saltwick', 'keepers-head', 'lighthouse-foot', 'lighthouse-rooms', 'lighthouse-stair', 'lamp-room', 'grey-sound', 'gull-skerry', 'bell-rock'],
    inside: ['infirmary', 'harbour-office', 'low-tide', 'slip'],
    secret: ['candle-store'],
  },
  {
    name: SOUTH,
    about: 'A city that counts everything, above a mine where the counting began.',
    places: ['dunmarrow-mole', 'dunmarrow', 'pit-head', 'mine-one', 'mine-two', 'mine-deep', 'engine-hall'],
    inside: ['counting-house', 'glass-works', 'ninth-house', 'works-five', 'tull-house'],
    secret: ['gallery-thirteen'],
  },
  {
    name: DESERT,
    about: 'Sand, and below it more sand, and below that a temple. The wind tidies up at night.',
    places: ['desert', 'oasis', 'glass-dunes', 'qasr-upper', 'qasr-lower', 'sphinx-hall', 'noon-forge'],
    inside: [],
    secret: ['tenth-palm'],
  },
  {
    name: NORTH,
    about: 'Ice that remembers being a sea. People knock before they come in, to shake off the snow.',
    places: ['north-sea', 'seal-islet', 'frostgate', 'snowfield', 'glacier-one', 'glacier-two', 'glacier-three', 'isvarras-hall'],
    inside: ['old-school', 'seal-inn-room', 'frost-forge', 'waiting-room', 'inges-house'],
    secret: ['listening-room'],
  },
  {
    name: PEAK,
    about: 'A mountain that cannot sleep. It was home to dragonkeepers, as long as there was somebody to keep.',
    places: ['ash-pass', 'last-camp', 'ash-slopes', 'peak-one', 'peak-two', 'peak-three', 'crater'],
    inside: [],
    secret: ['warm-valley', 'sefas-house'],
  },
  {
    name: SPIRE,
    about: 'One tower and a great deal of moor. Somebody still sweeps the path.',
    places: ['spire-moor', 'spire-one', 'spire-two', 'spire-three', 'spire-four', 'spire-five', 'spire-top'],
    inside: [],
    secret: ['spire-cellar', 'second-edition'],
  },
];

const SHIFTING = 'You draw a path. By the time the ink is dry, it leads somewhere else.';

/** Places that nobody can draw a map of, and why. */
export const UNMAPPED: Readonly<Record<string, string>> = {
  'paths-brook': SHIFTING,
  'paths-flowers': SHIFTING,
  'paths-stones': SHIFTING,
  'lost-clearing': 'Things that come here are lost. The map would be, too.',
  'gallery-thirteen': 'This gallery is on no plan. The miners would like it to stay that way.',
  'second-edition': 'You draw a map of the page. Now there is a map on the page, and you are standing next to it.',
  'warm-valley': 'There was one map of this valley. The goat has eaten it.',
};
