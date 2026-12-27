import type { LevelGain } from '../party/hero';
import type { Element, Status } from './effects';

/** What a fighter suffers from, with the rounds that are left. */
export type Conditions = Readonly<Partial<Record<Status, number>>>;

/** One fighter: a place in the party or among the foes. */
export interface Who {
  readonly side: 'party' | 'foes';
  readonly index: number;
}

/** Elements that do half as much as usual, or half as much again. */
export type Resistance = Readonly<Partial<Record<Element, 0.5 | 1.5>>>;

/** Something an enemy may do in its turn. */
export interface Move {
  readonly skillId: string;
  /** How likely it is compared with the others. */
  readonly weight: number;
  /** If set, it always happens in every round that this number divides. */
  readonly every?: number;
  /** If set, it only happens while no more than this share of health is left. */
  readonly below?: number;
}

/** A way of fighting that lasts for some rounds, until the next one begins. */
export interface Phase {
  /** What is seen behind the fighters meanwhile. */
  readonly background: string;
  readonly moves: readonly Move[];
  /** The share of a blow with a weapon that gets through. */
  readonly steel: number;
  /** The share of a spell that gets through. */
  readonly magic: number;
  /**
   * If set, the enemy is in the air meanwhile. Only arrows, lightning and spells get there, and so
   * many of them bring it down before its time.
   */
  readonly high?: number;
  /** What is said a round before it begins. */
  readonly nears: string;
  /** What is said when it begins. */
  readonly begins: string;
}

/** Ways of fighting that take turns, each for so many rounds. Their moves replace the others. */
export interface Phases {
  readonly rounds: number;
  readonly list: readonly Phase[];
}

/** Armour that comes off piece by piece. */
export interface Plates {
  readonly count: number;
  /** How many blows each of them takes. */
  readonly blows: number;
  /** The share of all harm that every plate keeps out while it is there. */
  readonly blocks: number;
  /** How many more turns in a round come with every plate that is gone. */
  readonly hastens: number;
}

/** A question in the middle of a battle. */
export interface Riddle {
  readonly question: string;
  readonly answers: readonly string[];
  /** The place of the right answer, from 0. */
  readonly right: number;
}

/** What comes of an answer: what is said, and what the asker has from it. */
export interface Verdict {
  readonly says: string;
  readonly gives: readonly Status[];
}

/** An enemy that asks before every round that a number divides. */
export interface Riddler {
  readonly every: number;
  readonly list: readonly Riddle[];
  readonly right: Verdict;
  readonly wrong: Verdict;
}

/** One kind of enemy. */
export interface Enemy {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly hp: number;
  readonly attack: number;
  readonly defence: number;
  readonly agility: number;
  readonly wisdom: number;
  /** How much of each element gets through, if it is not the usual amount. */
  readonly elements: Resistance;
  readonly immune: readonly Status[];
  readonly xp: number;
  readonly gold: number;
  readonly drop: { readonly itemId: string; readonly chance: number } | null;
  readonly moves: readonly Move[];
  readonly phases?: Phases;
  /** The share of all health that grows back every round, unless fire has touched it. */
  readonly regrowth?: number;
  readonly plates?: Plates;
  /** The share of all harm that its scales let through until a blade has opened them. */
  readonly scales?: number;
  readonly riddles?: Riddler;
  /** What is told of somebody who gives in where others fall. */
  readonly yields?: string;
  readonly isBoss: boolean;
  /** Whether the journal has a line for it. */
  readonly isListed: boolean;
}

/** How somebody fights at the moment, if there are several ways. */
export interface Stance {
  /** Which of the ways it is, or -1 if there is only one. */
  readonly phase: number;
  /** How many rounds it still lasts. */
  readonly left: number;
  /** How many more blows bring them down from the air, or 0 on the ground. */
  readonly lift: number;
}

/** How an enemy stands when one of its ways of fighting begins. */
export function stanceIn(phases: Phases | undefined, phase: number): Stance {
  return phases === undefined
    ? { phase: -1, left: 0, lift: 0 }
    : { phase, left: phases.rounds, lift: phases.list[phase]?.high ?? 0 };
}

/** Everything an enemy may ever do. */
export function movesOf({ moves, phases }: Enemy): readonly Move[] {
  return [...moves, ...(phases?.list ?? []).flatMap((phase) => phase.moves)];
}

/** Who fights, and where. */
export interface Formation {
  readonly foes: readonly string[];
  readonly background: string;
  readonly canFlee: boolean;
  /** A scene of the story ends after so many rounds, and nobody can fall before that. */
  readonly rounds?: number;
}

/** An area with random battles. */
export interface Zone {
  readonly id: string;
  /** The fewest and the most steps from one battle to the next. */
  readonly steps: readonly [min: number, max: number];
  readonly background: string;
  readonly groups: readonly { readonly foes: readonly string[]; readonly weight: number }[];
}

/** An enemy in a battle. */
export interface Foe extends Stance {
  readonly enemyId: string;
  /** The name with a letter when there are several of a kind. */
  readonly name: string;
  readonly hp: number;
  readonly conditions: Conditions;
  /** The skill it has prepared, if it gave a warning. */
  readonly prepared: string | null;
  /** How many more blows its shield can take, or 0 without one. */
  readonly cover: number;
  /** How many plates of its armour are left. */
  readonly plates: number;
  /** How many more blows the next of them can take. */
  readonly wear: number;
}

/** What marked gear does once in every battle, and has done already. */
export interface Used {
  readonly firstBlow: boolean;
  readonly rescue: boolean;
}

