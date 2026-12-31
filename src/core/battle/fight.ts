import { lentTraits, NO_TRAITS, traitsOf } from '../forge/tempers';
import { gainItem } from '../items/gain';
import { countOf, takeFromBag, type Potion } from '../items/bag';
import {
  gainXp,
  newHero,
  powerOf,
  rested,
  skillsOf,
  xpForLevel,
  type GearPiece,
  type Hero,
  type Outfit,
  type Power,
} from '../party/hero';
import { Dice } from '../rng/rng';
import { lookup } from '../state/lookup';
import type { GameEvent, Outcome } from '../state/events';
import { leaderOf, MOST_GOLD, type Content, type GameState } from '../state/state';
import { Arena, changePhase, phaseOf, type Fighter } from './arena';
import {
  ALL_WORDS,
  ORDER_WORDS,
  stanceIn,
  wordOf,
  type Battle,
  type BattleResult,
  type Conditions,
  type Deed,
  type Enemy,
  type Foe,
  type Formation,
  type Lesson,
  type LessonRound,
  type OpenRiddle,
  type Order,
  type Riddle,
  type Riddler,
  type Share,
  type Thief,
  type Trial,
  type Who,
  type Words,
} from './battle';
import type { Difficulty } from './difficulty';
import { ATTACK, STATUS_RULES, STATUSES, type Skill, type Target } from './effects';

/** The share of the gold that a defeat costs. */
export const DEFEAT_COST = 0.25;

const ESCAPE = { base: 0.5, perAgility: 0.02, perTry: 0.25, least: 0.25 } as const;

/** The names of the foes, with a letter for each when there are several of a kind. */
export function foeNames(content: Content, foes: readonly string[]): readonly string[] {
  return foes.map((id, index) => {
    const { name } = lookup(content.enemies, id, 'enemy');
    const isAlone = foes.filter((other) => other === id).length === 1;
    const place = foes.slice(0, index).filter((other) => other === id).length;
    return isAlone ? name : `${name} ${String.fromCharCode(65 + place)}`;
  });
}

/** Nobody holds anything back. */
const WHOLE: Share = { health: 1, blows: 1 };

/** An enemy that has not done anything yet. */
const freshFoe = (content: Content, enemyId: string, name: string, share = WHOLE): Foe => {
  const { hp, plates, phases } = lookup(content.enemies, enemyId, 'enemy');
  return {
    enemyId,
    name,
    hp: Math.round(hp * share.health),
    conditions: {},
    prepared: null,
    cover: 0,
    plates: plates?.count ?? 0,
    wear: plates?.blows ?? 0,
    loan: null,
    hasRisen: false,
    heat: 0,
    ...stanceIn(phases, 0),
  };
};

/** The foes of one group, with a letter for each when there are several of a kind. */
const freshFoes = (content: Content, ids: readonly string[], share = WHOLE): readonly Foe[] => {
  const names = foeNames(content, ids);
  return ids.map((id, index) => freshFoe(content, id, names[index] as string, share));
};

/** What can be learned in a battle, if it is a lesson. */
export function lessonFor(
  { enemies }: Pick<Content, 'enemies'>,
  battle: Pick<Battle, 'foes'> | null,
): Lesson | undefined {
  return enemies[battle?.foes[0]?.enemyId ?? '']?.lesson;
}

/** Whoever leads the party, alone and with a bag from somebody else, as a lesson wants it. */
const attend = (content: Content, state: GameState, { level, bag }: Lesson): GameState => {
  const pupil = { ...newHero(content, leaderOf(state).id), xp: xpForLevel(level) };
  return { ...state, party: [rested(content, pupil)], bag };
};

/** Begins a battle. It then waits for orders. */
export function startBattle(content: Content, state: GameState, plan: Formation): Outcome {
  const foes = freshFoes(content, plan.foes, plan.share);
  const lesson = lessonFor(content, { foes });
  const ready =
    lesson !== undefined
      ? attend(content, state, lesson)
      : plan.trial !== undefined
        ? { ...state, party: state.party.map((hero) => rested(content, hero)) }
        : state;
  const formation = lesson === undefined ? plan : { ...plan, rounds: lesson.rounds.length };
  const battle: Battle = {
    formation,
    round: 1,
    wave: 0,
    foes,
    conditions: ready.party.map(() => ({})),
    used: ready.party.map(() => ({ firstBlow: false, rescue: false })),
    escapes: 0,
    riddle: null,
    asked: [],
    words: ALL_WORDS,
    ...(ready === state ? {} : { kept: { party: state.party, bag: state.bag } }),
  };
  const names = foes.map(({ name }) => name);
  return { state: { ...ready, battle }, events: [{ type: 'battleStarted', formation, names }] };
}

