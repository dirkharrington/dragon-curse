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
    place: 'The Shifting Paths',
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
    name: 'The Patient Stove',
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
  {
    id: 'ember-lamp',
    name: 'The Lamp Without Oil',
    place: 'Dunmarrow',
    about: 'It stood on the list for four years: "Full. Full. Full." Nobody had ever filled it.',
    found: 'ember-lamp',
    clues: [
      rumour('Somebody fills the street lamps of Dunmarrow every evening. All but one.'),
      heard('tamsin-joined', 'Tamsin leaves out one lamp on her round, in the south-west. It has never needed her.'),
    ],
  },
  {
    id: 'gallery-thirteen',
    name: 'Gallery Thirteen',
    place: 'Dunmarrow Mines',
    about: 'It is on no plan. The miners took the number off the wall, and kept the room.',
    found: 'gallery-thirteen',
    clues: [
      rumour('A miner will tell you that there is no Gallery 13, and will look at the ceiling.'),
      heard('heard-of-thirteen', 'Between twelve and fourteen there are two nails in the wall, and nothing on them.'),
    ],
  },
  {
    id: 'ember-kettle',
    name: 'The Kettle Nobody Lit',
    place: 'Dunmarrow Mines',
    about: 'Twenty-three mugs of tea a day, and nobody ever had to carry coal.',
    found: 'ember-kettle',
    clues: [rumour('The best tea in the south is made in a place that is not there.')],
  },
  {
    id: 'recipe-wellspring',
    name: 'Behind the Water',
    place: 'Dunmarrow Mines',
    about: 'The recipe for the temper Wellspring, cut into the rock where only cold hands find it.',
    found: 'recipe-wellspring',
    clues: [
      rumour('Good steel remembers the water that it was quenched in.'),
      heard('heard-of-wellspring', "Idris's master quenched in water that had never seen the sun. She had it from below."),
    ],
  },
  {
    id: 'letter-four',
    name: 'The Fourth Letter',
    place: 'Dunmarrow Mines',
    about: 'An E, in the fire of an engine. It made her stronger, and it did not make her happy.',
    found: 'fragment-ironmaw',
    clues: [
      rumour('An engine does not get angry. Somebody has to put it in.'),
      heard('beat-ironmaw', 'The fire of Ironmaw has gone out. What burned in it is still lying there.'),
    ],
  },
  {
    id: 'ember-bones',
    name: 'Under the Tongue',
    place: 'The Long Sand',
    about: 'A dragon carried it for a whole life, and then for two hundred years more.',
    found: 'ember-bones',
    clues: [
      rumour('In the desert lie the bones of dragons. At night the lizards all sleep beside the same ones.'),
      heard('saw-skull', 'One skeleton in the north has no skull. It has kept something else.'),
    ],
  },
  {
    id: 'tenth-palm',
    name: 'The Tenth Palm',
    place: 'The Long Sand',
    about: 'Three palms, a little water, and somebody who can only be met from behind.',
    found: 'tenth-palm',
    clues: [
      rumour('Lulu counts the palms every evening, and sometimes there are ten.'),
      heard('first-sand', 'In the north-east stand palms that take a step back when you come. They only watch the front.'),
    ],
  },
  {
    id: 'recipe-mirage',
    name: 'The Other Smith',
    place: 'Qasr',
    about: 'The recipe for the temper Mirage, behind a door that opens for nothing.',
    found: 'recipe-mirage',
    clues: [
      rumour('One smith of Qasr was never hit in his life. They always hit the other one.'),
      heard('first-hours', 'There is a door with a moon on it. It opens when the light falls on nothing.'),
    ],
  },
  {
    id: 'ember-sundial',
    name: 'Ten Past Four',
    place: 'Qasr',
    about: 'A shadow without a sun. Something warm was sitting inside the stone.',
    found: 'ember-sundial',
    clues: [rumour('Two floors below the sand it has been the same time for two thousand years.')],
  },
  {
    id: 'letter-five',
    name: 'The Fifth Letter',
    place: 'Qasr',
    about: 'An L, on the forehead of somebody who only wanted to stop thinking.',
    found: 'fragment-sphinx',
    clues: [
      rumour('Somebody in the desert was asked a question, and has not slept since.'),
      heard('beat-sphinx', 'The Sphinx is asleep. What glowed on her forehead lies between her paws.'),
    ],
  },
  {
    id: 'ember-seal',
    name: 'The Warmest Rock',
    place: 'The North Sea',
    about: 'She was lying on it. She did not want to give it back so much as turn over.',
    found: 'ember-seal',
    clues: [
      rumour('Seals lie on snow. If one of them lies on bare rock, she has a reason.'),
      heard('saw-north-sea', 'One of the lanes in the ice leads east, to an islet. Something steams there.'),
    ],
  },
  {
    id: 'ember-snowman',
    name: 'The Middle Button',
    place: 'The Snowfield',
    about: 'A snowman with a warm heart. It would have been the end of him by the weekend.',
    found: 'ember-snowman',
    clues: [
      rumour('Somebody in the north is melting from the inside, and smiles about it.'),
      heard('saw-snowfield', 'A path in the snowfield goes north-west and stops. Somebody stands at the end of it.'),
    ],
  },
  {
    id: 'listening-room',
    name: 'The Listening Room',
    place: 'The Glacier',
    about: 'It says everything back to you, and a little more kindly.',
    found: 'listening-room',
    clues: [
      rumour('In the glacier there is a place where every word comes back once too often.'),
      heard('heard-of-echo', "Gyda's teacher went up to ask the ice something. He stands at the end of the second floor."),
    ],
  },
  {
    id: 'recipe-echo',
    name: 'What Comes Back',
    place: 'The Glacier',
    about: 'The recipe for the temper Echo. It is written there twice.',
    found: 'recipe-echo',
    clues: [rumour('A smith of Frostgate only ever had to strike once.')],
  },
  {
    id: 'letter-six',
    name: 'The Sixth Letter',
    place: 'The Glacier',
    about: 'An I, on the apron of somebody who was afraid of being too late.',
    found: 'fragment-isvarra',
    clues: [
      rumour('A healer was visited by a gentleman, and has been afraid ever since.'),
      heard('beat-isvarra', 'The letter on her apron has gone out. Isvarra would like to have it out of the house.'),
    ],
  },
];
