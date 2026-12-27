import { describe, expect, it } from 'vitest';

import { beginGame, perform } from '../../../src/core/engine';
import type { GameState } from '../../../src/core/state/state';
import type { Direction } from '../../../src/core/world/direction';
import { currentMap, musicOf, visibleActors } from '../../../src/core/world/explore';
import { terrainAt } from '../../../src/core/world/map';
import { makeContent, makeState, map } from '../../helpers/world';

const content = makeContent();

const standing = (x: number, y: number, facing: Direction, flags = {}): GameState =>
  makeState(content, { position: { mapId: 'field', x, y, facing }, flags });

const walk = (state: GameState, direction: Direction) =>
  perform(content, state, { type: 'move', direction });

describe('beginGame', () => {
  it('starts at the start with the opening scene', () => {
    const { state, events } = beginGame(content, 3);
    expect(state.position).toEqual(content.start);
    expect(events[0]).toEqual({ type: 'scriptStarted', scriptId: 'opening' });
    expect(state.script).toEqual({ scriptId: 'opening', line: 0 });
  });
});

describe('the music of a map', () => {
  it('follows the story, and the last song that fits counts', () => {
    const shed = {
      ...currentMap(content, standing(0, 0, 'down')),
      later: [
        { music: 'fire', when: [{ flag: 'burning', isSet: true }] },
        { music: 'grief', when: [{ flag: 'burned', isSet: true }] },
      ],
    };
    expect(musicOf(shed, {})).toBe('calm');
    expect(musicOf(shed, { burning: true })).toBe('fire');
    expect(musicOf(shed, { burning: true, burned: true })).toBe('grief');
  });
});

describe('walking', () => {
  it('takes a step', () => {
    const { state, events } = walk(standing(2, 1, 'up'), 'down');
    expect(state.position).toEqual({ mapId: 'field', x: 2, y: 2, facing: 'down' });
    expect(state.steps).toBe(1);
    expect(events).toEqual([
      { type: 'moved', from: { x: 2, y: 1 }, to: { x: 2, y: 2 }, direction: 'down' },
    ]);
  });

  it.each([
    ['the edge of the map', 2, 0, 'up'],
    ['a tree', 2, 1, 'left'],
    ['water', 3, 3, 'right'],
    ['a person', 3, 0, 'right'],
  ] as const)('only turns in front of %s', (_what, x, y, direction) => {
    const { state, events } = walk(standing(x, y, 'down'), direction);
    expect(state.position).toEqual({ mapId: 'field', x, y, facing: direction });
    expect(state.steps).toBe(0);
    expect(events).toEqual([{ type: 'blocked', direction }]);
  });

  it('sails where a ship can, and nowhere else', () => {
    const sea = map(`
id: sea
name: Sea
music: calm
travel: ship
ground: |2
  ~~~,
  ~~~~
props: |2
  .T..
  ....
exits:
  - { at: [3, 1], to: [field, 2, 1, up] }
`);
    const world = makeContent({ maps: { ...content.maps, sea } });
    const sail = (x: number, y: number, direction: Direction) =>
      perform(world, makeState(world, { position: { mapId: 'sea', x, y, facing: 'up' } }), {
        type: 'move',
        direction,
      });
    expect(sail(0, 0, 'down').state.position).toMatchObject({ x: 0, y: 1 });
    // Neither onto the land nor through a rock.
    expect(sail(2, 0, 'right').events).toEqual([{ type: 'blocked', direction: 'right' }]);
    expect(sail(0, 0, 'right').events).toEqual([{ type: 'blocked', direction: 'right' }]);
    // A pier is a way out like any other.
    expect(sail(2, 1, 'right').state.position).toEqual({ mapId: 'field', x: 2, y: 1, facing: 'up' });
  });

  it('walks where a person has left', () => {
    expect(walk(standing(0, 0, 'down'), 'down').events[0]?.type).toBe('blocked');
    expect(walk(standing(0, 0, 'down', { 'child-left': true }), 'down').events[0]?.type).toBe('moved');
  });

  it('goes through doors', () => {
    const { state, events } = walk(standing(0, 2, 'down'), 'down');
    expect(state.position).toEqual({ mapId: 'shed', x: 1, y: 1, facing: 'up' });
    expect(currentMap(content, state).id).toBe('shed');
    expect(events.map(({ type }) => type)).toEqual(['moved', 'mapChanged']);
  });

  it('sets off what is on the ground', () => {
    const { state, events } = walk(standing(2, 3, 'down'), 'right');
    expect(state.flags).toEqual({ 'child-left': true });
    expect(events.map(({ type }) => type).slice(0, 2)).toEqual(['moved', 'scriptStarted']);
  });

  it('stands still while someone speaks', () => {
    const { state } = beginGame(content, 3);
    expect(walk(state, 'up')).toEqual({ state, events: [] });
    expect(perform(content, state, { type: 'interact' })).toEqual({ state, events: [] });
    expect(perform(content, state, { type: 'continue' }).events[0]?.type).toBe('said');
  });
});

