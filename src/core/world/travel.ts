import { waitsFor } from '../script/waiting';
import { meets, type Condition } from '../state/conditions';
import type { Outcome } from '../state/events';
import type { Content, GameState } from '../state/state';
import type { Position } from './map';

/** A shrine the party can go to from any other one, once it has been there. */
export interface TravelPlace {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly about: string;
  /** In front of the shrine. There is only one on a map. */
  readonly to: Position;
  /** What the story looks like once the party has been there. */
  readonly when: readonly Condition[];
}

/** Whether a script has led the party to the list of places. */
export function isTravelOpen(content: Content, state: GameState): boolean {
  return waitsFor(content, state, 'travel');
}

/** The places where the party has been, in the order of the story. */
export function travelPlaces({ travel }: Content, { flags }: GameState): readonly TravelPlace[] {
  return travel.filter(({ when }) => meets(flags, when));
}

/** Whether the party is already there. */
export function isHere({ position }: GameState, { to }: TravelPlace): boolean {
  return position.mapId === to.mapId;
}

/** Takes the party to another shrine, where it then wakes up after a defeat. */
export function travel(content: Content, state: GameState, placeId: string): Outcome {
  const place = travelPlaces(content, state).find(({ id }) => id === placeId);
  const { script } = state;
  if (script === null || !isTravelOpen(content, state) || place === undefined || isHere(state, place)) {
    return { state, events: [] };
  }
  const { to } = place;
  return {
    state: { ...state, position: to, shrine: to, untilBattle: null, script: null },
    events: [
      { type: 'mapChanged', to },
      { type: 'scriptEnded', scriptId: script.scriptId },
    ],
  };
}
