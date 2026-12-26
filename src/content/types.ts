import type { Quest, Secret } from '../core/journal/journal';
import type { Song } from '../core/music/song';
import type { Content } from '../core/state/state';

/** Everything written in advance: what the rules need, and the sounds to go with it. */
export interface GameContent extends Content {
  /** What people ask of the hero, in the order of the story. */
  readonly quests: readonly Quest[];
  readonly secrets: readonly Secret[];
  /** What every chapter is called that a script begins, by its number. */
  readonly chapters: Readonly<Record<number, string>>;
  readonly songs: Readonly<Record<string, Song>>;
  readonly sounds: Readonly<Record<string, Song>>;
}
