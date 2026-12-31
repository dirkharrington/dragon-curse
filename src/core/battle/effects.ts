/** What a blow can be made of, apart from plain steel. */
export const ELEMENTS = ['fire', 'frost', 'storm'] as const;

/** One of the elements. */
export type Element = (typeof ELEMENTS)[number];

/** What can be wrong with a fighter for a few rounds, and the two things that can be right. */
export const STATUSES = [
  ...(['poison', 'burn', 'sleep', 'silence', 'stun', 'frozen', 'weakened', 'exposed', 'bared'] as const),
  ...(['carried', 'unnamed'] as const),
  ...(['shielded', 'roused'] as const),
] as const;

/** One of the statuses. */
export type Status = (typeof STATUSES)[number];

/** How a status behaves. */
export interface StatusRule {
  /** The fewest and the most rounds it lasts. */
  readonly rounds: readonly [min: number, max: number];
  /** The share of all health it costs at the end of every round. */
  readonly hurts: number;
  /** Whether it costs the turn. */
  readonly skipsTurn: boolean;
  /** Whether a blow ends it. */
  readonly endsWhenHit: boolean;
  /** Whether it stops skills that cost magic. */
  readonly mutes: boolean;
  /** The share of all harm that its bearer does. */
  readonly deals: number;
  /** The share of all harm that gets through to its bearer. */
  readonly takes: number;
  /** Whether it can be given again before it has ended, and then lasts as long as at first. */
  readonly renews: boolean;
  /** Whether fire ends it, whoever it comes from. */
  readonly thaws: boolean;
  /** Whether somebody who defends is safe from it. */
  readonly isWarded: boolean;
  /**
   * Whether an enemy does it to one hero at a time, and never to the last who stands. It is over
   * as soon as that enemy is beaten.
   */
  readonly isHeld: boolean;
  /** Whether it ends when a friend does anything at all for whoever has it. */
  readonly endsWhenHelped: boolean;
}

const HARMLESS = {
  hurts: 0,
  skipsTurn: false,
  endsWhenHit: false,
  mutes: false,
  deals: 1,
  takes: 1,
  renews: false,
  thaws: false,
  isWarded: false,
  isHeld: false,
  endsWhenHelped: false,
} as const;

/** The rules for every status. */
export const STATUS_RULES: Readonly<Record<Status, StatusRule>> = {
  poison: { ...HARMLESS, rounds: [6, 8], hurts: 1 / 16 },
  burn: { ...HARMLESS, rounds: [3, 3], hurts: 1 / 10 },
  sleep: { ...HARMLESS, rounds: [2, 4], skipsTurn: true, endsWhenHit: true },
  silence: { ...HARMLESS, rounds: [3, 5], mutes: true },
  stun: { ...HARMLESS, rounds: [1, 1], skipsTurn: true },
  frozen: { ...HARMLESS, rounds: [3, 3], skipsTurn: true, takes: 0.5, thaws: true, isWarded: true },
  weakened: { ...HARMLESS, rounds: [4, 5], deals: 0.75 },
  exposed: { ...HARMLESS, rounds: [2, 2], takes: 1.5 },
  // What it does is up to the scales, which are open as long as it lasts.
  bared: { ...HARMLESS, rounds: [2, 2], renews: true },
  // Somebody in the air has got hold of them. They are back as soon as that one is on the ground.
  carried: { ...HARMLESS, rounds: [6, 6], skipsTurn: true, isHeld: true },
  unnamed: { ...HARMLESS, rounds: [3, 3], skipsTurn: true, isHeld: true, endsWhenHelped: true },
  shielded: { ...HARMLESS, rounds: [5, 5], takes: 0.75, renews: true },
  roused: { ...HARMLESS, rounds: [3, 3], deals: 1.3, renews: true },
};

/** One thing that a skill or an item does to its target. */
export type Effect =
  /**
   * A blow with the weapon. Defence softens it. One that `breaks` ends any cover, or takes a
   * plate off, at once. One that `reaches` gets to somebody in the air.
   */
  | {
      readonly type: 'strike';
      readonly power: number;
      readonly element: Element | null;
      readonly breaks?: true;
      readonly reaches?: true;
    }
  /** Harm that armour does not stop, such as fire. */
  | {
      readonly type: 'blast';
      readonly amount: number;
      readonly perWisdom: number;
      readonly element: Element | null;
    }
  /** Gives back health: a fixed amount, and more for each point of wisdom. */
  | { readonly type: 'heal'; readonly amount: number; readonly perWisdom: number }
  /** Gives back magic. */
  | { readonly type: 'restore'; readonly amount: number }
  | { readonly type: 'afflict'; readonly status: Status; readonly chance: number }
  | { readonly type: 'cure'; readonly statuses: readonly Status[] }
  /** Brings back someone who has fallen, with a share of all health. */
  | { readonly type: 'revive'; readonly share: number }
  /** Hides behind a shield that lets little through, until this many blows have worn it down. */
  | { readonly type: 'cover'; readonly blows: number }
  /** Steps in front of the others, behind a guard, and takes every blow that is meant for one of them. */
  | { readonly type: 'standBefore' }
  /** Takes a temper off the gear of a hero, and uses it until a blow that `breaks` gets it back. */
  | { readonly type: 'borrow' }
  /** Puts a plate back on that has come off. */
  | { readonly type: 'mend' }
  /**
   * Eats something out of the bag, most likely what there is most of. If it is good for wounds, it does so many
   * times as much for the enemy. Anything else does not agree with it, and costs a turn.
   */
  | { readonly type: 'eat'; readonly times: number }
  /** Prepares another skill for the next round, as a warning. */
  | { readonly type: 'windUp'; readonly next: string }
  /** Keeps wild creatures away for a number of steps. Only works outside battles. */
  | { readonly type: 'repel'; readonly steps: number };

/** Who a skill or an item is meant for, seen from whoever uses it. */
export type Target = 'one-foe' | 'all-foes' | 'one-ally' | 'all-allies' | 'self';

/** Something a fighter can do. The plain attack is one of them. */
export interface Skill {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  /** What it costs in magic. */
  readonly cost: number;
  readonly target: Target;
  readonly effects: readonly Effect[];
  /** What the screen says, with `{name}` for whoever uses it. */
  readonly says: string;
}

/** The skill behind the plain Attack command. */
export const ATTACK = 'attack';
