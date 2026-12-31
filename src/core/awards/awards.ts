import { isMarked } from '../forge/forge';
import { countFound, knownQuests, type Quest, type Secret } from '../journal/journal';
import { GEAR_SLOTS, levelAt, type GearPiece } from '../party/hero';
import { everybody, type Content, type GameState } from '../state/state';
import type { FeatId } from './feats';

/** What can be counted in a game. */
export type Measure =
  | 'secrets'
  /** Those that are done. */
  | 'quests'
  /** The kinds in the journal of which at least one was beaten. */
  | 'creatures'
  /** Every single one that was beaten. */
  | 'beaten'
  | 'places'
  | 'steps'
  | 'gold'
  /** The highest one that anybody has. */
  | 'level'
  /** Gear that cannot get any better, and how much of it is worn. */
  | 'finished'
  | 'worn'
  | 'tempered';

/** How to tell that somebody has done something. */
export type Proof =
  | { readonly type: 'flags'; readonly flags: readonly string[] }
  /** A chapter is over when the next one has begun. */
  | { readonly type: 'chapter'; readonly chapter: number }
  | { readonly type: 'count'; readonly of: Measure; readonly least: number }
  /** No game proves it. Somebody has to see it. */
  | { readonly type: 'feat'; readonly feat: FeatId };

/** What awards are for. */
export type AwardKind = 'story' | 'finding' | 'skill' | 'nonsense';

/** Something to be proud of. It is worth nothing at all. */
export interface Award {
  readonly id: string;
  readonly name: string;
  readonly kind: AwardKind;
  /** What to do for it. */
  readonly task: string;
  /** What there is to say once it is won. */
  readonly about: string;
  /** What to say instead of the name and the task, if they would give something away. */
  readonly hint?: string;
  /** Whether winning it is worth stopping for. */
  readonly isGrand?: boolean;
  readonly proof: Proof;
}

/** What it takes to look into a game. */
export interface AwardContent extends Pick<Content, 'enemies'> {
  readonly quests: readonly Quest[];
  readonly secrets: readonly Secret[];
}

/** How far somebody is. */
export interface Progress {
  readonly have: number;
  readonly want: number;
}

const wornBy = (state: GameState): readonly GearPiece[] =>
  everybody(state).flatMap(({ gear }) => GEAR_SLOTS.map((slot) => gear[slot]).filter((piece) => piece !== null));

const MEASURES: Readonly<Record<Measure, (content: AwardContent, state: GameState) => number>> = {
  secrets: ({ secrets }, { flags }) => countFound(flags, secrets),
  quests: ({ quests }, { flags }) => knownQuests(flags, quests).filter(({ isDone }) => isDone).length,
  creatures: ({ enemies }, { beaten }) =>
    Object.values(enemies).filter(({ id, isListed }) => isListed && beaten[id] !== undefined).length,
  beaten: (_content, { beaten }) => Object.values(beaten).reduce((sum, count) => sum + count, 0),
  places: (_content, { seen }) => Object.keys(seen).length,
  steps: (_content, { steps }) => steps,
  gold: (_content, { gold }) => gold,
  level: (_content, state) => Math.max(...everybody(state).map(({ xp }) => levelAt(xp))),
  finished: (_content, state) => [...wornBy(state), ...state.armoury].filter(isMarked).length,
  worn: (_content, state) => wornBy(state).filter(isMarked).length,
  tempered: (_content, state) => [...wornBy(state), ...state.armoury].filter(({ temper }) => temper !== null).length,
};

/** How far a game is on the way to an award. */
export function progressOf(content: AwardContent, state: GameState, proof: Proof): Progress {
  switch (proof.type) {
    case 'flags':
      return { have: proof.flags.filter((flag) => state.flags[flag] === true).length, want: proof.flags.length };
    case 'chapter':
      return { have: state.chapter > proof.chapter ? 1 : 0, want: 1 };
    case 'count':
      return { have: Math.min(MEASURES[proof.of](content, state), proof.least), want: proof.least };
    case 'feat':
      return { have: 0, want: 1 };
  }
}

/** The awards that a game deserves for what it is, whatever anybody has seen of it. */
export function provenBy(content: AwardContent, state: GameState, awards: readonly Award[]): readonly Award[] {
  return awards.filter(({ proof }) => {
    const { have, want } = progressOf(content, state, proof);
    return have === want;
  });
}
