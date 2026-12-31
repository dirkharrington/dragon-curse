import type { TemperId } from '../forge/tempers';
import type { Bag } from '../items/bag';
import type { GearSlot, Hero, LevelGain } from '../party/hero';
import { ATTACK, type Element, type Status } from './effects';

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
  /** What the enemy looks like meanwhile, if that is not the same as ever. */
  readonly picture?: string;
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
  /**
   * If set, it does not end by itself, but only when fire touches the enemy. Until then, what is
   * said before the next way of fighting is said after every round.
   */
  readonly until?: 'fire';
  /** If set, harm of this kind gives health back meanwhile. */
  readonly feeds?: Element;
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

/** The four words that orders are given with. */
export const ORDER_WORDS = ['attack', 'skills', 'items', 'guard'] as const;

/** One of the words. */
export type OrderWord = (typeof ORDER_WORDS)[number];

/** An enemy that takes words away. Without the word, nobody can give the order. */
export interface Thief {
  /** It says which one is next before every round that this number divides, and then takes it. */
  readonly every: number;
  /** For how many rounds the word is gone. */
  readonly lasts: number;
  /** What is said a round before a word is taken, and when it goes. */
  readonly words: Readonly<Record<OrderWord, { readonly nears: string; readonly goes: string }>>;
  /** What is said when one comes back. */
  readonly returns: string;
}

/** One round of a lesson. */
export interface LessonRound {
  /** The only order that can be given in it. */
  readonly due: OrderWord | 'flee';
  /** What the teacher says before it. */
  readonly says: string;
  /** What to do, in plain words. */
  readonly how: string;
  /** What the enemy does in it, unless it has prepared something else. */
  readonly skillId: string;
}

/**
 * What can be learned from an enemy. Whoever leads the party takes the lesson alone, and nobody
 * can fall in it. Afterwards everything is as it was before.
 */
export interface Lesson {
  /** What is told when it begins. */
  readonly begins: string;
  /** The level it is taken on, whatever the real one is. */
  readonly level: number;
  /** What is in the bag meanwhile. */
  readonly bag: Bag;
  readonly rounds: readonly LessonRound[];
}

/** An enemy that gets up again once after it has fallen. */
export interface Riser {
  /** The share of its health that it has then. */
  readonly share: number;
  readonly says: string;
}

/** An enemy whose blows grow with every round, until frost cools it down. */
export interface Heats {
  /** How much harder it hits for every round, as a share of its usual strength. */
  readonly by: number;
  /** After so many rounds it does not get any hotter. */
  readonly most: number;
  readonly grows: string;
  readonly cools: string;
}

