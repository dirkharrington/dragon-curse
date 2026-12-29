/** The sounds a voice can make. */
export const WAVES = ['square', 'soft', 'triangle', 'noise'] as const;

/** One of the sounds a voice can make. */
export type Wave = (typeof WAVES)[number];

/** One note, in seconds from the start of the song. */
export interface Note {
  readonly at: number;
  readonly seconds: number;
  /** Pitch in hertz. For noise, how bright it is. */
  readonly pitch: number;
}

/** One instrument and everything it plays, in order. */
export interface Voice {
  readonly wave: Wave;
  /** From 0, silent, to 1. */
  readonly volume: number;
  readonly notes: readonly Note[];
}

/** A piece of music or a sound effect. */
export interface Song {
  readonly loop: boolean;
  readonly seconds: number;
  readonly voices: readonly Voice[];
}

/** A note that has to be played, and how. */
export interface Cue extends Note {
  readonly wave: Wave;
  readonly volume: number;
}

/** The place of the first note that starts at a time or after it, in a round that began at `offset`. */
function firstFrom(notes: readonly Note[], offset: number, from: number): number {
  let [low, high] = [0, notes.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((notes[middle] as Note).at + offset < from) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

/**
 * The notes that start from `from` up to, but not including, `to`. Times go on
 * counting when a song loops, so the caller never has to know that it did.
 * This is asked in every frame, so it looks notes up instead of going through all of them.
 */
export function cuesBetween(song: Song, from: number, to: number): readonly Cue[] {
  const lastRound = song.loop ? Math.floor(to / song.seconds) : 0;
  const cues: Cue[] = [];
  for (let round = song.loop ? Math.floor(from / song.seconds) : 0; round <= lastRound; round += 1) {
    const offset = round * song.seconds;
    for (const { wave, volume, notes } of song.voices) {
      for (let index = firstFrom(notes, offset, from); index < notes.length; index += 1) {
        const note = notes[index] as Note;
        const at = note.at + offset;
        if (at >= to) {
          break;
        }
        cues.push({ ...note, at, wave, volume });
      }
    }
  }
  return cues;
}