const powerOfEnemy = ({ hp, attack, defence, agility, wisdom }: Enemy, { health }: Share): Power => ({
  maxHp: Math.round(hp * health),
  maxMp: 0,
  attack,
  defence,
  agility,
  wisdom,
});

/** What is the same for everybody at the beginning of a round. */
const READY = { isGuarding: false, isInFront: false, isScorched: false, isChilled: false } as const;

/** Nobody in the party does any of this. */
const PLAIN = { rises: 0, hasRisen: false, shares: 0, heats: undefined, heat: 0, force: 1 } as const;

const NOTHING_ON: Outfit = { weapon: null, armour: null, shield: null, charm: null };

/** The gear of a hero as it is in a battle, where somebody may have borrowed a temper of it. */
export function outfitIn(battle: Battle | null, { gear }: Hero, index: number): Outfit {
  return (battle?.foes ?? []).reduce(
    (outfit, { loan }) =>
      loan?.hero === index
        ? { ...outfit, [loan.slot]: { ...(outfit[loan.slot] as GearPiece), temper: null } }
        : outfit,
    gear,
  );
}

const enterFoe = (
  content: Content,
  foe: Foe,
  who: Who,
  leastHp: Fighter['leastHp'] = 0,
  share = WHOLE,
): Fighter => {
  const enemy = lookup(content.enemies, foe.enemyId, 'enemy');
  const { hp, prepared, cover, plates, wear, phase, left, lift, loan, hasRisen, heat } = foe;
  return {
    who,
    power: powerOfEnemy(enemy, share),
    leastHp,
    elements: enemy.elements,
    immune: enemy.immune,
    outfit: NOTHING_ON,
    traits: loan === null ? NO_TRAITS : lentTraits(loan.slot, loan.temper),
    loan,
    hp,
    mp: 0,
    conditions: { ...foe.conditions },
    prepared,
    cover,
    armour: enemy.plates ?? null,
    plates,
    wear,
    hasStruck: false,
    wasSaved: false,
    phases: enemy.phases,
    phase,
    left,
    lift,
    scales: enemy.scales ?? 1,
    regrowth: enemy.regrowth ?? 0,
    rises: enemy.rises?.share ?? 0,
    hasRisen,
    shares: enemy.shares ?? 0,
    heats: enemy.heats,
    heat,
    force: share.blows,
    ...READY,
  };
};

/** Puts everyone in their places, as they were at the end of the last round. */
export function enterArena(
  content: Content,
  state: GameState,
  battle: Battle | null,
  difficulty?: Difficulty,
): Arena {
  const last = battle?.formation.rounds;
  const isScene = last !== undefined;
  // In a lesson the enemy has to be there until the end. A scene ends without anybody falling at all.
  const isFinal = battle?.kept !== undefined && battle.round === last;
  const party = state.party.map((hero, index): Fighter => {
    const outfit = outfitIn(battle, hero, index);
    return {
      who: { side: 'party', index },
      power: powerOf(content, hero),
      leastHp: isScene ? 1 : 0,
      elements: {},
      immune: [],
      outfit,
      traits: traitsOf(content.items, outfit),
      loan: null,
      hp: hero.hp,
      mp: hero.mp,
      conditions: { ...battle?.conditions[index] },
      prepared: null,
      cover: 0,
      armour: null,
      plates: 0,
      wear: 0,
      hasStruck: battle?.used[index]?.firstBlow ?? false,
      wasSaved: battle?.used[index]?.rescue ?? false,
      phases: undefined,
      ...stanceIn(undefined, 0),
      scales: 1,
      regrowth: 0,
      ...PLAIN,
      ...READY,
    };
  });
  const foes = (battle?.foes ?? []).map((foe, index) =>
    enterFoe(content, foe, { side: 'foes', index }, isScene && !isFinal ? 1 : 0, battle?.formation.share),
  );
  return new Arena(new Dice(state.rng), party, foes, content.items, difficulty, state.bag);
}

