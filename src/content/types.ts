import type { Award } from '../core/awards/awards';
import type { Ending, Quest, Rematch, Secret } from '../core/journal/journal';
import type { Song } from '../core/music/song';
import type { Content } from '../core/state/state';

/** One screen of the credits: a title, and lines with something at the left, at the right, or both. */
export interface CreditsCard {
  readonly title: string;
  readonly lines: readonly { readonly label: string; readonly value?: string }[];
}

/** Everything written in advance: what the rules need, and the sounds to go with it. */
export interface GameContent extends Content {
  /** What people ask of the hero, in the order of the story. */
  readonly quests: readonly Quest[];
  readonly secrets: readonly Secret[];
  /** What every chapter is called that a script begins, by its number. */
  readonly chapters: Readonly<Record<number, string>>;
  /** How the story can end. */
  readonly endings: readonly Ending[];
  /** What can be fought once more after the story, in the order of the book. */
  readonly rematches: readonly Rematch[];
  /** What there is to be proud of, in the order of the journal. */
  readonly awards: readonly Award[];
  /** Who and what made the game, one screen after the other. */
  readonly credits: readonly CreditsCard[];
  readonly songs: Readonly<Record<string, Song>>;
  readonly sounds: Readonly<Record<string, Song>>;
}
