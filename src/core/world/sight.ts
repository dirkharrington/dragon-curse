import { lookup } from '../state/lookup';
import type { GameEvent, Outcome } from '../state/events';
import type { Content } from '../state/state';
import type { Point } from './direction';
import type { WorldMap } from './map';

/**
 * What the party has seen of every place it has been to, by the ID of the map. It is a
 * text such as `5x4:_`: the size of the map, and then six blocks in every letter.
 */
export type Seen = Readonly<Record<string, string>>;

/** How many squares fit on the screen at once. */
export const SIGHT = { width: 24, height: 13.5 } as const;

/** Squares are kept in blocks of so many by so many, or saves would become twice as long. */
export const BLOCK = 2;

/** How many blocks go into one letter. */
const BITS = 6;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** The first and the last of some squares in a row. */
type Range = readonly [first: number, last: number];

const blocksAcross = ({ width }: WorldMap): number => Math.ceil(width / BLOCK);
const lettersFor = (map: WorldMap): number =>
  Math.ceil((blocksAcross(map) * Math.ceil(map.height / BLOCK)) / BITS);
const sizeOf = ({ width, height }: WorldMap): string => `${width}x${height}:`;

/** The squares that are on the screen as a whole. The camera never looks past the edge of a map. */
const onScreen = (at: number, size: number, room: number): Range => {
  if (size <= room) {
    return [0, size - 1];
  }
  const start = Math.max(0, Math.min(size - room, at + 1 / 2 - room / 2));
  return [Math.ceil(start), Math.floor(start + room) - 1];
};

/** The blocks of which every square lies in the range, or is not on the map. */
const wholeBlocks = ([first, last]: Range, size: number): Range => [
  Math.ceil(first / BLOCK),
  last === size - 1 ? Math.floor(last / BLOCK) : Math.floor((last + 1) / BLOCK) - 1,
];

/** Adds what somebody sees of a map from a square. It is the very same text if they have seen it all before. */
export function lookAround(map: WorldMap, sight: string | undefined, at: Point): string {
  const start = sizeOf(map);
  const known = (sight ?? unseen(map)).slice(start.length);
  const across = blocksAcross(map);
  const [left, right] = wholeBlocks(onScreen(at.x, map.width, SIGHT.width), map.width);
  const [top, bottom] = wholeBlocks(onScreen(at.y, map.height, SIGHT.height), map.height);
  const blocks = new Map<number, number>();
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const block = y * across + x;
      const place = Math.floor(block / BITS);
      blocks.set(place, (blocks.get(place) ?? 0) | (1 << (block % BITS)));
    }
  }
  const letters = Array.from(known);
  for (const [place, bits] of blocks) {
    letters[place] = LETTERS.charAt(LETTERS.indexOf(letters[place] as string) | bits);
  }
  const next = letters.join('');
  return sight !== undefined && next === known ? sight : start + next;
}

/** What somebody knows of a map who has only heard of it. */
export function unseen(map: WorldMap): string {
  return sizeOf(map) + LETTERS.charAt(0).repeat(lettersFor(map));
}

/** Whether nothing of a map has been seen so far. */
export function isUnseen(map: WorldMap, sight: string): boolean {
  return sight === unseen(map);
}

/** Whether a square of a map has been seen. */
export function isSeen(map: WorldMap, sight: string | undefined, { x, y }: Point): boolean {
  if (sight === undefined) {
    return false;
  }
  const block = Math.floor(y / BLOCK) * blocksAcross(map) + Math.floor(x / BLOCK);
  const letter = sight.charAt(sizeOf(map).length + Math.floor(block / BITS));
  return ((LETTERS.indexOf(letter) >> (block % BITS)) & 1) === 1;
}

/** Whether a text says what was seen of this map, and not of one that had another size. */
export function fitsSight(map: WorldMap, sight: unknown): sight is string {
  const start = sizeOf(map);
  return (
    typeof sight === 'string' &&
    sight.startsWith(start) &&
    sight.length === start.length + lettersFor(map) &&
    /^[\w-]+$/.test(sight.slice(start.length))
  );
}

/** Adds what somebody sees from a square to all that has been seen. */
export function withSight(content: Content, seen: Seen, mapId: string, at: Point): Seen {
  const before = seen[mapId];
  const after = lookAround(lookup(content.maps, mapId, 'map'), before, at);
  return after === before ? seen : { ...seen, [mapId]: after };
}

/** Adds everything that came into sight on the way, wherever that led. */
export function withSights(content: Content, from: string, { state, events }: Outcome): Outcome {
  let mapId = from;
  const seen = events.reduce((all: Seen, event: GameEvent) => {
    if (event.type === 'moved') {
      return withSight(content, all, mapId, event.to);
    }
    if (event.type === 'mapChanged') {
      ({ mapId } = event.to);
      return withSight(content, all, mapId, event.to);
    }
    return all;
  }, state.seen);
  return seen === state.seen ? { state, events } : { state: { ...state, seen }, events };
}
