/** Everyone who can speak. Scripts may only use the names in this list. */
export interface Character {
  readonly name: string;
  /** The name of the walking sprite, if they are ever seen. */
  readonly sprite: string | null;
  readonly about: string;
}

export const HERO_SPRITE = 'rowan';
export const HERO_NAME = 'Rowan';

export const CHARACTERS: readonly Character[] = [
  { name: HERO_NAME, sprite: HERO_SPRITE, about: "The hero. Eighteen, and a blacksmith's apprentice." },
  { name: 'Brannoc', sprite: 'brannoc', about: 'Master smith of Hearthmere. Raised Rowan at the forge.' },
  { name: 'Elder Maud', sprite: 'maud', about: 'Oldest soul in the village. Remembers the last dragon.' },
  { name: 'Pip', sprite: 'pip', about: 'A child who wants to be a knight.' },
  { name: 'Hesper', sprite: 'hesper', about: 'Keeps the Copper Kettle inn.' },
  { name: 'Joss', sprite: 'joss', about: 'A travelling pedlar with a cart and an opinion on everything.' },
  { name: 'Tilda', sprite: 'tilda', about: 'Runs the watermill across the river. Always a little white with flour.' },
  { name: 'Corin', sprite: 'corin', about: 'Guards the south gate, mostly from boredom.' },
  { name: 'King Aldric', sprite: 'aldric', about: 'Thirty years on the throne, and one day that he would like to have back.' },
  { name: 'Queen Maren', sprite: 'maren', about: 'Runs the kingdom in the mornings, and lets the king think that he does.' },
  { name: 'Captain Morrow', sprite: 'morrow', about: 'Commands the castle guard. Always knows where everybody is.' },
  { name: 'Ilse', sprite: 'ilse', about: 'The royal archivist. Trusts nothing that has no source.' },
  { name: 'Orla', sprite: 'orla', about: 'The royal smith. Once lost a wager to Brannoc, and has not forgotten.' },
  { name: 'Fenn', sprite: 'fenn', about: 'Collects Lost Embers, and would rather not say why.' },
  { name: 'Hobb', sprite: 'hobb', about: 'Sells arms and armour, and tells you what happened to the last owner.' },
  { name: 'Nettie', sprite: 'nettie', about: 'The apothecary. Tries everything on herself first.' },
  { name: 'Dorrit', sprite: 'dorrit', about: 'Keeps the Sleeping Lion, where nobody has slept since the jubilee began.' },
  { name: 'Lady Ottoline', sprite: 'ottoline', about: 'Has an invitation. Would like you to know that she has an invitation.' },
  { name: 'Perrin', sprite: 'perrin', about: 'Sells paper flags, two for a copper.' },
  { name: 'Wilmot', sprite: 'wilmot', about: 'Has fed the birds at the fountain every day for forty years.' },
  { name: 'Guard', sprite: 'guard', about: 'One of the castle guard.' },
  { name: 'Sir Halvard', sprite: 'halvard', about: 'Swore to stand here until somebody relieved him. That was two hundred years ago.' },
  { name: 'Wren', sprite: 'wren', about: 'A ranger of Thornwood, who has never been lost before this morning.' },
  { name: 'Alder', sprite: 'alder', about: 'The reeve of Thornhollow. Writes everything down, while there are still words for it.' },
  { name: 'Tobin', sprite: 'tobin', about: 'Keeps the inn of Thornhollow, and can no longer say so.' },
  { name: 'Ebba', sprite: 'ebba', about: 'The smith of Thornhollow. Has forgotten what it is called, but not how it is done.' },
  { name: 'Sorrel', sprite: 'sorrel', about: 'Knows every herb in the forest. Raised Wren.' },
  { name: 'Midge', sprite: 'midge', about: 'Eight years old, and the best at hopscotch.' },
  { name: 'Bram', sprite: 'bram', about: 'Has mended the same fence for a week, and does not know why.' },
  { name: 'Linnet', sprite: 'linnet', about: 'Has a ring, and nobody to go with it.' },
  { name: 'Jory', sprite: 'jory', about: 'Rides for the harbour of Saltwick. Has not slept since the light went out.' },
  { name: 'Osric', sprite: 'osric', about: 'Runs the infirmary of Saltwick, and keeps the list of the drowned.' },
  { name: 'Marga', sprite: 'marga', about: 'Harbourmaster of Saltwick. No ship leaves without her, and at present none leaves with her.' },
  { name: 'Captain Tarn', sprite: 'tarn', about: 'Was ashore with a toothache on the night when her ship sailed without her.' },
  { name: 'Posy', sprite: 'posy', about: "Osric's apprentice. Has been doing the beds since Tuesday." },
  { name: 'Thora', sprite: 'thora', about: 'Smith and shipwright. Everything that she makes floats.' },
  { name: 'Barnaby', sprite: 'barnaby', about: 'Keeps the Low Tide. Answers to a cat.' },
  { name: 'Nat', sprite: 'nat', about: 'Six years old, with a very good throwing arm.' },
  { name: 'Pell', sprite: 'pell', about: 'Under-keeper of the lighthouse for thirty years. Has the key, and all day.' },
  { name: 'Sailor', sprite: 'sailor', about: 'One of those who sail, when anybody does.' },
  { name: 'Dov', sprite: 'dov', about: "Nat's father. Sails on the Petrel. Quite tall." },
  { name: 'The Keeper', sprite: 'keeper', about: 'Josiah Vane kept the light for forty years. One night he rowed out, and somebody came back.' },
  { name: 'Mother Bramble', sprite: null, about: 'The oldest tree in Thornwood. Every name in the village was whispered to her first.' },
  { name: 'Vezarin', sprite: null, about: 'A wizard with very good manners. So far, only a voice.' },
];