/** The heroes with the health and magic they left the arena with. */
export function leaveArena(party: readonly Hero[], arena: Arena): readonly Hero[] {
  return party.map((hero, index) => {
    const { hp, mp } = arena.party[index] as Fighter;
    return { ...hero, hp, mp };
  });
}

/** Whether somebody with these conditions loses the next turn. */
export function sleeps(conditions: Conditions): boolean {
  return STATUSES.some((status) => conditions[status] !== undefined && STATUS_RULES[status].skipsTurn);
}

/** What the next round is about, if the battle is a lesson. */
export function dueIn(content: Pick<Content, 'enemies'>, battle: Battle): LessonRound | undefined {
  return lessonFor(content, battle)?.rounds[battle.round - 1];
}

/** Whether a hero may be given an order, apart from surprises during the round. */
export function isPossible(
  content: Content,
  state: GameState,
  battle: Battle,
  heroIndex: number,
  order: Order,
): boolean {
  const hero = state.party[heroIndex];
  // Whoever sleeps does not need a word for it.
  const isAwake = !sleeps(battle.conditions[heroIndex] ?? {});
  const due = dueIn(content, battle)?.due ?? wordOf(order);
  if (hero === undefined || due !== wordOf(order) || (isAwake && battle.words.gone === wordOf(order))) {
    return false;
  }
  const isTarget = (target: Target, index: number): boolean =>
    target === 'one-foe'
      ? battle.foes[index] !== undefined
      : target !== 'one-ally' || state.party[index] !== undefined;
  switch (order.type) {
    case 'guard':
      return true;
    case 'skill': {
      if (order.skillId !== ATTACK && !skillsOf(content, hero).includes(order.skillId)) {
        return false;
      }
      const skill = lookup(content.skills, order.skillId, 'skill');
      return skill.cost <= hero.mp && isTarget(skill.target, order.target);
    }
    case 'item': {
      const item = countOf(state.bag, order.itemId) > 0 ? content.items[order.itemId] : undefined;
      return item?.kind === 'potion' && isTarget(item.target, order.target);
    }
  }
}

/** Plays one round of a battle. */
class Round {
  /** The question that somebody asks after this round. */
  riddle: OpenRiddle | null = null;
  /** The words for orders, as they are after this round. */
  words: Words;
  readonly #arena: Arena;
  /** What the heroes did in this round so far, with the harm that came of it. */
  readonly #done: { readonly of: Who; readonly deed: Deed; readonly harm: number }[] = [];

  constructor(
    private readonly content: Content,
    state: GameState,
    private readonly battle: Battle,
    difficulty: Difficulty | undefined,
  ) {
    this.words = battle.words;
    this.#arena = enterArena(content, state, battle, difficulty);
  }

  /** Lets everyone act in turn. Without orders, only the foes do. */
  play(orders: readonly Order[] | null): Arena {
    const arena = this.#arena;
    const party = orders === null ? [] : arena.living('party');
    const orderOf = ({ who }: Fighter): Order => (orders as readonly Order[])[who.index] as Order;
    // Whoever protects somebody has to be there before the blow is.
    const early = party.filter((hero) => this.#isQuick(orderOf(hero)) && !sleeps(hero.conditions));
    for (const hero of early) {
      this.#carryOut(hero, orderOf(hero));
    }

    const turns = ({ armour, plates }: Fighter): number =>
      armour === null ? 1 : 1 + Math.floor((armour.count - plates) * armour.hastens);
    const foes = arena.living('foes').flatMap((foe) => Array.from({ length: turns(foe) }, () => foe));
    const moved = new Set<Fighter>();
    const queue = [...party.filter((hero) => !early.includes(hero)), ...foes]
      .map((fighter) => ({
        fighter,
        // Whoever copies has to wait until there is something to copy.
        speed: this.#mirrors(fighter)
          ? 0
          : fighter.power.agility * (0.75 + arena.dice.fraction('battle') * 0.5),
      }))
      .sort((a, b) => b.speed - a.speed);

    for (const { fighter } of queue) {
      const isExtra = moved.has(fighter);
      moved.add(fighter);
      if (fighter.hp === 0 || arena.isOver || this.#losesTurn(fighter)) {
        continue;
      }
      if (fighter.who.side === 'foes') {
        this.#moveFoe(fighter, isExtra);
      } else {
        this.#carryOut(fighter, orderOf(fighter));
      }
    }
    this.#help();
    arena.endRound();
    this.#announcePhases();
    this.#takeWords();
    this.#ask();
    return arena;
  }

  #mirrors({ who }: Fighter): boolean {
    return who.side === 'foes' && this.#enemyOf(who).mirrors !== undefined;
  }

