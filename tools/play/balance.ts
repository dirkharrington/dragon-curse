import { startBattle } from '../../src/core/battle/fight';
import type { Formation } from '../../src/core/battle/battle';
import { perform } from '../../src/core/engine';
import type { Element } from '../../src/core/battle/effects';
import type { Bag } from '../../src/core/items/bag';
import { GEAR_SLOTS, newHero, newPiece, powerOf, rested, xpForLevel, type GearSlot, type Outfit } from '../../src/core/party/hero';
import type { Outcome } from '../../src/core/state/events';
import { createRng } from '../../src/core/rng/rng';
import { lookup } from '../../src/core/state/lookup';
import { newGame, type Content, type GameState } from '../../src/core/state/state';
import { ordersFor } from './tactics';

/** What somebody wears. Empty places stay empty. */
export type Wardrobe = Readonly<Partial<Record<GearSlot, string>>>;

/** Who fights, and how well prepared. */
export interface Trial {
  readonly level: number;
  /** The heroes in their order, with what each of them wears. */
  readonly party: Readonly<Record<string, Wardrobe>>;
  /** How often every piece was improved at a forge. */
  readonly forged?: number;
  readonly bag: Bag;
  /** Something the heroes do not use, to see how much depends on it. */
  readonly avoid?: Element;
  /** Whether they fight on as if nothing about their enemy ever changed. */
  readonly isHeedless?: boolean;
}

/** How a number of fights went. */
export interface Outlook {
  /** The share that was won, from 0 to 1. */
  readonly won: number;
  /** The share of all health that was lost in the fights that were won. */
  readonly hurt: number;
  /** How many rounds a fight took on average. */
  readonly rounds: number;
}

/** Fights that go on for longer than this are going nowhere. */
const MOST_ROUNDS = 200;

const partyFor = (content: Content, { level, party, bag, forged = 0 }: Trial): GameState => ({
  ...newGame(content, 0),
  bag,
  party: Object.entries(party).map(([id, wardrobe]) => {
    const pieces = GEAR_SLOTS.map((slot) => {
      const itemId = wardrobe[slot];
      return [slot, itemId === undefined ? null : { ...newPiece(itemId), level: forged }];
    });
    const gear = Object.fromEntries(pieces) as Outfit;
    return rested(content, { ...newHero(content, id), xp: xpForLevel(level), gear });
  }),
});

/** What is left of everyone's health after a victory, before new levels add to it. */
const healthAfter = ({ state, events }: Outcome): number => {
  const left = state.party.reduce((sum, { hp }) => sum + hp, 0);
  return events.reduce(
    (sum, event) => (event.type === 'levelGained' ? sum - event.gain.stats.hp : sum),
    left,
  );
};

/** The same world, but no hero has ever learned what one of the elements can do. */
const without = (content: Content, avoided: Element): Content => ({
  ...content,
  heroes: Object.fromEntries(
    Object.entries(content.heroes).map(([id, plan]) => [
      id,
      {
        ...plan,
        skills: plan.skills.filter(({ skillId }) =>
          lookup(content.skills, skillId, 'skill').effects.every(
            (effect) => !('element' in effect) || effect.element !== avoided,
          ),
        ),
      },
    ]),
  ),
});

/** The world as it looks to somebody who does not notice that an enemy fights in several ways. */
const heedless = (content: Content): Content => ({
  ...content,
  enemies: Object.fromEntries(
    Object.entries(content.enemies).map(([id, { phases, ...enemy }]) => [
      id,
      { ...enemy, moves: [...enemy.moves, ...(phases?.list ?? []).flatMap(({ moves }) => moves)] },
    ]),
  ),
});

/** Fights the same battle many times over. The same number of fights always goes the same way. */
export function outlook(world: Content, trial: Trial, formation: Formation, fights: number): Outlook {
  const content = trial.avoid === undefined ? world : without(world, trial.avoid);
  const seen = trial.isHeedless === true ? heedless(content) : content;
  const ready = partyFor(content, trial);
  const most = ready.party.reduce((sum, hero) => sum + powerOf(content, hero).maxHp, 0);
  let [won, hurt, rounds] = [0, 0, 0];
  for (let seed = 1; seed <= fights; seed += 1) {
    let { state } = startBattle(content, { ...ready, rng: createRng(seed) }, formation);
    while (state.battle !== null) {
      if (state.battle.round > MOST_ROUNDS) {
        throw new Error(`Nobody wins against ${formation.foes.join(', ')}`);
      }
      rounds += 1;
      const orders = ordersFor(seen, state);
      const next = perform(content, state, { type: 'fight', orders });
      if (next.events.some(({ type }) => type === 'battleWon')) {
        won += 1;
        hurt += 1 - healthAfter(next) / most;
      }
      state = next.state;
    }
  }
  return { won: won / fights, hurt: won === 0 ? 0 : hurt / won, rounds: rounds / fights };
}
