import { MAX_LEVEL } from '../../src/core/party/hero';
import type { Robot } from './robot';

/** One thing to do on the way through the game. */
export type Stop =
  /** Goes to a person, or to something that can be searched or stepped on. */
  | {
      readonly visit: string;
      /** Which answer to give there, by its number or by what stands on it, if it is not the first. */
      readonly answer?: number | string;
    }
  /** Goes to the nearest shrine, and from there to another one. */
  | { readonly travel: string }
  /** Fights on a map until the hero in front has reached a level. */
  | { readonly train: number; readonly on: string }
  /** Buys something for somebody else, unless there is enough of it in the bag. */
  | { readonly buy: string; readonly enough: number; readonly at: string }
  /** Does something again and again until a flag is set. */
  | { readonly until: string; readonly stops: readonly Stop[] };

/** A way to play the game to the end of what there is. */
export interface Route {
  readonly id: string;
  readonly name: string;
  readonly stops: readonly Stop[];
}

const visit = (...ids: readonly string[]): readonly Stop[] => ids.map((id) => ({ visit: id }));

/**
 * Buys material from a smith and has it worked in. One round is one level for each piece,
 * so whoever has the money stays for a few.
 */
const forgeWith = (smith: string): readonly Stop[] =>
  Array.from({ length: 3 }, () => [{ visit: smith, answer: 1 }, { visit: smith }]).flat();

/** The day after the last fight: a word with the king, a walk home, and back to work. */
export const DAY_AFTER: readonly Stop[] = visit('after-ilse', 'after-hobb', 'after-nettie', 'after-joss', 'after-work');

/**
 * The embers have gone down ahead, and lie in heaps. Three of them in a bowl open a door, and
 * come out again on its other side, or have to stay behind. There is no way with fewer stops.
 */