  /** Lets whoever helps one of the sides do something, if it is time. */
  #help(): void {
    const { helper } = this.battle.formation;
    const arena = this.#arena;
    if (helper === undefined || arena.isOver || this.battle.round % helper.every !== 0) {
      return;
    }
    const { enemyId, side } = helper;
    // It is out of reach of everybody. Without health, nothing gets back at it either.
    const user = { ...enterFoe(this.content, freshFoe(this.content, enemyId, ''), { side, index: -1 }), hp: 0 };
    const { moves } = lookup(this.content.enemies, enemyId, 'enemy');
    const { skillId } = arena.dice.weighted('battle', moves);
    const skill = lookup(this.content.skills, skillId, 'skill');
    arena.events.push({ type: 'helped', enemyId, side, skillId });
    arena.use(user, skill.effects, this.#aim(user, skill, null));
  }

  /** Lets somebody take a word away, a round after saying so, and gives it back in time. */
  #takeWords(): void {
    const { dice, events, isOver } = this.#arena;
    if (isOver) {
      return;
    }
    const thief = this.#arena
      .living('foes')
      .map(({ who }) => this.#enemyOf(who))
      .find((enemy): enemy is Enemy & { readonly thief: Thief } => enemy.thief !== undefined);
    if (thief === undefined) {
      this.words = ALL_WORDS;
      return;
    }
    const { id: enemyId } = thief;
    const { every, lasts } = thief.thief;
    let { nears, gone, left, last } = this.words;
    if (gone !== null) {
      left -= 1;
      if (left === 0) {
        events.push({ type: 'wordReturned', enemyId, word: gone });
        gone = null;
      }
    } else if (nears !== null) {
      events.push({ type: 'wordTaken', enemyId, word: nears });
      [gone, last, left, nears] = [nears, nears, lasts, null];
    }
    if (gone === null && (this.battle.round + 1) % every === 0) {
      nears = dice.pick(
        'battle',
        ORDER_WORDS.filter((word) => word !== last),
      );
      events.push({ type: 'wordNears', enemyId, word: nears });
    }
    this.words = { nears, gone, left, last };
  }

