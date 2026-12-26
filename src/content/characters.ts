/** Everyone who can speak. Scripts may only use the names in this list. */
export interface Character {
  readonly name: string;
  /** The name of the walking sprite. */
  readonly sprite: string;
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
];
