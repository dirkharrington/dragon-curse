import { SHORT_FIGHT } from '../../src/core/awards/feats';
import { startBattle } from '../../src/core/battle/fight';
import type { Formation } from '../../src/core/battle/battle';
import { perform } from '../../src/core/engine';
import type { Difficulty } from '../../src/core/battle/difficulty';
import type { Effect, Element } from '../../src/core/battle/effects';
import type { Bag } from '../../src/core/items/bag';
import { GEAR_SLOTS, newHero, newPiece, powerOf, rested, xpForLevel, type GearSlot, type Outfit } from '../../src/core/party/hero';
import type { Outcome } from '../../src/core/state/events';
import { createRng } from '../../src/core/rng/rng';
import { lookup } from '../../src/core/state/lookup';
import { newGame, type Content, type GameState } from '../../src/core/state/state';
import { replyTo } from './tactics';

/** A kind of blow or help that heroes may have to do without. */
export type Avoided = Element | 'breaking' | 'thawing' | 'piercing';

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
  readonly avoid?: Avoided;
  /** Whether they fight on as if nothing about their enemy ever changed. */
  readonly isHeedless?: boolean;
  /** Whether they answer riddles without knowing anything. */
  readonly isGuessing?: boolean;
  /** Whether nobody comes to help them. */
  readonly isAlone?: boolean;
  /** How hard the enemies hit, if that is not as hard as ever. */
  readonly difficulty?: Difficulty;
}

/** How a number of fights went. */
export interface Outlook {
  /** The share that was won, from 0 to 1. */
  readonly won: number;
  /** The share of all health that was lost in the fights that were won. */
  readonly hurt: number;
  /** How many rounds a fight took on average. */
  readonly rounds: number;
  /** The share that was won in so few rounds that there is an award for it. */
  readonly short: number;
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

/** Whether a part of a skill uses an element, or breaks what somebody hides behind. */
const isPartOf = (effect: Effect, avoided: Avoided): boolean =>
  avoided === 'breaking'
    ? 'breaks' in effect
    : 'element' in effect && effect.element === avoided;

/** The same thing to use, but it does nothing against frost. */
const withoutWarmth = <T extends { readonly effects: readonly Effect[] }>(thing: T): T => ({
  ...thing,
  effects: thing.effects.map((effect) =>
    effect.type === 'cure'
      ? { ...effect, statuses: effect.statuses.filter((status) => status !== 'frozen') }
      : effect,
  ),
});

/** Every entry of a table with something changed. */
const mapped = <T>(table: Readonly<Record<string, T>>, change: (entry: T) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(table).map(([id, entry]) => [id, change(entry)]));

/** The same world, but nobody has something that ends frost, or a blade that cuts through scales. */
const withoutHelp = (content: Content, avoided: 'thawing' | 'piercing'): Content =>
  avoided === 'thawing'
    ? {
        ...content,
        skills: mapped(content.skills, withoutWarmth),
        items: mapped(content.items, (item) => (item.kind === 'potion' ? withoutWarmth(item) : item)),
      }
    : {
        ...content,
        items: mapped(content.items, (item) => {
          if (item.kind !== 'gear') {
            return item;
          }
          const { pierces: _pierces, ...blunt } = item;
          return blunt;
        }),
      };

/** The same world, but no hero has ever learned one kind of blow. */
const withoutBlows = (content: Content, avoided: Avoided): Content => ({
  ...content,
  heroes: mapped(content.heroes, (plan) => ({
    ...plan,
    skills: plan.skills.filter(
      ({ skillId }) =>
        !lookup(content.skills, skillId, 'skill').effects.some((effect) => isPartOf(effect, avoided)),
    ),
  })),
});

const without = (content: Content, avoided: Avoided): Content =>
  avoided === 'thawing' || avoided === 'piercing'
    ? withoutHelp(content, avoided)
    : withoutBlows(content, avoided);

/** The world as it looks to somebody who does not notice that an enemy fights in several ways, or copies. */
const heedless = (content: Content): Content => ({
  ...content,
  enemies: mapped(content.enemies, ({ phases, mirrors: _mirrors, ...enemy }) => ({
    ...enemy,
    moves: [...enemy.moves, ...(phases?.list ?? []).flatMap(({ moves }) => moves)],
  })),
});

/** Fights the same battle many times over. The same number of fights always goes the same way. */
export function outlook(world: Content, trial: Trial, { helper, ...foes }: Formation, fights: number): Outlook {
  const formation = helper === undefined || trial.isAlone === true ? foes : { ...foes, helper };
  const content = trial.avoid === undefined ? world : without(world, trial.avoid);
  const seen = trial.isHeedless === true ? heedless(content) : content;
  const ready = partyFor(content, trial);
  const most = ready.party.reduce((sum, hero) => sum + powerOf(content, hero).maxHp, 0);
  let [won, hurt, rounds, short] = [0, 0, 0, 0];
  for (let seed = 1; seed <= fights; seed += 1) {
    let { state } = startBattle(content, { ...ready, rng: createRng(seed) }, formation);
    const before = rounds;
    while (state.battle !== null) {
      if (state.battle.round > MOST_ROUNDS) {
        throw new Error(`Nobody wins against ${formation.foes.join(', ')}`);
      }
      rounds += state.battle.riddle === null ? 1 : 0;
      const next = perform(content, state, replyTo(seen, state, trial.isGuessing, trial.difficulty));
      if (next.events.some(({ type }) => type === 'battleWon')) {
        won += 1;
        short += rounds - before <= SHORT_FIGHT ? 1 : 0;
        hurt += 1 - healthAfter(next) / most;
      }
      state = next.state;
    }
  }
  return { won: won / fights, hurt: won === 0 ? 0 : hurt / won, rounds: rounds / fights, short: short / fights };
}
