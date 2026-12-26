import { describe, expect, it } from 'vitest';

import { perform } from '../../../src/core/engine';
import { startScript } from '../../../src/core/script/run';
import type { GameState } from '../../../src/core/state/state';
import { isTravelOpen, travelPlaces } from '../../../src/core/world/travel';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();

/** At the shrine in the field, with the list of places open. */
const visit = (changes: Partial<GameState> = {}): GameState =>
  startScript(content, makeState(content, { untilBattle: 4, ...changes }), 'journey').state;
const go = (state: GameState, placeId: string) => perform(content, state, { type: 'travel', placeId });

describe('travelling from shrine to shrine', () => {
  it('is offered by a script, which goes on when nobody leaves', () => {
    const state = makeState(content);
    expect(isTravelOpen(content, state)).toBe(false);
    const { state: open, events } = startScript(content, state, 'journey');
    expect(events.at(-1)).toEqual({ type: 'travelOpened' });
    expect(isTravelOpen(content, open)).toBe(true);
    expect(perform(content, open, { type: 'continue' }).events).toEqual([
      { type: 'said', speaker: null, text: 'You stay.' },
    ]);
  });

  it('knows the places where the party has been', () => {
    const idsWith = (flags: GameState['flags']) => travelPlaces(content, visit({ flags })).map(({ id }) => id);
    expect(idsWith({})).toEqual(['field']);
    expect(idsWith({ found: true })).toEqual(['field', 'shed']);
  });

  it('takes the party there at once, and it wakes up there from then on', () => {
    const { state, events } = go(visit({ flags: { found: true } }), 'shed');
    const to = { mapId: 'shed', x: 1, y: 1, facing: 'up' };
    expect(state).toMatchObject({ position: to, shrine: to, script: null, untilBattle: null });
    expect(events).toEqual([
      { type: 'mapChanged', to },
      { type: 'scriptEnded', scriptId: 'journey' },
    ]);
  });

  it.each<[string, GameState, string]>([
    ['to a place nobody has seen', visit(), 'shed'],
    ['to a place that does not exist', visit(), 'moon'],
    ['to where the party already is', visit(), 'field'],
    ['without a shrine', makeState(content, { flags: { found: true } }), 'shed'],
    ['while people talk', startScript(content, makeState(content, { flags: { found: true } }), 'opening').state, 'shed'],
    ['in the middle of a battle', { ...visit({ flags: { found: true } }), battle: {} as never }, 'shed'],
  ])('is impossible %s', (_what, state, placeId) => {
    expect(go(state, placeId)).toEqual({ state, events: [] });
  });
});
