import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { MAX_LEVEL, xpForLevel } from '../../src/core/party/hero';
import { readSave } from '../../src/core/save/save';
import type { GameState } from '../../src/core/state/state';
import type { GameContent } from '../../src/content/types';

/** The state in one of the saves that are kept. */
export const kept = (content: GameContent, name: string): GameState => {
  const reading = readSave(content, readFileSync(join(import.meta.dirname, `../saves/${name}.json`), 'utf8'));
  if (!reading.isOk) {
    throw new Error(reading.why);
  }
  return reading.save.state;
};

/** What somebody has seen on the way up. */
const SEEN = ['saw-moor', 'saw-tower', 'saw-spire', 'saw-long-table', 'met-morrow', 'beat-morrow', 'saw-last-door'];
const WORDS = ['bridge', 'door', 'lamp', 'nothing'];

/**
 * Somebody from an old save who has climbed the Spire since then, and is as strong as
 * anybody can be, so that no fight stands in the way of what a test is about.
 */
export function atTheLastDoor(content: GameContent, route: string): GameState {
  const state = kept(content, `chapter-6-${route}`);
  const [last] = content.travel.filter(({ to }) => to.mapId === 'spire-five');
  const { to } = last as NonNullable<typeof last>;
  return {
    ...state,
    chapter: 7,
    party: state.party.map((hero) => ({ ...hero, xp: xpForLevel(MAX_LEVEL) })),
    bag: { ...state.bag, ...Object.fromEntries(WORDS.map((word) => [`word-${word}`, 1])) },
    flags: {
      ...state.flags,
      ...Object.fromEntries([...SEEN, ...WORDS.flatMap((word) => [`knows-${word}`, `has-${word}`])].map((flag) => [flag, true])),
    },
    position: to,
    shrine: to,
  };
}

/** The same with all seven letters, and with the last door open. */
export function withTheName(content: GameContent): GameState {
  const state = atTheLastDoor(content, 'secrets');
  return { ...state, flags: { ...state.flags, 'fragment-spire': true, 'letters-counted': true, 'last-door-open': true } };
}
