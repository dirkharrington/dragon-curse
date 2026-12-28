import { describe, expect, it } from 'vitest';

import { meets } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import type { GameState } from '../../src/core/state/state';
import { buildContent } from '../../tools/content/build';
import { nearestErrand } from '../../tools/play/way';
import { explore, type Ground } from '../helpers/explore';
import { makeState } from '../helpers/world';

const content = buildContent();
const EMBER = 'hurrying-ember';
const MAPS = ['forge-stair', 'forge-halls', 'forge-fire'];

const spots = MAPS.flatMap((id) => lookup(content.maps, id, 'map').spots);

/** Everything in the First Forge that has to do with the embers which went down ahead. */
const deeds = spots
  .filter(({ script }) =>
    lookup(content.scripts, script, 'script').some(
      (line) => (line.op === 'give' || line.op === 'take') && line.itemId === EMBER,
    ),
  )
  .map(({ id }) => id);

const forge: Ground = { maps: MAPS, deeds, isThere: ({ flags }) => flags['forge-lit'] === true };

/** Somebody who has just come down under the statue. */
const visitor: GameState = {
  ...makeState(content),
  position: { mapId: 'forge-stair', x: 14, y: 34, facing: 'down' },
  flags: Object.fromEntries(['saw-forge-stair', 'saw-forge-halls', 'found-first-forge'].map((flag) => [flag, true] as const)),
};

describe('the doors of the First Forge', () => {
  it('lock nobody in, whichever embers they put where, and in which order', () => {
    const { all, stuck } = explore(content, forge, [visitor]);
    expect(all).toBeGreaterThan(100);
    expect(stuck).toEqual([]);
  });

  it('would lock somebody in if a bowl kept its embers', () => {
    const { 'bowl-wing': bowl = [] } = content.scripts;
    const stubborn = bowl.map((line) => (line.op === 'give' ? { op: 'say', speaker: null, text: 'No.' } as const : line));
    const { stuck } = explore({ ...content, scripts: { ...content.scripts, 'bowl-wing': stubborn } }, forge, [visitor]);
    expect(stuck.length).toBeGreaterThan(0);
  });

  it('are all open once the fire is burning, and nothing is out of reach behind them', () => {
    const lit: GameState = { ...visitor, flags: { ...visitor.flags, 'forge-lit': true } };
    const doors = spots.filter(({ script }) => script === 'iron-door').map(({ id }) => id);
    expect(doors.length).toBeGreaterThan(8);
    const wanted = spots.filter(({ when }) => meets(lit.flags, when)).map(({ id }) => id);
    expect(wanted.filter((id) => doors.includes(id))).toEqual([]);
    expect(wanted.filter((id) => nearestErrand(content, lit, [id]) === null)).toEqual([]);
  });
});