/** One kind of enemy. */
export interface Enemy {
  readonly id: string;
  /** The enemy whose pictures it has, if there are none of its own. */
  readonly drawnAs?: string;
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
  /**
   * Whether it waits for everybody else, and then does what one of the heroes did: the last in the
   * row, however quick that one is, or whoever did the most harm in this round.
   */
  readonly mirrors?: 'last' | 'strongest';
  /** How much of all health that the heroes give each other it gets as well. */
  readonly shares?: number;
  readonly rises?: Riser;
  readonly heats?: Heats;
  readonly thief?: Thief;
  /** If set, a battle against it is a lesson. */
  readonly lesson?: Lesson;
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
export function movesOf({ moves, phases, lesson }: Enemy): readonly Move[] {
  return [
    ...moves,
    ...(phases?.list ?? []).flatMap((phase) => phase.moves),
    ...(lesson?.rounds ?? []).map(({ skillId }) => ({ skillId, weight: 1 })),
  ];
}

/** Somebody who takes no blows, but does something every few rounds. */
export interface Helper {
  /** The enemy whose moves these are. */
  readonly enemyId: string;
  /** The side it is on. */
  readonly side: Who['side'];
  /** It does something in every round that this number divides. */
  readonly every: number;
  /** What is said a round before. */
  readonly nears: string;
}

/** A fight that costs nothing. */
export interface Trial {
  /** The line of the script that whoever does not win goes on with. */
  readonly otherwise: number;
}

/** Who fights, and where. */
export interface Formation {
  readonly foes: readonly string[];
  readonly background: string;
  readonly canFlee: boolean;
  /** A scene of the story ends after so many rounds, and nobody can fall before that. */
  readonly rounds?: number;
  readonly helper?: Helper;
  /** The song it is fought to, if that is not the usual one. */
  readonly music?: string;
  /**
   * If set, the fight costs nothing: everybody begins it rested, and afterwards everything is as
   * it was before, except for what was learned.
   */
  readonly trial?: Trial;
  /** Who comes next, each group as soon as the one before is beaten. */
  readonly more?: readonly (readonly string[])[];
  /** How much of themselves all foes bring along, if that is not all of it. */
  readonly share?: Share;
}

/** How much is left of somebody in a shorter fight, from 0 to 1. */
export interface Share {
  readonly health: number;
  /** How hard all blows and spells are. */
  readonly blows: number;
}

/** An area with random battles. */
export interface Zone {
  readonly id: string;
  /** The fewest and the most steps from one battle to the next. */
  readonly steps: readonly [min: number, max: number];
  readonly background: string;
  readonly groups: readonly { readonly foes: readonly string[]; readonly weight: number }[];
}

/** A temper that somebody has taken off the gear of a hero until the battle is over. */
export interface Loan {
  /** The place of the hero in the party. */
  readonly hero: number;
  readonly slot: GearSlot;
  readonly temper: TemperId;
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
  /** What it has borrowed. */
  readonly loan: Loan | null;
  /** Whether it has got up again already. */
  readonly hasRisen: boolean;
  /** For how many rounds it has been getting hotter. */
  readonly heat: number;
}

/** The words that orders are given with, as far as somebody takes them away. */
export interface Words {
  /** The one that goes after the next round. */
  readonly nears: OrderWord | null;
  /** The one that nobody has at the moment, and for how many more rounds. */
  readonly gone: OrderWord | null;
  readonly left: number;
  /** The one that was taken last, which is never the next. */
  readonly last: OrderWord | null;
}

/** All words are there. */
export const ALL_WORDS: Words = { nears: null, gone: null, left: 0, last: null };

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

/** What is put aside during a lesson, or a fight that costs nothing. */
export interface Kept {
  readonly party: readonly Hero[];
  readonly bag: Bag;
}

/** A battle between two rounds, waiting for orders. */
export interface Battle {
  readonly formation: Formation;
  /** The round that comes next, from 1. Everybody who comes later begins with the first. */
  readonly round: number;
  /** How many groups of foes have been beaten already. */
  readonly wave: number;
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
  readonly words: Words;
  /** Set during a lesson, or a fight that costs nothing. */
  readonly kept?: Kept;
}

/** What a hero is told to do in a round. */
export type Order =
  | { readonly type: 'skill'; readonly skillId: string; readonly target: number }
  | { readonly type: 'item'; readonly itemId: string; readonly target: number }
  | { readonly type: 'guard' };

/** The word that an order is given with. */
export function wordOf(order: Order): OrderWord {
  if (order.type === 'skill') {
    return order.skillId === ATTACK ? 'attack' : 'skills';
  }
  return order.type === 'item' ? 'items' : 'guard';
}

/** What somebody did in a turn. */
export type Deed =
  | { readonly type: 'skill'; readonly skillId: string }
  | { readonly type: 'item'; readonly itemId: string }
  | { readonly type: 'guard' };

/** How a battle ended. */
export type BattleResult = 'won' | 'lost' | 'fled' | 'scene';

/** Something that happened in a battle. */
export type BattleEvent =
  | { readonly type: 'battleStarted'; readonly formation: Formation; readonly names: readonly string[] }
  /** The next foes are there, while everybody else is as they were. */
  | { readonly type: 'foesCame'; readonly foes: readonly string[]; readonly names: readonly string[] }
  | {
      readonly type: 'skillUsed';
      readonly who: Who;
      readonly skillId: string;
      /** The element that the weapon in hand adds to it, if any. */
      readonly blade?: Element;
    }
  | { readonly type: 'itemUsed'; readonly who: Who; readonly itemId: string }
  | { readonly type: 'guarded'; readonly who: Who }
  /** The turn was lost to a status. */
  | { readonly type: 'turnLost'; readonly who: Who; readonly status: Status }
  /** Something in the same round made the order impossible. */
  | { readonly type: 'orderFailed'; readonly who: Who; readonly why: 'silence' | 'item' | 'word' }
  /** Somebody does what a hero has just done. */
  | { readonly type: 'copied'; readonly who: Who; readonly of: Who; readonly deed: Deed }
  /** Whoever helps one of the sides does something, or is about to. */
  | {
      readonly type: 'helped';
      readonly enemyId: string;
      readonly side: Who['side'];
      readonly skillId: string;
    }
  | { readonly type: 'helpNears'; readonly side: Who['side']; readonly says: string }
  /** A word will be gone after the next round, is gone, or is back. */
  | { readonly type: 'wordNears'; readonly enemyId: string; readonly word: OrderWord }
  | { readonly type: 'wordTaken'; readonly enemyId: string; readonly word: OrderWord }
  | { readonly type: 'wordReturned'; readonly enemyId: string; readonly word: OrderWord }
  /** A temper went from the gear of a hero to somebody else, or came back. */
  | {
      readonly type: 'borrowed';
      readonly who: Who;
      readonly from: Who;
      readonly slot: GearSlot;
      readonly temper: TemperId;
    }
  | {
      readonly type: 'gaveBack';
      readonly who: Who;
      readonly to: Who;
      readonly slot: GearSlot;
      readonly temper: TemperId;
    }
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
      /**
       * Set when it came out of a blow with the tide in the blade, or from a hearth in the gear.
       * An enemy may have it from what the heroes gave each other, or from the very thing that
       * was meant to hurt.
       */
      readonly by?: 'tide' | 'hearth' | 'shared' | 'fed';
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
  /** A plate is back in its place, and so many are there now. */
  | { readonly type: 'plateMended'; readonly who: Who; readonly left: number }
  /** An enemy ate something out of the bag, or found nothing there. */
  | { readonly type: 'ate'; readonly who: Who; readonly itemId: string | null }
  /** An enemy that had fallen is up again. */
  | { readonly type: 'rose'; readonly who: Who; readonly hp: number }
  /** An enemy hits harder than in the round before, or no harder than at first. */
  | { readonly type: 'heated'; readonly who: Who; readonly heat: number }
  | { readonly type: 'cooled'; readonly who: Who }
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
  /** Without a loss when the fight costs nothing. Then nobody is carried anywhere, either. */
  | { readonly type: 'battleLost'; readonly gold: number; readonly isTrial?: true }
  /** Always the last event of a battle. */
  | { readonly type: 'battleEnded'; readonly result: BattleResult };
