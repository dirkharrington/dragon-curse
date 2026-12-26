import type { Note, Secret } from '../core/journal/journal';

/** How many secrets the finished game will have. */
export const SECRETS_PLANNED = 50;

/** Something that can be heard before anybody has said anything. */
const rumour = (text: string): Note => ({ when: [], text });

/** Something that is only known once a flag is set. */
const heard = (flag: string, text: string): Note => ({ when: [{ flag, isSet: true }], text });

/** Everything that is hidden, in the order it can be found. */
export const SECRETS: readonly Secret[] = [
  {
    id: 'ember-smithy',
    name: 'The Ember in the Slag',
    place: 'Hearthmere',
    about: 'A coal from the First Forge, thrown away with the broken castings.',
    found: 'ember-behind-smithy',
    clues: [rumour('Children know which things glow at night. Tell Pip who goes there.')],
  },
  {
    id: 'cold-room',
    name: 'The Cold Room',
    place: 'Mill Cellars',
    about: "Bricked up in the year of the flood. Tilda's grandmother never said why.",
    found: 'cellar-wall',
    clues: [
      rumour('Three hundred years of flour have been written down in the mill. Not only flour, either.'),
      heard('cellar-open', 'The accounts of the mill speak of a cold room. The cellar has no such door.'),
    ],
  },
  {
    id: 'ember-cold-room',
    name: 'The Ember on the Shelf',
    place: 'Mill Cellars',
    about: 'A shelf, a shoe and a coal from the First Forge. Somebody meant to come back.',
    found: 'ember-cold-room',
    clues: [rumour('Heat hides where nobody expects it.')],
  },
  {
    id: 'ember-goose',
    name: 'The Warm Nest',
    place: 'Aldermere Vale',
    about: 'The goose was not guarding an egg. It only liked to be warm.',
    found: 'ember-goose',
    clues: [
      rumour('Something steams beside the lake when it rains.'),
      heard('goose-met', 'The goose sits on something warm, and will not get up without a bribe.'),
    ],
  },
  {
    id: 'letter-one',
    name: 'The First Letter',
    place: 'Aldercrest',
    about: "The mark on Gnawbrand's side was dragon script: an A, the first letter of a name.",
    found: 'fragment-gnawbrand',
    clues: [
      rumour('Some marks are made to be read.'),
      heard('beat-gnawbrand', 'The brand on the barrow rat was a letter. Tell someone who reads.'),
      heard('knows-dawnbrand', 'Ilse reads everything. She might even read a rat.'),
    ],
  },
  {
    id: 'recipe-steadfast',
    name: 'One Hundred Soups',
    place: 'Aldercrest',
    about: 'The recipe for the temper Steadfast. It was filed under cookery.',
    found: 'recipe-steadfast',
    clues: [
      rumour('The old smiths knew more than they told. Orla knows a little of it.'),
      heard('heard-of-recipe', 'It is in the castle library, under cookery, because of the word TEMPER.'),
    ],
  },
  {
    id: 'ember-stump',
    name: 'The Warm Stump',
    place: 'Thornwood',
    about: 'It kept a coal from the First Forge under its bark, and mushrooms at its feet.',
    found: 'ember-stump',
    clues: [rumour('Mushrooms like it warm. Off the road, south of the first bend, there are a great many.')],
  },
  {
    id: 'ember-well',
    name: 'The Hot Well',
    place: 'Thornhollow',
    about: 'An ember lay at the bottom, and made the best tea in the forest.',
    found: 'ember-well',
    clues: [
      rumour('In Thornhollow, the water comes out of the well as people like it.'),
      heard('saw-thornhollow', 'Linnet gets hot water from the well every morning. Nobody remembers why.'),
    ],
  },
  {
    id: 'lost-heap',
    name: 'Where Lost Things Go',
    place: 'Thornwood',
    about: 'Left shoes, a clock and a kite. Nobody has put them there. It is only where they go.',
    found: 'lost-heap',
    clues: [
      rumour('Whatever is lost must be somewhere.'),
      heard('heard-of-flower', 'One flower looks the wrong way. Midge wonders what it is looking at.'),
    ],
  },
  {
    id: 'oak-wall',
    name: 'The Squirrel King',
    place: 'Hollow Oak',
    about: 'A room behind a knot, as big as a door. Whoever lived there roasted all the nuts.',
    found: 'oak-wall',
    clues: [rumour('Knock on wood. Somewhere among the roots, it sounds as if somebody had moved out.')],
  },
  {
    id: 'ember-oak',
    name: 'The Ember in the Nest',
    place: 'Hollow Oak',
    about: 'A squirrel had found it first, and had never had to hurry again.',
    found: 'ember-oak',
    clues: [rumour('Who roasts nuts inside a tree?')],
  },
  {
    id: 'recipe-thorn',
    name: "Old Ida's Four Lines",
    place: 'Hollow Oak',
    about: 'The recipe for the temper Thorn, cut into the wall beside the name of a smith.',
    found: 'recipe-thorn',
    clues: [
      rumour('Not everything that is cut into the oak is a name.'),
      heard('heard-of-thorn', "Ebba's great-grandmother left it among the roots, beside her name. Bring a light."),
    ],
  },
  {
    id: 'letter-two',
    name: 'The Second Letter',
    place: 'Hollow Oak',
    about: 'A U, burned into the oldest tree of the forest. It had eaten ten thousand names.',
    found: 'fragment-bramble',
    clues: [
      rumour('What falls between the roots stays there until somebody asks.'),
      heard('names-back', 'The letter from her chest is still lying there. Mother Bramble does not want it.'),
    ],
  },
  {
    id: 'ember-pool',
    name: 'The Rich Uncle',
    place: 'The Grey Coast',
    about: 'An ember lay at the bottom of a tide pool, and a crab had retired there.',
    found: 'ember-pool',
    clues: [rumour('The pools between the rocks are as cold as the sea. All but one.')],
  },
  {
    id: 'ember-stove',
    name: 'The Stove That Never Went Out',
    place: 'Lighthouse',
    about: 'Three generations of Vanes warmed their feet on it, and never asked.',
    found: 'ember-stove',
    clues: [rumour('A stove without ashes is a stove with a secret.')],
  },
  {
    id: 'letter-three',
    name: 'The Third Letter',
    place: 'Lighthouse',
    about: 'An R, left in the lamp of Saltwick, somewhere high, where it could be seen.',
    found: 'fragment-keeper',
    clues: [
      rumour('Sailors say that the light changed its colour before it changed its mind.'),
      heard('light-burns', 'Wren has left the letter beside the great lamp.'),
    ],
  },
  {
    id: 'candle-store',
    name: 'A Hundred Birthdays',
    place: 'Lighthouse',
    about: 'Every candle end of a hundred years, sorted by length, and nailed up.',
    found: 'candle-store',
    clues: [
      rumour('Some lights can only be seen when it is dark.'),
      heard('heard-of-store', "Beside the keeper's rooms, boards were nailed over a door. In the dark it shines between them."),
    ],
  },
  {
    id: 'tallow-ghost',
    name: 'The Tallow Ghost',
    place: 'Lighthouse',
    about: 'It had waited a hundred years for its turn. It got one evening, and that was enough.',
    found: 'beat-tallow',
    clues: [
      rumour('They wait for their turn, and their turn comes when the great light goes out.'),
      heard('light-burns', 'When the lamp was out for good, something in the candle store was awake for a week.'),
    ],
  },
  {
    id: 'ember-nest',
    name: 'The Third Egg',
    place: 'Gull Skerry',
    about: 'A gull had sat on it for years. She is proud of the stone as well.',
    found: 'ember-nest',
    clues: [rumour('On Gull Skerry, one of the gulls never seems to get cold feet.')],
  },
  {
    id: 'recipe-tide',
    name: 'The Rim of the Bell',
    place: 'Bell Rock',
    about: 'The recipe for the temper Tide, cast into a bell that the sea could not lift far.',
    found: 'recipe-tide',
    clues: [
      rumour('A chapel stood on Bell Rock, and its bell knew more than one note.'),
      heard('heard-of-tide', "Thora's mother put it round the rim, where a clapper could not rub it off."),
    ],
  },
];
