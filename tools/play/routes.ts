import type { Robot } from './robot';

/** One thing to do on the way through the game. */
export type Stop =
  /** Goes to a person, or to something that can be searched or stepped on. */
  | {
      readonly visit: string;
      /** Which answer to give there, if it is not the first. */
      readonly answer?: number;
    }
  /** Fights on a map until the hero in front has reached a level. */
  | { readonly train: number; readonly on: string };

/** A way to play the game to the end of what there is. */
export interface Route {
  readonly id: string;
  readonly name: string;
  readonly stops: readonly Stop[];
}

const visit = (...ids: readonly string[]): readonly Stop[] => ids.map((id) => ({ visit: id }));

/** Every way through the game that has to work. */
export const ROUTES: readonly Route[] = [
  {
    id: 'story',
    name: 'The story and nothing else',
    stops: [
      ...visit('brannoc', 'brannoc', 'tilda'),
      { train: 3, on: 'mill-cellar' },
      ...visit('brannoc', 'joss', 'barrow-shrine'),
      { train: 5, on: 'old-barrow' },
      ...visit('brannoc', 'joss', 'barrow-shrine'),
      { train: 6, on: 'old-barrow' },
      ...visit('brannoc', 'joss', 'barrow-shrine', 'gnawbrand', 'scabbard', 'brannoc'),
      ...visit('vale-shrine', 'nettie', 'hobb', 'scrap-crate', 'orla', 'jubilee', 'ilse'),
      { train: 9, on: 'undercroft-upper' },
      ...visit('hobb', 'nettie', 'scrap-crate', 'orla', 'lever-post', 'crypt-shrine'),
      { train: 10, on: 'undercroft-lower' },
      ...visit('hobb', 'nettie', 'scrap-crate', 'orla', 'crypt-shrine', 'halvard-near'),
      ...visit('orla', 'queen-after', 'far-bank'),
    ],
  },
  {
    id: 'secrets',
    name: 'Every secret and every chest',
    stops: [
      ...visit('smithy-chest', 'brannoc', 'brannoc', 'pip', 'ember-behind-smithy', 'maud', 'well'),
      ...visit('hesper', 'mill-books', 'tilda', 'cellar-chest-coins', 'cellar-chest-lid'),
      ...visit('cellar-wall', 'ember-cold-room', 'joss', 'brannoc'),
      ...visit('barrow-chest-tonic', 'barrow-chest-horseshoe', 'barrow-chest-potion', 'barrow-shrine'),
      { train: 6, on: 'old-barrow' },
      ...visit('brannoc', 'joss', 'barrow-shrine', 'gnawbrand', 'scabbard'),
      ...visit('tilda', 'tilda', 'maud', 'brannoc', 'vale-shrine', 'goose', 'charred-tree', 'dawnbells'),
      ...visit('blue-door', 'barrow-stone-right', 'maud', 'vale-shrine', 'goose', 'ember-goose'),
      ...visit('vale-chest-woods', 'vale-chest-hills', 'nettie', 'hobb', 'scrap-crate', 'royal-anvil'),
      ...visit('scrap-crate', 'orla'),
      { visit: 'orla', answer: 1 },
      ...visit('fenn', 'ottoline', 'jubilee', 'ilse', 'ilse', 'books-cookery'),
      ...visit('crypt-chest-potions', 'crypt-chest-steel', 'lever-crown'),
      { train: 8, on: 'undercroft-upper' },
      ...visit('hobb', 'nettie', 'scrap-crate', 'orla', 'lever-post', 'crypt-shrine'),
      ...visit('crypt-chest-plate', 'crypt-chest-bites', 'crypt-chest-tonic'),
      { train: 10, on: 'undercroft-lower' },
      ...visit('hobb', 'nettie', 'scrap-crate', 'orla', 'crypt-shrine', 'halvard-near', 'orla'),
      ...visit('queen-after', 'corin', 'brannoc', 'tilda', 'far-bank'),
    ],
  },
];

/** Lets a robot follow a route to its end. */
export function follow(robot: Robot, { stops }: Route): void {
  for (const stop of stops) {
    if ('visit' in stop) {
      robot.visit(stop.visit, stop.answer);
    } else {
      robot.train(stop.train, stop.on);
    }
  }
}
