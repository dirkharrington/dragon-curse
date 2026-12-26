import type { Song } from '../core/music/song';
import type { Content } from '../core/state/state';

/** Everything written in advance: what the rules need, and the sounds to go with it. */
export interface GameContent extends Content {
  readonly songs: Readonly<Record<string, Song>>;
  readonly sounds: Readonly<Record<string, Song>>;
}