  /** Lets the first foe who knows riddles ask one before the next round, if it is time. */
  #ask(): void {
    const { round, asked } = this.battle;
    for (const { who } of this.#arena.isOver ? [] : this.#arena.living('foes')) {
      const { id: enemyId, riddles } = this.#enemyOf(who);
      if (riddles !== undefined && (round + 1) % riddles.every === 0) {
        const open = riddles.list.flatMap((_riddle, index) => (asked.includes(index) ? [] : [index]));
        const index = this.#arena.dice.pick('battle', open);
        this.riddle = { foe: who.index, index };
        this.#arena.events.push({ type: 'riddleAsked', who, enemyId, riddle: index });
        return;
      }
    }
  }

  /** Whether an order is carried out before anybody else moves. */
  #isQuick(order: Order): boolean {
    return (
      order.type === 'guard' ||
      (order.type === 'skill' &&
        lookup(this.content.skills, order.skillId, 'skill').effects.some(
          ({ type }) => type === 'standBefore',
        ))
    );
  }

  /** Says which way of fighting comes next, what a helper is about to do, and warns a round before that. */
  #announcePhases(): void {
    const { events } = this.#arena;
    const { formation, round } = this.battle;
    const { helper } = formation;
    if (helper !== undefined && !this.#arena.isOver && (round + 1) % helper.every === 0) {
      events.push({ type: 'helpNears', side: helper.side, says: helper.nears });
    }
    for (const foe of this.#arena.isOver ? [] : this.#arena.living('foes')) {
      const { id: enemyId } = this.#enemyOf(foe.who);
      const { phases } = foe;
      if (phases === undefined) {
        continue;
      }
      const following = { enemyId, phase: (foe.phase + 1) % phases.list.length };
      const isWaiting = phaseOf(foe)?.until !== undefined;
      if (isWaiting && !foe.isScorched) {
        events.push({ type: 'phaseNears', ...following });
        continue;
      }
      foe.left = isWaiting ? 0 : foe.left - 1;
      if (foe.left === 0) {
        const wasHigh = foe.lift > 0;
        changePhase(foe, phases);
        events.push({ type: 'phaseBegan', ...following });
        if (wasHigh && foe.lift === 0) {
          this.#arena.letGo(['carried']);
        }
      }
      if (foe.left === 1 && phaseOf(foe)?.until === undefined) {
        events.push({ type: 'phaseNears', enemyId, phase: (foe.phase + 1) % phases.list.length });
      }
    }
  }

  #losesTurn(fighter: Fighter): boolean {
    for (const status of STATUSES) {
      const left = fighter.conditions[status];
      if (left !== undefined && STATUS_RULES[status].skipsTurn) {
        this.#arena.events.push({ type: 'turnLost', who: fighter.who, status });
        this.#arena.wearOff(fighter, status, left);
        return true;
      }
    }
    return false;
  }

  #isMute({ conditions }: Fighter): boolean {
    return STATUSES.some((status) => conditions[status] !== undefined && STATUS_RULES[status].mutes);
  }

  #carryOut(hero: Fighter, order: Order): void {
    const { events } = this.#arena;
    const { who } = hero;
    const before = events.length;
    if (this.battle.words.gone === wordOf(order)) {
      // Only somebody who has just woken up can get here.
      events.push({ type: 'orderFailed', who, why: 'word' });
      return;
    }
    if (order.type === 'guard') {
      hero.isGuarding = true;
      events.push({ type: 'guarded', who });
      this.#done.push({ of: who, deed: { type: 'guard' }, harm: 0 });
    }
    if (order.type === 'skill') {
      const skill = lookup(this.content.skills, order.skillId, 'skill');
      if (skill.cost > 0 && this.#isMute(hero)) {
        events.push({ type: 'orderFailed', who, why: 'silence' });
        return;
      }
      this.#useSkill(hero, skill, this.#aim(hero, skill, order.target));
      const harm = events
        .slice(before)
        .reduce((sum, event) => (event.type === 'hurt' && event.who.side === 'foes' ? sum + event.amount : sum), 0);
      this.#done.push({ of: who, deed: { type: 'skill', skillId: skill.id }, harm });
    }
    if (order.type === 'item') {
      const item = lookup(this.content.items, order.itemId, 'item');
      const bag = takeFromBag(this.#arena.bag, order.itemId, 1);
      if (bag === null || item.kind !== 'potion') {
        events.push({ type: 'orderFailed', who, why: 'item' });
        return;
      }
      events.push({ type: 'itemUsed', who, itemId: item.id });
      this.#done.push({ of: who, deed: { type: 'item', itemId: item.id }, harm: 0 });
      if (this.#arena.use(hero, item.effects, this.#aim(hero, item, order.target))) {
        this.#arena.bag = bag;
      }
    }
  }

  /** The hero whose deed is worth copying: the last in the row, or whoever did the most harm. */
  #model({ mirrors }: Enemy): { readonly of: Who; readonly deed: Deed } | undefined {
    return [...this.#done].sort(
      (a, b) => (mirrors === 'strongest' ? b.harm - a.harm : 0) || b.of.index - a.of.index,
    )[0];
  }

  #useSkill(user: Fighter, skill: Skill, targets: readonly Fighter[]): void {
    const { events } = this.#arena;
    const { element } = user.traits;
    const isBare = skill.effects.some((effect) => effect.type === 'strike' && effect.element === null);
    events.push({
      type: 'skillUsed',
      who: user.who,
      skillId: skill.id,
      ...(element !== null && isBare ? { blade: element } : {}),
    });
    if (skill.cost > 0 && user.who.side === 'party') {
      user.mp -= skill.cost;
      events.push({ type: 'magicSpent', who: user.who, mp: user.mp });
    }
    this.#arena.use(user, skill.effects, targets);
  }

  /** Does what a hero did, with its own strength and at its own expense. Returns whether it could. */
  #copy(foe: Fighter): boolean {
    const model = this.#model(this.#enemyOf(foe.who));
    if (model === undefined) {
      return false;
    }
    const { deed, of } = model;
    const { skills, items } = this.content;
    const what =
      deed.type === 'skill'
        ? lookup(skills, deed.skillId, 'skill')
        : deed.type === 'item'
          ? (lookup(items, deed.itemId, 'item') as Potion)
          : null;
    if (what !== null && 'cost' in what && what.cost > 0 && this.#isMute(foe)) {
      return false;
    }
    this.#arena.events.push({ type: 'copied', who: foe.who, of, deed });
    if (what !== null) {
      this.#arena.use(foe, what.effects, this.#aim(foe, what, null));
    }
    return true;
  }

  /** An extra turn is a plain one: warnings, and what they warn of, keep to their rounds. */
  #moveFoe(foe: Fighter, isExtra: boolean): void {
    const { dice } = this.#arena;
    const enemy = this.#enemyOf(foe.who);
    const { round } = this.battle;
    const skillNamed = (id: string): Skill => lookup(this.content.skills, id, 'skill');
    const taught = dueIn(this.content, this.battle)?.skillId;
    let skill: Skill;
    if (foe.prepared !== null && !isExtra) {
      skill = skillNamed(foe.prepared);
      foe.prepared = null;
    } else if (taught !== undefined) {
      skill = skillNamed(taught);
    } else {
      const share = foe.hp / foe.power.maxHp;
      const moves = phaseOf(foe)?.moves ?? enemy.moves;
      const open = moves.filter(
        ({ skillId, below }) =>
          share <= (below ?? 1) && !(this.#isMute(foe) && skillNamed(skillId).cost > 0),
      );
      const due = isExtra
        ? undefined
        : open.find(({ every }) => every !== undefined && round % every === 0);
      if (due === undefined && this.#mirrors(foe) && this.#copy(foe)) {
        return;
      }
      const usual = open.filter(({ every }) => every === undefined);
      skill = skillNamed(
        due?.skillId ?? (usual.length === 0 ? ATTACK : dice.weighted('battle', usual).skillId),
      );
    }
    this.#useSkill(foe, skill, this.#aim(foe, skill, null));
  }

  #enemyOf({ index }: Who): Enemy {
    return lookup(this.content.enemies, (this.battle.foes[index] as Foe).enemyId, 'enemy');
  }

  /** Who a skill lands on. Foes, and heroes whose target is gone, find another one. */
  #aim(user: Fighter, { target, effects }: Pick<Skill, 'target' | 'effects'>, chosen: number | null): readonly Fighter[] {
    const arena = this.#arena;
    const allies = user.who.side;
    const foes = allies === 'party' ? 'foes' : 'party';
    switch (target) {
      case 'self':
        return [user];
      case 'all-allies': {
        // A call to get up is for those who have fallen, as long as there are any. What does
        // something else as well is for everybody.
        const isCall = effects.every(({ type }) => type === 'revive');
        const fallen = arena[allies].filter(({ hp }) => hp === 0);
        return isCall && fallen.length > 0
          ? fallen
          : effects.some(({ type }) => type === 'revive')
            ? arena[allies]
            : arena.living(allies);
      }
      case 'all-foes':
        return arena.living(foes);
      case 'one-ally': {
        const weakest = [...arena.living(allies)].sort(
          (a, b) => a.hp / a.power.maxHp - b.hp / b.power.maxHp,
        )[0] as Fighter;
        return [chosen === null ? weakest : (arena[allies][chosen] as Fighter)];
      }
      case 'one-foe': {
        const standing = arena.living(foes);
        // Somebody who stands in front takes what was meant for the others.
        const wanted = standing.find(({ who, isInFront }) => isInFront || who.index === chosen);
        return [
          wanted ??
            (chosen === null ? arena.dice.pick('battle', standing) : (standing[0] as Fighter)),
        ];
      }
    }
  }
}

