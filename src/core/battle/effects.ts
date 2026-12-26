/** What a blow can be made of, apart from plain steel. */
export const ELEMENTS = ['fire', 'frost', 'storm'] as const;

/** One of the elements. */
export type Element = (typeof ELEMENTS)[number];

/** What can be wrong with a fighter for a few rounds. */
export const STATUSES = ['poison', 'burn', 'sleep', 'silence', 'stun'] as const;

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
}

const HARMLESS = { hurts: 0, skipsTurn: false, endsWhenHit: false, mutes: false } as const;

/** The rules for every status. */
export const STATUS_RULES: Readonly<Record<Status, StatusRule>> = {
  poison: { ...HARMLESS, rounds: [6, 8], hurts: 1 / 16 },
  burn: { ...HARMLESS, rounds: [3, 3], hurts: 1 / 10 },
  sleep: { ...HARMLESS, rounds: [2, 4], skipsTurn: true, endsWhenHit: true },
  silence: { ...HARMLESS, rounds: [3, 5], mutes: true },
  stun: { ...HARMLESS, rounds: [1, 1], skipsTurn: true },
};

/** One thing that a skill or an item does to its target. */
export type Effect =
  /** A blow with the weapon. Defence softens it. One that `breaks` ends any cover at once. */
  | {
      readonly type: 'strike';
      readonly power: number;
      readonly element: Element | null;
      readonly breaks?: true;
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