const THROUGH_THE_FIRST_FORGE: readonly Stop[] = visit(
  ...['coals-first', 'bowl-first', 'bowl-first-far'],
  ...['bowl-west', 'coals-west', 'forge-chest-one', 'bowl-west'],
  ...['bowl-east', 'coals-east', 'forge-chest-two', 'bowl-east'],
  ...['bowl-stair', 'bowl-stair-far', 'bowl-wing', 'bowl-store', 'coals-store', 'forge-chest-three', 'bowl-store'],
  ...['bowl-bench', 'coals-bench', 'bowl-bench', 'bowl-wing'],
  ...['bowl-hall', 'forge-chest-five', 'bowl-swords', 'coals-swords', 'forge-chest-four', 'bowl-swords', 'bowl-hall'],
  ...['bowl-last', 'bowl-last-far', 'great-hearth-0'],
);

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
      // Chapter 2
      ...visit('wood-shrine', 'wood-loop', 'wren', 'sorrel', 'tobin'),
      { visit: 'ebba', answer: 1 },
      ...visit('sorrel', 'thornhollow-shrine'),
      { train: 14, on: 'paths-stones' },
      { visit: 'ebba', answer: 1 },
      ...visit('ebba', 'sorrel', 'tobin', 'oak-shrine', 'lamp-west', 'lamp-east', 'lamp-roots', 'roots-shrine'),
      { train: 16, on: 'oak-roots' },
      { visit: 'ebba', answer: 1 },
      ...visit('ebba', 'sorrel', 'roots-shrine', 'bramble', 'sorrel', 'jory', 'coast-road'),
      // Chapter 3
      ...visit('coast-shrine', 'saltwick-shrine', 'posy', 'osric'),
      { visit: 'thora', answer: 1 },
      ...visit('thora', 'pell', 'tower-door', 'keepers-log-one', 'chain-foot', 'rooms-chest'),
      { train: 20, on: 'lighthouse-stair' },
      { visit: 'thora', answer: 1 },
      ...visit('thora', 'posy', 'lamp-shrine', 'keeper-near-3', 'tarn', 'thora', 'saltwick-shrine'),
      // Chapter 4
      ...visit('dov', 'dunmarrow-gate', 'kester', 'halla', 'tamsin'),
      { visit: 'idris', answer: 1 },
      ...visit('idris', 'odo', 'pit-gate', 'pit-shrine'),
      { train: 24, on: 'mine-one' },
      ...visit('ada', 'mine-shrine', 'mine-scrap', 'miners-anvil', 'timber'),
      { train: 26, on: 'mine-deep' },
      { travel: 'pit-head' },
      ...visit('nima'),
      ...forgeWith('idris'),
      { travel: 'mine-two' },
      ...visit('oske-beam', 'ironmaw', 'lift-up'),
      // On the way back to a bed or a shop it may have brought them home already.
      { until: 'miners-home', stops: visit('coming-home-1') },
      ...visit('sand-gate'),
      // The Sea of Glass
      ...visit('first-sand-34', 'samira', 'qadir', 'oasis-shrine', 'stone-two', 'stone-one', 'stone-three'),
      ...visit('storm-3', 'new-glass-1', 'qasr-shrine', 'qasr-down', 'deep-shrine'),
      { train: 32, on: 'qasr-lower' },
      { travel: 'oasis' },
      ...visit('qadir', 'oasis-shrine'),
      ...forgeWith('idris'),
      { travel: 'qasr-lower' },
      ...visit('sphinx-2', 'noon-anvil-1', 'noon-way-out'),
      { travel: 'saltwick' },
      ...visit('tarn-aboard'),
      // Chapter 5
      ...visit('tarn-aboard', 'frostgate-shrine', 'dagny', 'school-in-1'),
      ...visit('birna'),
      ...forgeWith('gyda'),
      ...visit('hjalmar', 'snowfield-shrine', 'brazier-one', 'brazier-two', 'glacier-down'),
      ...visit('brazier-three', 'glacier-two-shrine'),
      { train: 35, on: 'glacier-two' },
      { travel: 'frostgate' },
      ...visit('birna'),
      ...forgeWith('gyda'),
      { travel: 'glacier-two' },
      ...visit('brazier-four', 'glacier-two-down', 'brazier-five', 'brazier-seven', 'brazier-six', 'glacier-shrine'),
      { train: 37, on: 'glacier-three' },
      { travel: 'frostgate' },
      ...visit('birna'),
      ...forgeWith('gyda'),
      { travel: 'glacier-three' },
      ...visit('isvarra', 'isvarra-after', 'ever-ice', 'ice-way-out'),
      { travel: 'aldercrest' },
      ...visit('queen-after'),
      { travel: 'snowfield' },
      ...visit('pass-1'),
      // Chapter 6
      ...visit('pass-1', 'camp-shrine', 'sigge', 'quill'),
      { visit: 'hadda', answer: 1 },
      ...forgeWith('hadda'),
      ...visit('sluice-one', 'sluice-two', 'gate-moor', 'gate-fern', 'gate-amber'),
      ...visit('sluice-stair', 'relief-0', 'stair-amber', 'stair-salt', 'stair-moor', 'stair-up', 'halls-shrine'),
      { train: 39, on: 'peak-two' },
      ...visit('sluice-halls', 'sluice-school', 'slate-0'),
      { travel: 'last-camp' },
      ...visit('sigge'),
      { visit: 'hadda', answer: 1 },
      ...forgeWith('hadda'),
      { travel: 'peak-two' },
      ...visit('halls-moor', 'halls-fern', 'halls-amber', 'halls-rose', 'halls-up', 'sluice-fire-one', 'fire-shrine'),
      { train: 41, on: 'peak-three' },
      { travel: 'last-camp' },
      ...visit('sigge'),
      { visit: 'hadda', answer: 1 },
      ...forgeWith('hadda'),
      { travel: 'peak-three' },
      ...visit('sluice-fire-two', 'fire-signs-0'),
      ...visit('fire-moor', 'fire-fern', 'fire-amber', 'fire-rose', 'fire-amber', 'fire-salt', 'fire-moor'),
      ...visit('peak-chest-seven', 'last-shrine', 'dragon-near-1'),
      // Chapter 7. The words find their own way to where they are needed.
      ...visit('scree-left', 'moor-shrine', 'moor-chest-one', 'moor-chest-two'),
      ...forgeWith('brannoc-moor'),
      ...visit('perpetua', 'coats-bridge', 'spire-chest-two', 'one-up'),
      ...visit('book-door', 'spire-chest-three', 'spire-chest-four', 'two-up'),
      ...visit('table-shrine', 'hook-lamp', 'spire-chest-five'),
      { travel: 'spire-moor' },
      ...visit('pettibone'),
      ...forgeWith('brannoc-moor'),
      { travel: 'spire-three' },
      { train: 46, on: 'spire-three' },
      ...visit('morrow-near-0', 'spire-chest-six'),
      { travel: 'spire-moor' },
      ...visit('pettibone'),
      ...forgeWith('brannoc-moor'),
      { travel: 'spire-three' },
      ...visit('three-up'),
      ...visit('sign-nothing-0', 'spire-chest-eight', 'spire-chest-nine', 'four-up'),
      ...visit('spire-chest-ten', 'spire-chest-eleven', 'last-spire-shrine'),
      { travel: 'spire-moor' },
      ...visit('pettibone'),
      ...forgeWith('brannoc-moor'),
      { travel: 'spire-five' },
      ...visit('last-door-0', 'summit-0'),
      ...DAY_AFTER,
    ],
  },
  {
    id: 'secrets',
    name: 'Every secret and every chest',
    stops: [
      ...visit('smithy-chest'),
      { visit: 'brannoc', answer: 'I know how to fight' },
      ...visit('brannoc', 'smithy-dummy', 'pip', 'ember-behind-smithy', 'maud', 'well'),
      ...visit('hesper', 'mill-books', 'tilda', 'cellar-chest-coins', 'cellar-chest-lid'),
      ...visit('cellar-wall', 'ember-cold-room', 'joss', 'brannoc'),
      ...visit('barrow-chest-tonic', 'barrow-chest-horseshoe', 'barrow-chest-potion', 'barrow-shrine'),
      { train: 6, on: 'old-barrow' },
      ...visit('brannoc', 'joss', 'barrow-shrine', 'gnawbrand', 'scabbard'),
      ...visit('tilda', 'tilda', 'maud', 'brannoc', 'vale-shrine', 'goose', 'charred-tree', 'dawnbells'),
      ...visit('blue-door', 'barrow-stone-right', 'maud', 'vale-shrine', 'goose', 'ember-goose'),
      ...visit('vale-chest-woods', 'vale-chest-hills'),
      { buy: 'iron-scrap', enough: 2, at: 'scrap-crate' },
      ...visit('royal-anvil', 'nettie', 'hobb', 'scrap-crate', 'orla'),
      { visit: 'orla', answer: 1 },
      ...visit('fenn', 'ottoline', 'jubilee', 'ilse', 'ilse', 'books-cookery'),
      ...visit('crypt-chest-potions', 'crypt-chest-steel', 'lever-crown'),
      { train: 8, on: 'undercroft-upper' },
      ...visit('hobb', 'nettie', 'scrap-crate', 'orla', 'lever-post', 'crypt-shrine'),
      ...visit('crypt-chest-plate', 'crypt-chest-bites', 'crypt-chest-tonic'),
      { train: 10, on: 'undercroft-lower' },
      ...visit('hobb', 'nettie', 'scrap-crate', 'orla', 'crypt-shrine', 'halvard-near', 'orla'),
      ...visit('queen-after', 'corin', 'brannoc', 'tilda', 'far-bank'),
      // Chapter 2
      ...visit('wood-shrine', 'ember-stump', 'wood-loop', 'wren', 'wood-chest-north', 'wood-chest-pond', 'wood-lily'),
      ...visit('home-at-last-16', 'alder-gate', 'midge', 'linnet', 'bram', 'linnet', 'bram', 'ember-well'),
      ...visit('thornhollow-chest', 'tobin'),
      { visit: 'ebba', answer: 2 },
      { visit: 'ebba', answer: 1 },
      ...visit('sorrel', 'sorrel', 'wrong-stones-1', 'stone-mossy', 'lost-heap', 'lost-board', 'lost-chest'),
      ...visit('tobin'),
      { train: 14, on: 'paths-stones' },
      { visit: 'ebba', answer: 1 },
      ...visit('ebba', 'sorrel', 'tobin', 'oak-shrine', 'lamp-west', 'oak-chest-west', 'lamp-east'),
      ...visit('oak-chest-north', 'roots-chest-east', 'roots-chest-south', 'lamp-roots', 'smiths-wall-2'),
      ...visit('oak-wall', 'ember-oak', 'roots-shrine'),
      { train: 16, on: 'oak-roots' },
      { visit: 'ebba', answer: 1 },
      ...visit('ebba', 'sorrel', 'roots-shrine', 'bramble', 'bramble-at-rest-13', 'sorrel', 'bram', 'jory'),
      ...visit('ilse', 'fenn', 'coast-road'),
      // Chapter 3
      ...visit('coast-shrine', 'boots-in-sand', 'ember-pool', 'coast-chest', 'coast-chest-east'),
      ...visit('marga', 'saltwick-shrine', 'tarn', 'nat', 'harbour-book', 'office-chest', 'barnaby', 'inn-slate'),
      ...visit('osric', 'posy'),
      { visit: 'thora', answer: 2 },
      { visit: 'thora', answer: 1 },
      ...visit('thora', 'pell', 'pell-later', 'head-chest', 'keepers-log-one', 'wax-foot'),
      ...visit('chain-foot', 'rose-foot', 'foot-chest', 'ember-stove', 'rooms-chest', 'keepers-log-two'),
      { until: 'candle-store', stops: visit('chain-rooms-south', 'loose-boards') },
      ...visit('candle-chest', 'stair-chest-north', 'keepers-log-three', 'stair-chest-south'),
      { train: 20, on: 'lighthouse-stair' },
      { visit: 'thora', answer: 1 },
      ...visit('thora', 'posy', 'lamp-shrine', 'keeper-near-3', 'great-lamp-2', 'tarn', 'thora'),
      // Over the sea
      ...visit('saltwick-shrine', 'ember-nest', 'carved-oar', 'skerry-chest', 'admiral'),
      ...visit('nats-bottle', 'bell-chest', 'sunken-bell', 'dov', 'barnaby', 'nat', 'posy'),
      { visit: 'thora', answer: 1 },
      ...visit('thora', 'saltwick-shrine'),
      { until: 'beat-tallow', stops: visit('chain-rooms-south', 'tallow-heap-1') },
      // Chapter 4
      ...visit('dunmarrow-gate', 'kester', 'juno', 'jar-bo', 'cart-mab', 'dunmarrow-chest', 'ember-lamp'),
      ...visit('halla', 'tamsin', 'tull'),
      { visit: 'idris', answer: 2 },
      { visit: 'idris', answer: 1 },
      ...visit('idris', 'dog-found', 'juno', 'odo', 'pit-gate', 'pit-shrine'),
      ...visit('mine-chest-first', 'jem', 'mine-chest-stores', 'wim', 'mine-chest-dark'),
      ...visit('ada', 'mine-chest-east', 'mine-chest-west', 'mine-chest-quiet', 'duchess', 'mine-shrine'),
      ...visit('marrick', 'gallery-thirteen', 'ember-kettle'),
      ...visit('bassett', 'mine-scrap', 'miners-anvil', 'deep-chest-west', 'hatty', 'mine-spring', 'timber'),
      ...visit('deep-chest-spring', 'deep-chest-north', 'oske-beam', 'deep-chest-hall', 'mine-shrine'),
      { train: 26, on: 'mine-deep' },
      { travel: 'pit-head' },
      ...visit('tull', 'nima'),
      ...forgeWith('idris'),
      { travel: 'mine-two' },
      ...visit('ironmaw', 'ironmaw-rest-0', 'lift-up'),
      // On the way back to a bed or a shop it may have brought them home already.
      { until: 'miners-home', stops: visit('coming-home-1') },
      ...visit('sand-gate'),
      // The Sea of Glass
      ...visit('first-sand-34', 'stone-one', 'mirage-1', 'tenth-palm', 'nobody', 'ribs-2'),
      ...visit('lulu', 'samira', 'nour', 'qadir', 'oasis-chest', 'oasis-shrine', 'desert-chest-one', 'skull-1'),
      ...visit('stone-two', 'desert-chest-two', 'baraka', 'camel-lost', 'stone-three', 'saw-storm-3'),
      ...visit('nour', 'lulu', 'baraka', 'nour-well', 'good-well-1', 'storm-3'),
      ...visit('new-glass-1', 'glass-chest-one', 'glass-ribs-0', 'glass-chest-two', 'glass-chest-three'),
      ...visit('qasr-shrine', 'wall-name', 'wall-shadow', 'wall-fire', 'wall-wind', 'qasr-chest-one'),
      ...visit('qasr-chest-two', 'qasr-chest-three', 'moon-table', 'recipe-mirage', 'qasr-down'),
      ...visit('wall-promise', 'wall-silence', 'wall-glass', 'wall-hole', 'ember-sundial'),
      ...visit('qasr-chest-four', 'qasr-chest-five', 'qasr-chest-six', 'qasr-chest-seven', 'deep-shrine'),
      { train: 30, on: 'qasr-lower' },
      { travel: 'oasis' },
      ...visit('samira', 'qadir', 'oasis-shrine'),
      ...forgeWith('idris'),
      { travel: 'qasr-lower' },
      ...visit('sphinx-2', 'sphinx-2', 'noon-anvil-1', 'smiths-shelf', 'noon-anvil-1', 'noon-way-out'),
      { travel: 'aldercrest' },
      ...visit('fenn'),
      { travel: 'saltwick' },
      { until: 'saw-north-ice', stops: visit('sound-ice-9') },
      ...visit('tarn-aboard'),
      // Chapter 5
      ...visit('tarn-aboard', 'seal-warm-0', 'frostgate-shrine', 'runa', 'dagny', 'inge', 'ulf', 'torvald'),
      ...visit('hjalmar', 'school-in-1', 'school-cupboard', 'gyda-ice'),
      { visit: 'gyda', answer: 2 },
      ...forgeWith('gyda'),
      { buy: 'bitterroot', enough: 1, at: 'birna' },
      { train: 34, on: 'snowfield' },
      ...visit('hjalmar', 'olaf', 'snow-chest-three', 'snow-chest-two', 'snowman', 'snowfield-shrine'),
      ...visit('snow-chest-one', 'ulf', 'glacier-chest-one', 'brazier-one', 'brazier-two', 'glacier-chest-two'),
      ...visit('glacier-down', 'board-liv', 'brazier-three', 'glacier-two-shrine', 'glacier-chest-three', 'brazier-four'),
      ...visit('echo-one', 'echo-wall', 'recipe-echo', 'echo-chest', 'glacier-chest-four', 'glacier-two-down'),
      ...visit('glacier-chest-five', 'brazier-five', 'brazier-seven', 'brazier-six', 'glacier-chest-six'),
      ...visit('glacier-shrine'),
      { travel: 'frostgate' },
      ...forgeWith('gyda'),
      ...visit('birna'),
      { travel: 'glacier-three' },
      { train: 37, on: 'glacier-three' },
      ...visit('isvarra', 'isvarra-after', 'ever-ice', 'ice-way-out'),
      { travel: 'aldercrest' },
      ...visit('fenn', 'queen-after'),
      { travel: 'frostgate' },
      ...visit('liv'),
      { travel: 'snowfield' },
      ...visit('pass-1'),
      // Chapter 6
      ...visit('pass-1', 'ash-chest-one', 'ash-chest-two', 'hut-hearth-0', 'camp-shrine', 'horse-0', 'sigge'),
      { visit: 'sigge', answer: 1 },
      { visit: 'quill', answer: 1 },
      ...visit('quill', 'ottilie'),
      { visit: 'hadda', answer: 1 },
      { visit: 'hadda', answer: 2 },
      ...forgeWith('hadda'),
      { train: 38, on: 'ash-slopes' },
      ...visit('slopes-chest-one', 'sluice-one', 'slopes-chest-two', 'cinder-rose', 'sluice-two', 'hot-spring-0'),
      ...visit('slopes-chest-three', 'sluice-three', 'green-leaf', 'warm-crack', 'valley-shrine', 'linde', 'ansel'),
      ...visit('sefa'),
      { travel: 'hearthmere' },
      ...visit('maud'),
      { travel: 'last-camp' },
      ...visit('ottilie'),
      ...forgeWith('hadda'),
      { travel: 'warm-valley' },
      ...visit('maud-valley', 'gate-moor', 'gate-fern', 'gate-amber', 'slippers-2a', 'keepers-oven-0', 'sluice-stair'),
      ...visit('relief-0', 'pipe-one', 'peak-chest-two', 'stair-amber', 'stair-salt', 'stair-moor', 'peak-chest-one'),
      ...visit('stair-up', 'halls-shrine', 'pipe-1', 'sluice-halls', 'peak-chest-four', 'sluice-school', 'slate-0'),
      ...visit('peak-chest-three', 'halls-moor', 'halls-fern', 'halls-amber', 'halls-rose', 'halls-up'),
      ...visit('sluice-fire-one', 'peak-chest-five', 'fire-shrine', 'peak-chest-six', 'great-bowl-0', 'sluice-fire-two'),
      ...visit('last-book-0'),
      { travel: 'last-camp' },
      ...visit('sigge'),
      ...forgeWith('hadda'),
      { travel: 'peak-three' },
      { train: 41, on: 'peak-three' },
      ...visit('fire-moor', 'fire-fern', 'fire-amber', 'fire-rose', 'fire-amber', 'fire-salt', 'fire-moor'),
      ...visit('peak-chest-seven', 'last-shrine', 'dragon-near-1', 'shed-scales'),
      // Chapter 7. The words find their own way to where they are needed.
      ...visit('scree-left', 'moor-shrine', 'moor-chest-one', 'moor-chest-two', 'ember-moor', 'pettibone'),
      ...forgeWith('brannoc-moor'),
      { train: 44, on: 'spire-moor' },
      ...visit('perpetua', 'coats-bridge', 'spire-chest-two', 'coats-warm-0', 'spire-chest-one', 'one-up'),
      ...visit('book-door', 'spire-chest-three', 'read-door-far'),
      { visit: 'jar-ajar-0', answer: '"Door"' },
      ...visit('name-list', 'last-page-0', 'spire-chest-four', 'two-up'),
      ...visit('table-shrine', 'hook-lamp', 'waiter', 'spire-chest-five'),
      { travel: 'spire-moor' },
      ...visit('pettibone'),
      ...forgeWith('brannoc-moor'),
      { travel: 'spire-three' },
      { train: 46, on: 'spire-three' },
      ...visit('morrow-near-0', 'spire-chest-six', 'three-up'),
      ...visit('sign-nothing-0'),
      ...visit('small-room', 'spire-chest-seven', 'jar-soup-0', 'spire-chest-eight', 'spire-chest-nine', 'four-up'),
      ...visit('cat-bowl'),
      { visit: 'big-cat-00', answer: '"Cat"' },
      ...visit('spire-chest-ten', 'spire-chest-eleven', 'last-spire-shrine'),
      { travel: 'spire-three' },
      { visit: 'waiter', answer: '"Soup"' },
      { travel: 'spire-moor' },
      ...visit('pettibone'),
      ...forgeWith('brannoc-moor'),
      // The last ember, and where all twenty of them go
      { travel: 'aldercrest' },
      ...visit('petra', 'door-lamp', 'fenn', 'fenn-stairs', 'under-statue'),
      ...THROUGH_THE_FIRST_FORGE,
      { train: 48, on: 'forge-halls' },
      ...visit('una', 'forge-chest-six', 'fenn-forge', 'una', 'una'),
      { travel: 'aldercrest' },
      ...visit('petra'),
      { travel: 'forge-fire' },
      ...visit('una', 'una'),
      { travel: 'spire-five' },
      { train: 48, on: 'spire-three' },
      ...visit('last-door-0', 'summit-0'),
      ...DAY_AFTER,
      // And once more, without saying anything
      { visit: 'summit-0', answer: 'Say nothing' },
      ...DAY_AFTER,
      // Down to the cellar, for what waits there. It is no fight for anybody who is in a hurry.
      { train: MAX_LEVEL, on: 'forge-halls' },
      { travel: 'spire-moor' },
      ...visit('pettibone'),
      ...forgeWith('brannoc-moor'),
      ...visit('coats-moved-0', 'cellar-stairs', 'bird-drawing', 'empty-coat', 'robin-faint'),
      { travel: 'spire-five' },
      ...visit('summit-0'),
      ...DAY_AFTER,
    ],
  },
];

/** Lets a robot follow a route to its end. */
export function follow(robot: Robot, { stops }: { readonly stops: readonly Stop[] }): void {
  for (const stop of stops) {
    if ('visit' in stop) {
      robot.visit(stop.visit, stop.answer);
    } else if ('travel' in stop) {
      robot.travel(stop.travel);
    } else if ('train' in stop) {
      robot.train(stop.train, stop.on);
    } else if ('buy' in stop) {
      robot.buy(stop.buy, stop.enough, stop.at);
    } else {
      while (robot.state.flags[stop.until] !== true) {
        follow(robot, stop);
      }
    }
  }
}
