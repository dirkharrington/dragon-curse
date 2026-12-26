import type { Fighter } from '../battle/arena';
import type { Effect, Skill, Target } from '../battle/effects';
import { enterArena, leaveArena } from '../battle/fight';
import { GEAR_SLOTS, gearOf, powerOf, skillsOf, type GearSlot, type Hero } from '../party/hero';
import { lookup } from '../state/lookup';
import type { Outcome } from '../state/events';
import { isFree, type Content, type GameState } from '../state/state';
import { takeFromBag, type Gear } from './bag';

/** What makes sense outside a battle, where nobody is poisoned or asleep. */
const PEACEFUL: ReadonlySet<Effect['type']> = new Set(['heal', 'restore', 'revive', 'repel']);

/** Whether a skill or an item can do something in a battle, or outside one. */
export function worksIn(
  { effects, target }: { readonly effects: readonly Effect[]; readonly target: Target },
  place: 'battle' | 'field',
): boolean {
  return place === 'battle'
    ? effects.some(({ type }) => type !== 'repel')
    : target !== 'one-foe' && target !== 'all-foes' && effects.some(({ type }) => PEACEFUL.has(type));
}

const nothing = (state: GameState): Outcome => ({ state, events: [] });

/** Lets something work on the party outside a battle, or returns null if it did nothing. */
const applyInPeace = (
  content: Content,
  state: GameState,
  user: number,
  { target, effects }: Pick<Skill, 'target' | 'effects'>,
  chosen: number,
): Outcome | null => {
  const arena = enterArena(content, state, null);
  const targets = target === 'all-allies' ? arena.party : [arena.party[chosen] as Fighter];
  const quiet = effects.reduce(
    (most, effect) => (effect.type === 'repel' ? Math.max(most, effect.steps) : most),
    state.repellent,
  );
  const didHeal = arena.use(arena.party[user] as Fighter, effects, targets);
  if (!didHeal && quiet === state.repellent) {
    return null;
  }
  return {
    state: { ...state, party: leaveArena(state.party, arena), repellent: quiet },
    events: arena.events.filter(({ type }) => type !== 'unaffected'),
  };
};

/** Uses an item outside a battle. One that would do nothing is never used up. */
export function useItem(content: Content, state: GameState, itemId: string, target: number): Outcome {
  const bag = takeFromBag(state.bag, itemId, 1);
  const item = content.items[itemId];
  if (!isFree(state) || bag === null || item?.kind !== 'potion' || state.party[target] === undefined) {
    return nothing(state);
  }
  const outcome = applyInPeace(content, state, target, item, target);
  return outcome === null
    ? { state, events: [{ type: 'hadNoEffect' }] }
    : { state: { ...outcome.state, bag }, events: outcome.events };
}

/** Uses a skill outside a battle. One that would do nothing costs nothing. */
export function useSkill(
  content: Content,
  state: GameState,
  user: number,
  skillId: string,
  target: number,
): Outcome {
  const hero = state.party[user];
  if (
    !isFree(state) ||
    hero === undefined ||
    hero.hp === 0 ||
    state.party[target] === undefined ||
    !skillsOf(content, hero).includes(skillId)
  ) {
    return nothing(state);
  }
  const skill = lookup(content.skills, skillId, 'skill');
  if (skill.cost > hero.mp || !worksIn(skill, 'field')) {
    return nothing(state);
  }
  const outcome = applyInPeace(content, state, user, skill, skill.target === 'self' ? user : target);
  if (outcome === null) {
    return { state, events: [{ type: 'hadNoEffect' }] };
  }
  const party = outcome.state.party.map((one, index) =>
    index === user ? { ...one, mp: one.mp - skill.cost } : one,
  );
  return { state: { ...outcome.state, party }, events: outcome.events };
}

/** Whether a hero can use a piece of gear. */
export function canWear({ id }: Hero, { wearers }: Gear): boolean {
  return wearers === null || wearers.includes(id);
}

/**
 * Puts on a piece from the armoury and puts the old one back. Null takes the old
 * one off without a new one.
 */
export function equip(
  content: Content,
  state: GameState,
  heroIndex: number,
  slot: GearSlot,
  piece: number | null,
): Outcome {
  const hero = state.party[heroIndex];
  const chosen = piece === null ? null : state.armoury[piece];
  if (!isFree(state) || hero === undefined || chosen === undefined || !GEAR_SLOTS.includes(slot)) {
    return nothing(state);
  }
  if (chosen !== null) {
    const gear = gearOf(content.items, chosen);
    if (gear.slot !== slot || !canWear(hero, gear)) {
      return nothing(state);
    }
  }
  const old = hero.gear[slot];
  if (old === chosen) {
    return nothing(state);
  }
  const dressed = { ...hero, gear: { ...hero.gear, [slot]: chosen } };
  const { maxHp, maxMp } = powerOf(content, dressed);
  const capped = { ...dressed, hp: Math.min(hero.hp, maxHp), mp: Math.min(hero.mp, maxMp) };
  return {
    state: {
      ...state,
      party: state.party.map((one, index) => (index === heroIndex ? capped : one)),
      armoury: [
        ...state.armoury.filter((_one, index) => index !== piece),
        ...(old === null ? [] : [old]),
      ],
    },
    events: [{ type: 'equipped', index: heroIndex, slot, itemId: chosen?.itemId ?? null }],
  };
}
