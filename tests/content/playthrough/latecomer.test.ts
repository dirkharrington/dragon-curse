import { describe, expect, it } from 'vitest';

import { progressOf, provenBy } from '../../../src/core/awards/awards';
import { MAX_LEVEL, xpForLevel } from '../../../src/core/party/hero';
import type { GameState } from '../../../src/core/state/state';
import { travelPlaces } from '../../../src/core/world/travel';
import { buildContent } from '../../../tools/content/build';
import { Robot } from '../../../tools/play/robot';
import { DAY_AFTER, follow, ROUTES, type Stop } from '../../../tools/play/routes';
import { nearestErrand } from '../../../tools/play/way';
import { kept } from '../../helpers/spire';

const content = buildContent();

const visit = (...ids: readonly string[]): readonly Stop[] => ids.map((id) => ({ visit: id }));

/** Every single thing on the way of somebody who leaves nothing out. */
const errands = (stops: readonly Stop[]): readonly Extract<Stop, { visit: string }>[] =>
  stops.flatMap((stop) => ('visit' in stop ? [stop] : 'until' in stop ? errands(stop.stops) : []));

const everything = errands(ROUTES.find(({ id }) => id === 'secrets')?.stops ?? []);
const between = (first: string, last: string): readonly Stop[] => {
  const ids = everything.map((stop) => stop.visit);
  return everything.slice(ids.indexOf(first), ids.indexOf(last) + 1);
};

/** What can only be done in a certain order, or from a certain side. */
const LAST: readonly Stop[] = [
  { travel: 'saltwick' },
  { until: 'candle-store', stops: visit('chain-rooms-south', 'loose-boards') },
  { travel: 'mine-two' },
  ...visit('ironmaw-rest-0', 'mine-spring'),
  { travel: 'mine-two' },
  ...visit('duchess', 'tull'),
  { travel: 'frostgate' },
  { buy: 'bitterroot', enough: 1, at: 'birna' },
  ...visit('ulf'),
  // The sleeper who made one listen there has gone home, but the ice has not.
  { travel: 'glacier-two' },
  ...visit('echo-wall', 'echo-wall', 'recipe-echo'),
  { travel: 'qasr-upper' },
  ...visit('moon-table', 'recipe-mirage'),
  { travel: 'qasr-lower' },
  ...visit('ember-sundial'),
  { travel: 'spire-moor' },
  ...visit('ember-moor', 'coats-warm-0', 'one-up', 'read-door-far'),
  { visit: 'jar-ajar-0', answer: '"Door"' },
  ...visit('name-list', 'last-page-0'),
  { travel: 'spire-three' },
  ...visit('three-up', 'small-room', 'jar-soup-0', 'cat-bowl'),
  { visit: 'big-cat-00', answer: '"Cat"' },
  { visit: 'waiter', answer: '"Soup"' },
  { travel: 'aldercrest' },
  ...visit('petra', 'door-lamp', 'fenn', 'fenn-stairs', 'under-statue'),
  ...between('coals-first', 'great-hearth-0'),
  ...visit('una', 'forge-chest-six', 'fenn-forge', 'una', 'una'),
  { travel: 'aldercrest' },
  ...visit('petra'),
  { travel: 'forge-fire' },
  ...visit('una', 'una'),
  { travel: 'spire-five' },
  ...visit('summit-0'),
  ...DAY_AFTER,
  { travel: 'spire-moor' },
  ...visit('coats-moved-0', 'cellar-stairs', 'bird-drawing', 'empty-coat', 'robin-faint'),
];

/** Those that only take time and money, however late somebody begins. */
const ANY_TIME = ['finished-all', 'tempered'];
/** They have a test of their own: "the second edition". */
const IN_THE_BOOK = ['plates', 'cover-to-cover'];

describe('somebody who has seen the end and nothing else', () => {
  it('can still find, do and win everything', { timeout: 600_000 }, () => {
    const before = kept(content, 'version-1-5-story');
    expect(provenBy(content, before, content.awards).map(({ id }) => id)).not.toContain('secrets-10');
    // As strong as anybody can be, so that no fight stands in the way.
    const party = before.party.map((hero) => ({ ...hero, xp: xpForLevel(MAX_LEVEL) }));
    const robot = new Robot(content, { ...before, party });

    const isNear = (id: string, state: GameState = robot.state): boolean => nearestErrand(content, state, [id]) !== null;
    for (const errand of everything) {
      if (!isNear(errand.visit)) {
        const shrine = travelPlaces(content, robot.state).find(({ to }) =>
          isNear(errand.visit, { ...robot.state, position: to }),
        );
        if (shrine === undefined) {
          continue;
        }
        robot.travel(shrine.id);
      }
      follow(robot, { stops: [errand] });
    }
    follow(robot, { stops: LAST });

    const { state } = robot;
    expect(content.secrets.filter(({ found }) => state.flags[found] !== true).map(({ id }) => id)).toEqual([]);
    const left = content.awards.filter(({ proof }) => {
      const { have, want } = progressOf(content, state, proof);
      return proof.type !== 'feat' && have < want;
    });
    expect(left.map(({ id }) => id).filter((id) => ![...ANY_TIME, ...IN_THE_BOOK].includes(id))).toEqual([]);
  });
});
