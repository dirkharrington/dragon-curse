import { describe, expect, it } from 'vitest';

import { lookup } from '../../src/core/state/lookup';
import type { GameState } from '../../src/core/state/state';
import type { Position, WorldMap } from '../../src/core/world/map';
import { buildContent } from '../../tools/content/build';
import { explore, type Ground } from '../helpers/explore';
import { makeState } from '../helpers/world';

const content = buildContent();

const WORDS = ['bridge', 'door', 'lamp', 'nothing', 'cat', 'soup'] as const;
type Word = (typeof WORDS)[number];

/** A floor of the Spire, and what somebody can know who walks onto it for the first time. */
interface Floor {
  readonly id: string;
  /** The map from which people come here first. */
  readonly after: string;
  readonly up: string;
  readonly known: readonly Word[];
}
const FLOORS: readonly Floor[] = [
  { id: 'spire-one', after: 'spire-moor', up: 'one-up', known: [] },
  { id: 'spire-two', after: 'spire-one', up: 'two-up', known: ['bridge'] },
  { id: 'spire-three', after: 'spire-two', up: 'three-up', known: ['bridge', 'door'] },
  { id: 'spire-four', after: 'spire-three', up: 'four-up', known: ['bridge', 'door', 'lamp'] },
  { id: 'spire-five', after: 'spire-four', up: 'last-door-0', known: ['bridge', 'door', 'lamp', 'nothing'] },
];

/** Somebody who knows some words, and has some of them in their hand. The others lie about on another floor. */
const visitor = (position: Position, known: readonly Word[], held: readonly Word[]): GameState => ({
  ...makeState(content),
  position,
  bag: Object.fromEntries(held.map((word) => [`word-${word}`, 1])),
  flags: Object.fromEntries(
    [
      // The captain is a matter of swords. Whether the way past him opens is shown by every whole game.
      ...['saw-spire', 'beat-morrow', 'met-morrow', 'saw-long-table', 'saw-last-door'],
      ...known.map((word) => `knows-${word}`),
      ...held.map((word) => `has-${word}`),
    ].map((flag) => [flag, true] as const),
  ),
});

const subsets = <T>(all: readonly T[]): readonly (readonly T[])[] =>
  all.reduce<readonly (readonly T[])[]>((sets, one) => [...sets, ...sets.map((set) => [...set, one])], [[]]);

/** Every way from a map to others: through its doors, and by whatever carries people off. */
const waysFrom = ({ exits, spots, actors }: WorldMap): readonly Position[] => [
  ...exits.map(({ to }) => to),
  ...[...spots, ...actors]
    .flatMap(({ script }) => lookup(content.scripts, script, 'script'))
    .flatMap((line) => (line.op === 'warp' ? [line.to] : [])),
];

/** Whether a map is only a room of a floor. Whoever comes out of it went in there from that floor, words and all. */
const isRoomOf = (floor: string, map: WorldMap): boolean =>
  waysFrom(map).every(({ mapId }) => mapId === floor || mapId === map.id) &&
  !content.travel.some(({ to }) => to.mapId === map.id);

/** Every way onto a floor: up or down the stairs, and by shrine, which is also where somebody wakes up after a defeat. */
const entrancesOf = (floor: string): readonly Position[] =>
  [
    ...Object.values(content.maps).filter((map) => !isRoomOf(floor, map)).flatMap(waysFrom),
    ...content.travel.map(({ to }) => to),
  ]
    .filter(({ mapId }) => mapId === floor)
    .filter(({ x, y }, index, all) => index === all.findIndex((other) => other.x === x && other.y === y));

/** What there is to do with words on a floor. Everything else leaves the ways as they are. */
const deedsOn = (floor: string): readonly string[] => {
  const { actors, spots } = lookup(content.maps, floor, 'map');
  return [...actors, ...spots]
    .filter(({ script }) =>
      lookup(content.scripts, script, 'script').some(
        (line) => (line.op === 'give' || line.op === 'take') && line.itemId.startsWith('word-'),
      ),
    )
    .map(({ id }) => id);
};

/** A floor as a place to be locked in. Whoever can reach the stairs up is out of it. */
const groundOf = ({ id, up }: Floor): Ground => ({
  maps: [id],
  deeds: [...deedsOn(id).filter((deed) => deed !== up), up],
  isThere: (_state, within) => within.includes(up),
});

describe('the words of the Spire', () => {
  it.each(FLOORS)('lock nobody in who comes onto $id for the first time', (floor) => {
    const entrance = waysFrom(lookup(content.maps, floor.after, 'map')).find(({ mapId }) => mapId === floor.id);
    const { all, stuck } = explore(content, groundOf(floor), [visitor(entrance as Position, floor.known, floor.known)]);
    expect(all).toBeGreaterThan(5);
    expect(stuck).toEqual([]);
  });

  it.each(FLOORS)('lock nobody in on $id, wherever they come from and wherever their words are', (floor) => {
    const entrances = entrancesOf(floor.id);
    expect(entrances.length).toBeGreaterThanOrEqual(2);
    const starts = entrances.flatMap((entrance) => subsets(WORDS).map((held) => visitor(entrance, WORDS, held)));
    expect(explore(content, groundOf(floor), starts).stuck).toEqual([]);
  });

  it('would lock somebody in without the drawer', () => {
    const [, floor] = FLOORS as readonly [Floor, Floor];
    const [entrance] = content.scripts['one-up']?.flatMap((line) => (line.op === 'warp' ? [line.to] : [])) ?? [];
    const start = visitor(entrance as Position, WORDS, []);
    expect(explore(content, groundOf(floor), [start]).stuck).toEqual([]);
    expect(explore({ ...content, scripts: { ...content.scripts, 'lost-drawer': [] } }, groundOf(floor), [start]).stuck.length).toBeGreaterThan(0);
  });
});