/** The riddles that will not be asked next time. When all have been, they begin again. */
const askedAfter = (content: Content, { foes, asked }: Battle, { foe, index }: OpenRiddle): readonly number[] => {
  const { riddles } = lookup(content.enemies, (foes[foe] as Foe).enemyId, 'enemy');
  const all = [...asked, index];
  return all.length === riddles?.list.length ? [] : all;
};

/** The state after a round, if the battle goes on. */
const nextRound = (
  content: Content,
  state: GameState,
  battle: Battle,
  arena: Arena,
  { riddle, words }: Round,
  escapes: number,
): GameState => ({
  ...state,
  rng: arena.dice.state,
  bag: arena.bag,
  party: leaveArena(state.party, arena),
  battle: {
    ...battle,
    round: battle.round + 1,
    escapes,
    conditions: arena.party.map(({ conditions }) => conditions),
    used: arena.party.map(({ hasStruck, wasSaved }) => ({ firstBlow: hasStruck, rescue: wasSaved })),
    foes: battle.foes.map((foe, index) => {
      const { hp, conditions, prepared, cover, plates, wear, phase, left, lift, loan, hasRisen, heat } =
        arena.foes[index] as Fighter;
      return { ...foe, hp, conditions, prepared, cover, plates, wear, phase, left, lift, loan, hasRisen, heat };
    }),
    riddle,
    words,
    asked: riddle === null ? battle.asked : askedAfter(content, battle, riddle),
  },
});

