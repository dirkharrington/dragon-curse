import { describe, expect, it } from 'vitest';

import { parseSongs } from '../../../tools/content/songs';

const song = (body: string) => {
  const text = `s:\n${body.replace(/^/gm, '  ')}`;
  const parsed = parseSongs('t.yaml', text)['s'];
  if (parsed === undefined) throw new Error('no song');
  return parsed;
};

const melody = (notes: string, more = ''): string =>
  `tempo: 60\n${more}voices:\n  - { wave: soft, volume: 0.5, notes: "${notes}" }`;

const chords = (names: string, pattern: string): string =>
  `tempo: 60\nchords: ${names}\nvoices:\n  - { wave: triangle, volume: 1, octave: 3, pattern: "${pattern}" }`;

describe('parseSongs', () => {
  it('turns notes into times and pitches', () => {
    const { voices, seconds, loop } = song(melody('A4:2 -:1 A#4:1 | C4:4'));
    expect(loop).toBe(false);
    expect(seconds).toBe(4);
    expect(voices[0]?.notes).toEqual([
      { at: 0, seconds: 1, pitch: 440 },
      { at: 1.5, seconds: 0.5, pitch: 466.16 },
      { at: 2, seconds: 2, pitch: 261.63 },
    ]);
  });

  it('plays a pattern on every chord', () => {
    const { voices } = song(chords('A | Am Bb F#', '0:1 1:1 3:1'));
    const pitches = voices[0]?.notes.map(({ pitch }) => Math.round(pitch));
    expect(pitches?.slice(0, 6)).toEqual([220, 277, 440, 220, 262, 440]);
    expect(pitches).toHaveLength(12);
  });

  it.each([
    ['a wrong note', melody('H4:1'), '"H4" is not a note'],
    ['a missing length', melody('C4'), '"C4" is not written as pitch:length'],
    ['an uneven bar', melody('C4:2 | C4:3'), 'bar 2 lasts 3 instead of 2'],
    ['a wrong chord', chords('H', '0:1'), '"H" is not a chord'],
    ['a wrong chord note', chords('C', 'x:1'), '"x" is not a chord note'],
    ['a pattern without chords', chords('""', '0:1'), 'needs the song to have chords'],
    [
      'voices of different length in a loop',
      `${melody('C4:2', 'loop: true\n')}\n  - { wave: soft, volume: 1, notes: "C4:3" }`,
      'must last equally long',
    ],
  ])('refuses %s', (_what, body, message) => {
    expect(() => song(body)).toThrow(message);
    expect(() => song(body)).toThrow('t.yaml: s:');
  });

  it('refuses a file of another shape', () => {
    expect(() => parseSongs('t.yaml', 's: { tempo: 1, voices: [] }')).toThrow('t.yaml: s > tempo');
  });
});
