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
  { name: 'Vezarin', sprite: null, about: 'A wizard with very good manners. So far, only a voice.' },
];