const ended = (result: BattleResult): GameEvent => ({ type: 'battleEnded', result });

const win = (content: Content, outcome: GameState, { formation, kept }: Battle): Outcome => {
  const { foes, more = [], share = WHOLE } = formation;
  const state = { ...outcome, ...kept };
  const enemies = [foes, ...more].flat().map((enemyId) => lookup(content.enemies, enemyId, 'enemy'));
  // Less of them is less to learn from.
  const xp = Math.round(enemies.reduce((sum, enemy) => sum + enemy.xp, 0) * share.health);
  const gold = enemies.reduce((sum, enemy) => sum + enemy.gold, 0);
  const events: GameEvent[] = [{ type: 'battleWon', xp, gold }];

  const party = state.party.map((hero, index) => {
    // Whoever has fallen gets up again, just about.
    const grown = gainXp(content, { ...hero, hp: Math.max(1, hero.hp) }, xp);
    for (const gain of grown.gains) {
      events.push({ type: 'levelGained', index, gain });
    }
    return grown.hero;
  });

  const dice = new Dice(state.rng);
  let after: GameState = {
    ...state,
    party,
    gold: Math.min(MOST_GOLD, state.gold + gold),
    beaten: enemies.reduce(
      (counts, { id }) => ({ ...counts, [id]: (counts[id] ?? 0) + 1 }),
      state.beaten,
    ),
    battle: null,
  };
  for (const { drop } of enemies) {
    if (drop !== null && dice.chance('loot', drop.chance)) {
      const gained = gainItem(content, after, drop.itemId, 1);
      after = gained ?? after;
      events.push(
        gained === null
          ? { type: 'bagFull', itemId: drop.itemId }
          : { type: 'itemGained', itemId: drop.itemId, count: 1 },
      );
    }
  }
  return { state: { ...after, rng: dice.state }, events: [...events, ended('won')] };
};

const lose = (content: Content, state: GameState): Outcome => {
  const lost = Math.floor(state.gold * DEFEAT_COST);
  const events: GameEvent[] = [
    { type: 'battleLost', gold: lost },
    ended('lost'),
    { type: 'mapChanged', to: state.shrine },
  ];
  if (state.script !== null) {
    events.push({ type: 'scriptEnded', scriptId: state.script.scriptId });
  }
  return {
    state: {
      ...state,
      party: state.party.map((hero) => rested(content, hero)),
      gold: state.gold - lost,
      position: state.shrine,
      battle: null,
      script: null,
    },
    events,
  };
};

/** The end of a scene, or of a lesson, after which everything is as it was before. */
const dismiss = (state: GameState, { kept }: Battle): GameState => ({ ...state, ...kept, battle: null });

/** The end of a fight that costs nothing, for somebody who did not win it. The script goes another way. */
const giveUp = (state: GameState, battle: Battle, { otherwise }: Trial): GameState => ({
  ...dismiss(state, battle),
  // The script goes on with the line after the one where it is.
  script: state.script && { ...state.script, line: otherwise - 1 },
});

/** Lets the next foes in, if there are any. */
const nextWave = (content: Content, state: GameState, battle: Battle): Outcome | null => {
  const { more = [], share } = battle.formation;
  const ids = more[battle.wave];
  if (ids === undefined || state.battle === null) {
    return null;
  }
  const foes = freshFoes(content, ids, share);
  const wave = battle.wave + 1;
  const fresh = { foes, wave, round: 1, riddle: null, asked: [], words: ALL_WORDS };
  return {
    state: { ...state, battle: { ...state.battle, ...fresh } },
    events: [{ type: 'foesCame', foes: ids, names: foes.map(({ name }) => name) }],
  };
};

