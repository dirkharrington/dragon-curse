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
    about: 'The goose was not guarding an egg. She only liked to be warm.',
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
];
