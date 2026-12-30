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
    places: ['thornwood', 'thornhollow', 'paths-stones', 'oak-clearing', 'hollow-oak', 'oak-roots'],
    // All of the Shifting Paths have the same name, so one line is enough for them.
    inside: ['thornhollow-inn', 'thornhollow-forge', 'wrens-home', 'paths-flowers', 'paths-brook'],
    secret: ['lost-clearing'],
  },
  {
    name: COAST,
    places: ['grey-coast', 'saltwick', 'keepers-head', 'lighthouse-foot', 'lighthouse-rooms', 'lighthouse-stair', 'lamp-room', 'grey-sound', 'gull-skerry', 'bell-rock'],
    inside: ['infirmary', 'harbour-office', 'low-tide', 'slip'],
    secret: ['candle-store'],
  },
  {
    name: SOUTH,
    places: ['dunmarrow-mole', 'dunmarrow', 'pit-head', 'mine-one', 'mine-two', 'mine-deep', 'engine-hall'],
    inside: ['counting-house', 'glass-works', 'ninth-house', 'works-five', 'tull-house'],
    secret: ['gallery-thirteen'],
  },
  {
    name: DESERT,
    places: ['desert', 'oasis', 'glass-dunes', 'qasr-upper', 'qasr-lower', 'sphinx-hall', 'noon-forge'],
    inside: [],
    secret: ['tenth-palm'],
  },
  {
    name: NORTH,
    places: ['north-sea', 'seal-islet', 'frostgate', 'snowfield', 'glacier-one', 'glacier-two', 'glacier-three', 'isvarras-hall'],
    inside: ['old-school', 'seal-inn-room', 'frost-forge', 'waiting-room', 'inges-house'],
    secret: ['listening-room'],
  },
  {
    name: PEAK,
    places: ['ash-pass', 'last-camp', 'ash-slopes', 'peak-one', 'peak-two', 'peak-three', 'crater'],
    inside: [],
    secret: ['warm-valley', 'sefas-house'],
  },
  {
    name: SPIRE,
    places: ['spire-moor', 'spire-one', 'spire-two', 'spire-three', 'spire-four', 'spire-five', 'spire-top'],
    inside: [],
    secret: ['spire-cellar'],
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
  'warm-valley': 'There was one map of this valley. The goat has eaten it.',
};
