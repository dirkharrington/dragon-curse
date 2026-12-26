import type { Song } from '../../src/core/music/song';
import { newGame, type GameState } from '../../src/core/state/state';
import type { WorldMap } from '../../src/core/world/map';
import type { GameContent } from '../../src/content/types';
import { parseMap, type Legend } from '../../tools/content/maps';
import { parseScripts } from '../../tools/content/scripts';

const LEGEND: Legend = {
  terrains: { ',': 'grass', '~': 'water' },
  props: { T: 'oak', C: 'counter', F: 'flowers-red' },
};

const SILENCE: Song = { loop: false, seconds: 1, voices: [] };

/** A field with a tree, a counter with someone behind it, and a shed next door. */
export const FIELD = `
id: field
name: Field
music: calm
ground: |2
  ,,,,,,
  ,,,,,,
  ,,,,,,
  ,,,,~~
props: |2
  ......
  .T..C.
  ..F...
  ......
people:
  - { id: smith, sprite: brannoc, at: [4, 0], facing: up, script: talk }
  - { id: child, sprite: pip, at: [0, 1], script: talk, when: '!child-left' }
exits:
  - { at: [0, 3], to: [shed, 1, 1, up] }
spots:
  - { id: stump, at: [3, 2], on: search, script: look }
  - { id: trap, at: [3, 3], on: touch, script: leave }
  - { id: under-tree, at: [1, 1], on: search, script: look, when: child-left }
`;

const SHED = `
id: shed
name: Shed
music: calm
ground: |2
  ,,,
  ,,,
  ,,,
exits:
  - { at: [1, 2], to: [field, 0, 2, up] }
`;

export const SCRIPTS = `
opening:
  - Good morning.
  - Brannoc: "Up, {hero}!"
talk:
  - ask: Well?
    by: Brannoc
    options:
      - { label: Yes, then: [Good.] }
      - { label: No, then: [Bad.] }
look:
  - { give: minor-potion, once: found }
  - It is empty now.
leave:
  - if: '!child-left'
    then:
      - set: child-left
      - sound: door
      - wait: 500
    else:
      - clear: child-left
      - face: [smith, down]
      - warp: [shed, 1, 1, down]
again:
  - if: found
    then: [Found it.]
`;

/** Reads a map with the small set of letters used in the tests. */
export function map(text: string): WorldMap {
  return parseMap('test.yaml', text, LEGEND);
}

/** A small world with one of everything the rules know. */
export function makeContent(changes: Partial<GameContent> = {}): GameContent {
  return {
    start: { mapId: 'field', x: 2, y: 1, facing: 'down' },
    opening: 'opening',
    terrains: {
      grass: { id: 'grass', kind: 'plain', walkable: true },
      water: { id: 'water', kind: 'blob', walkable: false },
    },
    props: {
      oak: { id: 'oak', width: 1, height: 1, solid: ['#'], counter: false, flat: false },
      counter: { id: 'counter', width: 1, height: 1, solid: ['#'], counter: true, flat: false },
      'flowers-red': { id: 'flowers-red', width: 1, height: 1, solid: ['.'], counter: false, flat: true },
    },
    items: {
      'minor-potion': { id: 'minor-potion', name: 'Minor Potion', description: 'Red.', limit: 2 },
    },
    maps: { field: map(FIELD), shed: map(SHED) },
    scripts: parseScripts('test.yaml', SCRIPTS),
    songs: { calm: SILENCE },
    sounds: { door: SILENCE },
    ...changes,
  };
}

/** A fresh game in the small world, with some of it changed. */
export function makeState(content: GameContent, changes: Partial<GameState> = {}): GameState {
  return { ...newGame(content, 1, 'Rowan'), ...changes };
}