const playRound = (
  content: Content,
  state: GameState,
  battle: Battle,
  orders: readonly Order[] | null,
  difficulty: Difficulty | undefined,
): Outcome => {
  const round = new Round(content, state, battle, difficulty);
  const arena = round.play(orders);
  const after = nextRound(
    content,
    state,
    battle,
    arena,
    round,
    battle.escapes + (orders === null ? 1 : 0),
  );
  if (battle.round === battle.formation.rounds) {
    return { state: dismiss(after, battle), events: [...arena.events, ended('scene')] };
  }
  if (!arena.isOver) {
    return { state: after, events: arena.events };
  }
  const { trial } = battle.formation;
  // Never both at once: as soon as one side has nobody left, nothing else happens in a round.
  const isWon = arena.living('foes').length === 0;
  const end = isWon
    ? (nextWave(content, after, battle) ?? win(content, after, battle))
    : trial === undefined
      ? lose(content, after)
      : {
          state: giveUp(after, battle, trial),
          events: [{ type: 'battleLost', gold: 0, isTrial: true } as const, ended('lost')],
        };
  return { state: end.state, events: [...arena.events, ...end.events] };
};

/**
 * Plays a round with one order for each hero. Orders for heroes who have fallen
 * are ignored. If any other order is impossible, nothing happens at all.
 */
export function fight(
  content: Content,
  state: GameState,
  orders: readonly Order[],
  difficulty?: Difficulty,
): Outcome {
  const { battle, party } = state;
  const isAllowed =
    battle !== null &&
    battle.riddle === null &&
    orders.length === party.length &&
    party.every(
      ({ hp }, index) =>
        hp === 0 || isPossible(content, state, battle, index, orders[index] as Order),
    );
  return isAllowed ? playRound(content, state, battle, orders, difficulty) : { state, events: [] };
}

/** Answers the riddle that somebody asked. Ignores answers that do not exist. */
export function answer(content: Content, state: GameState, option: number): Outcome {
  const { battle } = state;
  const riddle = battle?.riddle ?? null;
  if (battle === null || riddle === null) {
    return { state, events: [] };
  }
  const enemy = lookup(content.enemies, (battle.foes[riddle.foe] as Foe).enemyId, 'enemy');
  const riddles = enemy.riddles as Riddler;
  const { answers, right } = riddles.list[riddle.index] as Riddle;
  if (answers[option] === undefined) {
    return { state, events: [] };
  }
  const isRight = option === right;
  const { gives } = isRight ? riddles.right : riddles.wrong;
  const who: Who = { side: 'foes', index: riddle.foe };
  const given = Object.fromEntries(gives.map((status) => [status, STATUS_RULES[status].rounds[1]]));
  return {
    state: {
      ...state,
      battle: {
        ...battle,
        riddle: null,
        foes: battle.foes.map((foe, index) =>
          index === riddle.foe ? { ...foe, conditions: { ...foe.conditions, ...given } } : foe,
        ),
      },
    },
    events: [
      { type: 'riddleAnswered', who, enemyId: enemy.id, isRight },
      ...gives.map((status): GameEvent => ({ type: 'afflicted', who, status })),
    ],
  };
}

/** Tries to run away. If that fails, the foes get a round to themselves. */
export function flee(content: Content, state: GameState, difficulty?: Difficulty): Outcome {
  const { battle } = state;
  if (battle !== null && dueIn(content, battle)?.due === 'flee') {
    return { state: dismiss(state, battle), events: [ended('fled')] };
  }
  if (battle?.formation.trial !== undefined && battle.riddle === null) {
    return { state: giveUp(state, battle, battle.formation.trial), events: [ended('fled')] };
  }
  if (battle?.formation.canFlee !== true || battle.riddle !== null || battle.kept !== undefined) {
    return { state, events: [] };
  }
  const arena = enterArena(content, state, battle);
  const speed = (side: Who['side']): number => {
    const living = arena.living(side);
    return living.reduce((sum, { power }) => sum + power.agility, 0) / living.length;
  };
  const chance = Math.max(
    ESCAPE.least,
    ESCAPE.base +
      (speed('party') - speed('foes')) * ESCAPE.perAgility +
      battle.escapes * ESCAPE.perTry,
  );
  const didEscape = arena.dice.chance('battle', chance);
  const rolled = { ...state, rng: arena.dice.state };
  if (didEscape) {
    // Whoever has fallen is carried along.
    const party = state.party.map((hero) => ({ ...hero, hp: Math.max(1, hero.hp) }));
    return { state: { ...rolled, party, battle: null }, events: [ended('fled')] };
  }
  const round = playRound(content, rolled, battle, null, difficulty);
  return { state: round.state, events: [{ type: 'fleeFailed' }, ...round.events] };
}
