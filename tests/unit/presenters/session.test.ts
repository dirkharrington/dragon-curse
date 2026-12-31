import { describe, expect, it } from 'vitest';

import { Session } from '../../../src/game/presenters/session';
import { makeContent, makeState } from '../../helpers/world';

describe('Session', () => {
  const content = makeContent();

  it('changes the game by the rules and hands on what happened', () => {
    const session = new Session(content, makeState(content));
    const events = session.do({ type: 'move', direction: 'down', encounterRate: 1 });
    expect(events).toMatchObject([{ type: 'moved' }]);
    expect(session.state.position.y).toBe(2);
  });

  it('counts the time played and puts it into a save', () => {
    const session = new Session(content, makeState(content), 60);
    session.pass(700);
    session.pass(700);
    expect(session.seconds).toBe(61);
    expect(session.toSave(5)).toEqual({ state: session.state, seconds: 61, savedAt: 5, awards: [] });
  });
});