/** A question that waits for an answer. */
export interface OpenRiddle {
  /** The foe who asked. */
  readonly foe: number;
  /** Which of its riddles it is. */
  readonly index: number;
}

/** A battle between two rounds, waiting for orders. */
export interface Battle {
  readonly formation: Formation;
  /** The round that comes next, from 1. */
  readonly round: number;
  readonly foes: readonly Foe[];
  /** What each hero suffers from, in the order of the party. */
  readonly conditions: readonly Conditions[];
  /** What the gear of each hero has done, in the order of the party. */
  readonly used: readonly Used[];
  readonly escapes: number;
  /** While somebody waits for an answer, nobody takes orders. */
  readonly riddle: OpenRiddle | null;
  /** The riddles that were asked since the last time all of them had been. */
  readonly asked: readonly number[];
}

/** What a hero is told to do in a round. */
export type Order =
  | { readonly type: 'skill'; readonly skillId: string; readonly target: number }
  | { readonly type: 'item'; readonly itemId: string; readonly target: number }
  | { readonly type: 'guard' };

/** How a battle ended. */
export type BattleResult = 'won' | 'lost' | 'fled' | 'scene';

/** Something that happened in a battle. */
export type BattleEvent =
  | { readonly type: 'battleStarted'; readonly formation: Formation; readonly names: readonly string[] }
  | { readonly type: 'skillUsed'; readonly who: Who; readonly skillId: string }
  | { readonly type: 'itemUsed'; readonly who: Who; readonly itemId: string }
  | { readonly type: 'guarded'; readonly who: Who }
  /** The turn was lost to a status. */
  | { readonly type: 'turnLost'; readonly who: Who; readonly status: Status }
  /** Something in the same round made the order impossible. */
  | { readonly type: 'orderFailed'; readonly who: Who; readonly why: 'silence' | 'item' }
  | {
      readonly type: 'hurt';
      readonly who: Who;
      readonly amount: number;
      readonly hp: number;
      readonly isCritical: boolean;
      /** Whether an element did more or less than usual. */
      readonly match: 'weak' | 'strong' | null;
      /** The status or the thorny gear that caused it, or null for a blow. */
      readonly by: Status | 'thorn' | null;
    }
  | {
      readonly type: 'healed';
      readonly who: Who;
      readonly amount: number;
      readonly hp: number;
      /** Set when it came out of a blow with the tide in the blade, or from a hearth in the gear. */
      readonly by?: 'tide' | 'hearth';
    }
  | {
      readonly type: 'magicRestored';
      readonly who: Who;
      readonly amount: number;
      readonly mp: number;
      /** Set when it came from a marked charm, or out of a blow with a wellspring in the blade. */
      readonly by?: 'spring' | 'well';
    }
  | { readonly type: 'magicSpent'; readonly who: Who; readonly mp: number }
  | { readonly type: 'revived'; readonly who: Who; readonly hp: number }
  | { readonly type: 'afflicted'; readonly who: Who; readonly status: Status }
  | { readonly type: 'cured'; readonly who: Who; readonly status: Status }
  /** What was cut off has grown back, or could not because of the fire. */
  | { readonly type: 'regrew'; readonly who: Who; readonly amount: number; readonly hp: number }
  | { readonly type: 'regrowthStopped'; readonly who: Who }
  /** Another way of fighting begins with the next round, or with the one after it. */
  | { readonly type: 'phaseBegan'; readonly enemyId: string; readonly phase: number }
  | { readonly type: 'phaseNears'; readonly enemyId: string; readonly phase: number }
  /** A shield went up that can take so many blows. */
  | { readonly type: 'coverRaised'; readonly who: Who; readonly left: number }
  | { readonly type: 'coverHeld'; readonly who: Who; readonly left: number }
  /** The shield is down, and whoever hid behind it loses a turn. */
  | { readonly type: 'coverBroken'; readonly who: Who }
  /** A plate of armour came off, and so many are left. */
  | { readonly type: 'plateLost'; readonly who: Who; readonly left: number }
  /** What was in the air is on the ground again, before its time and stunned. */
  | { readonly type: 'broughtDown'; readonly who: Who }
  /** A blow does not get to somebody in the air. */
  | { readonly type: 'outOfReach'; readonly who: Who }
  /** The blade of whoever struck rings on, and strikes once more. */
  | { readonly type: 'echoed'; readonly who: Who }
  /** A blow went through a mirage. */
  | { readonly type: 'missed'; readonly who: Who }
  /** Marked armour held against what would have been the last blow. */
  | { readonly type: 'endured'; readonly who: Who }
  /** A status bounced off a marked shield. */
  | { readonly type: 'shrugged'; readonly who: Who; readonly status: Status }
  /** Somebody who defends does not get a status. */
  | { readonly type: 'withstood'; readonly who: Who; readonly status: Status }
  | { readonly type: 'riddleAsked'; readonly who: Who; readonly enemyId: string; readonly riddle: number }
  | { readonly type: 'riddleAnswered'; readonly who: Who; readonly enemyId: string; readonly isRight: boolean }
  /** Nothing about them needed changing. */
  | { readonly type: 'unaffected'; readonly who: Who }
  | { readonly type: 'fell'; readonly who: Who }
  | { readonly type: 'fleeFailed' }
  | { readonly type: 'battleWon'; readonly xp: number; readonly gold: number }
  | {
      readonly type: 'levelGained';
      readonly index: number;
      readonly gain: LevelGain;
    }
  | { readonly type: 'battleLost'; readonly gold: number }
  /** Always the last event of a battle. */
  | { readonly type: 'battleEnded'; readonly result: BattleResult };