describe('using things', () => {
  const use = (state: GameState) => perform(content, state, { type: 'interact' });

  it('talks to the person in front, who turns around', () => {
    expect(use(standing(3, 0, 'right')).events.slice(0, 2)).toEqual([
      { type: 'actorTurned', actorId: 'smith', direction: 'left' },
      { type: 'scriptStarted', scriptId: 'talk' },
    ]);
  });

  it('talks across a counter, but not across anything else', () => {
    expect(use(standing(4, 2, 'up')).events[0]).toMatchObject({ actorId: 'smith' });
    expect(use(standing(2, 1, 'left')).events).toEqual([]);
  });

  it('searches the square in front, and then the one underfoot', () => {
    expect(use(standing(2, 2, 'right')).events[0]).toEqual({ type: 'scriptStarted', scriptId: 'look' });
    expect(use(standing(3, 2, 'up')).events[0]).toEqual({ type: 'scriptStarted', scriptId: 'look' });
  });

  it('finds things only when they are there', () => {
    expect(use(standing(1, 0, 'down')).events).toEqual([]);
    expect(use(standing(1, 0, 'down', { 'child-left': true })).events).not.toEqual([]);
  });

  it('finds nothing beyond the edge', () => {
    expect(use(standing(2, 0, 'up')).events).toEqual([]);
  });
});

describe('maps', () => {
  it('hides people who are gone', () => {
    const map = currentMap(content, makeState(content));
    expect(visibleActors(map, {}).map(({ id }) => id)).toEqual(['smith', 'child']);
    expect(visibleActors(map, { 'child-left': true }).map(({ id }) => id)).toEqual(['smith']);
  });

  it('has no terrain outside', () => {
    const map = currentMap(content, makeState(content));
    expect(terrainAt(map, { x: 4, y: 3 })).toBe('water');
    expect(terrainAt(map, { x: -1, y: 0 })).toBeNull();
    expect(terrainAt(map, { x: 0, y: 4 })).toBeNull();
    expect(terrainAt({ ...map, terrain: [] }, { x: 0, y: 0 })).toBeNull();
  });
});

describe('ice', () => {
  // Snow on the left and in one corner: a tree in the third row, a door in the fourth, a crack in the last.
  const pond = map(`
id: pond
name: Pond
music: calm
zones: { grass: wilds }
ground: |2
  ,-----,
  ,------
  ,------
  ,------
  ,------
props: |2
  .......
  .......
  ....T..
  .......
  .......
people:
  - { id: child, sprite: pip, at: [5, 4], script: talk, when: '!child-left' }
exits:
  - { at: [3, 3], to: [field, 2, 1, up] }
spots:
  - { id: crack, at: [2, 4], on: touch, script: look, when: '!found' }
`);
  const world = makeContent({ maps: { ...content.maps, pond } });
  const slide = (x: number, y: number, direction: Direction, flags = {}) => {
    const position = { mapId: 'pond', x, y, facing: 'down' } as const;
    const { state, events } = perform(world, makeState(world, { position, flags }), { type: 'move', direction });
    const { mapId, x: endX, y: endY, facing } = state.position;
    return { state, at: [mapId, endX, endY, facing], types: events.map(({ type }) => type) };
  };

  it('ends where there is something else underfoot', () => {
    const { state, at, types } = slide(0, 0, 'right');
    expect(at).toEqual(['pond', 6, 0, 'right']);
    expect(types).toEqual(Array.from({ length: 6 }, () => 'moved'));
    expect(state.steps).toBe(6);
  });

  it('ends in front of whatever is in the way, without a bump', () => {
    expect(slide(0, 2, 'right')).toMatchObject({ at: ['pond', 3, 2, 'right'], types: ['moved', 'moved', 'moved'] });
    expect(slide(0, 1, 'right').at).toEqual(['pond', 6, 1, 'right']);
    // Whoever cannot even set out only turns.
    expect(slide(3, 2, 'right')).toMatchObject({ at: ['pond', 3, 2, 'right'], types: ['blocked'] });
  });

  it('begins anew from where somebody has stopped', () => {
    expect(slide(3, 2, 'up').at).toEqual(['pond', 3, 0, 'up']);
  });

  it('leads through doors and into whatever waits on the way', () => {
    expect(slide(0, 3, 'right')).toMatchObject({
      at: ['field', 2, 1, 'up'],
      types: ['moved', 'moved', 'moved', 'mapChanged'],
    });
    const { state, at, types } = slide(0, 4, 'right');
    expect(at).toEqual(['pond', 2, 4, 'right']);
    expect(types.slice(0, 3)).toEqual(['moved', 'moved', 'scriptStarted']);
    expect(state.script?.scriptId).toBe('look');
    // Once it is over, there is only the child in the way.
    expect(slide(0, 4, 'right', { found: true }).at).toEqual(['pond', 4, 4, 'right']);
    expect(slide(0, 4, 'right', { found: true, 'child-left': true }).at).toEqual(['pond', 6, 4, 'right']);
  });

  it('is empty, but the snow behind it is not', () => {
    const { events } = perform(
      world,
      makeState(world, { position: { mapId: 'pond', x: 5, y: 0, facing: 'down' }, untilBattle: 1 }),
      { type: 'move', direction: 'right' },
    );
    expect(events.map(({ type }) => type)).toEqual(['moved', 'battleStarted']);
  });
});
