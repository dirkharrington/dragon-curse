import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { cuesBetween, WAVES, type Cue, type Song } from '../../src/core/music/song';
import { buildContent } from '../../tools/content/build';

const content = buildContent();

/** The plain way: looks at every note of the song, every time. */
function cuesByHand(song: Song, from: number, to: number): readonly Cue[] {
  const rounds = song.loop ? Array.from({ length: 6 }, (_none, round) => round) : [0];
  return rounds.flatMap((round) =>
    song.voices.flatMap(({ wave, volume, notes }) =>
      notes
        .map((note) => ({ ...note, at: note.at + round * song.seconds, wave, volume }))
        .filter(({ at }) => at >= from && at < to),
    ),
  );
}

const seconds = fc.integer({ min: 0, max: 400 }).map((ticks) => ticks / 100);
const voice = fc.record({
  wave: fc.constantFrom(...WAVES),
  volume: fc.constantFrom(0.2, 1),
  notes: fc
    .array(fc.record({ at: seconds, seconds: fc.constant(0.1), pitch: fc.constantFrom(220, 440) }), { maxLength: 30 })
    .map((notes) => notes.toSorted((one, other) => one.at - other.at)),
});
const song = fc.record({ loop: fc.boolean(), seconds: fc.constant(4.01), voices: fc.array(voice, { maxLength: 4 }) });

describe('looking notes up', () => {
  it('finds the same notes as looking at every one of them, for any song and any moment', async () => {
    await fc.assert(
      fc.property(song, fc.double({ min: 0, max: 16, noNaN: true }), seconds, (any, from, length) => {
        expect(cuesBetween(any, from, from + length)).toEqual(cuesByHand(any, from, from + length));
      }),
      { numRuns: 1000 },
    );
  });

  it('finds them when a note starts at the very moment', async () => {
    await fc.assert(
      fc.property(song, seconds, seconds, (any, from, length) => {
        expect(cuesBetween(any, from, from + length)).toEqual(cuesByHand(any, from, from + length));
      }),
      { numRuns: 1000 },
    );
  });

  it('finds every note of the real songs once, frame by frame', () => {
    for (const real of Object.values({ ...content.songs, ...content.sounds })) {
      const found: Cue[] = [];
      for (let from = 0; from < real.seconds; from += 0.25) {
        found.push(...cuesBetween({ ...real, loop: false }, from, from + 0.25));
      }
      expect(found).toHaveLength(real.voices.reduce((sum, { notes }) => sum + notes.length, 0));
    }
  });
});
