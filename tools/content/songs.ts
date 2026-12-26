import { parse } from 'yaml';
import { z } from 'zod';

import { WAVES, type Note, type Song } from '../../src/core/music/song';
import { problemsOf } from './shapes';

const SEMITONES: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE = /^([A-G])(#?)(\d)$/;
const CHORD = /^([A-G])(#|b)?(m)?$/;
const REST = '-';

const voiceShape = z.union([
  z.strictObject({
    wave: z.enum(WAVES),
    volume: z.number().min(0).max(1),
    notes: z.string().min(1),
  }),
  z.strictObject({
    wave: z.enum(WAVES),
    volume: z.number().min(0).max(1),
    octave: z.int().min(0).max(7),
    pattern: z.string().min(1),
  }),
]);

const songShape = z.strictObject({
  /** Quarter notes in a minute. */
  tempo: z.int().min(30).max(2000),
  loop: z.boolean().default(false),
  chords: z.string().optional(),
  voices: z.array(voiceShape).min(1),
});

const hertz = (midi: number): number => Math.round(440 * 2 ** ((midi - 69) / 12) * 100) / 100;

const midiOf = (name: string): number => {
  const match = NOTE.exec(name);
  if (match === null) {
    throw new Error(`"${name}" is not a note such as C4 or F#5`);
  }
  const [, letter, sharp, octave] = match as unknown as [string, string, string, string];
  return (Number(octave) + 1) * 12 + (SEMITONES[letter] as number) + (sharp === '#' ? 1 : 0);
};

/** The three notes of a chord, counted in semitones above C. */
const chordTones = (name: string): readonly number[] => {
  const match = CHORD.exec(name);
  if (match === null) {
    throw new Error(`"${name}" is not a chord such as G, Bb or F#m`);
  }
  const [, letter, accidental, minor] = match as unknown as [string, string, string?, string?];
  const root =
    (SEMITONES[letter] as number) + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return [root, root + (minor === undefined ? 4 : 3), root + 7];
};

interface Token {
  readonly name: string;
  readonly eighths: number;
}

const tokensOf = (bar: string): Token[] =>
  bar
    .trim()
    .split(/\s+/)
    .map((token) => {
      const [name, length] = token.split(':');
      const eighths = Number(length);
      if (name === undefined || !Number.isInteger(eighths) || eighths < 1) {
        throw new Error(`"${token}" is not written as pitch:length`);
      }
      return { name, eighths };
    });

const lengthOf = (bar: readonly Token[]): number =>
  bar.reduce((sum, { eighths }) => sum + eighths, 0);

const parseSong = (source: z.infer<typeof songShape>): Song => {
  const secondsPerEighth = 30 / source.tempo;
  const chords = (source.chords ?? '').split(/[\s|]+/).filter((name) => name !== '').map(chordTones);

  const place = (bars: readonly (readonly Token[])[], midi: (token: Token, bar: number) => number) => {
    const barLength = lengthOf(bars[0] as readonly Token[]);
    const notes: Note[] = [];
    let at = 0;
    bars.forEach((bar, index) => {
      if (lengthOf(bar) !== barLength) {
        throw new Error(`bar ${index + 1} lasts ${lengthOf(bar)} instead of ${barLength}`);
      }
      for (const token of bar) {
        if (token.name !== REST) {
          notes.push({
            at: at * secondsPerEighth,
            seconds: token.eighths * secondsPerEighth,
            pitch: hertz(midi(token, index)),
          });
        }
        at += token.eighths;
      }
    });
    return { notes, seconds: at * secondsPerEighth };
  };

  const voices = source.voices.map((voice) => {
    if ('notes' in voice) {
      const placed = place(voice.notes.split('|').map(tokensOf), ({ name }) => midiOf(name));
      return { wave: voice.wave, volume: voice.volume, ...placed };
    }
    if (chords.length === 0) {
      throw new Error('a pattern needs the song to have chords');
    }
    const pattern = tokensOf(voice.pattern);
    const placed = place(
      chords.map(() => pattern),
      ({ name }, bar) => {
        const step = Number(name);
        const tone = chords[bar]?.[step % 3];
        if (tone === undefined) {
          throw new Error(`"${name}" is not a chord note such as 0, 1, 2 or 3`);
        }
        return (voice.octave + 1 + Math.floor(step / 3)) * 12 + tone;
      },
    );
    return { wave: voice.wave, volume: voice.volume, ...placed };
  });

  const seconds = Math.max(...voices.map((voice) => voice.seconds));
  if (source.loop && voices.some((voice) => Math.abs(voice.seconds - seconds) > 1e-6)) {
    throw new Error('every voice of a looping song must last equally long');
  }
  return {
    loop: source.loop,
    seconds,
    voices: voices.map(({ wave, volume, notes }) => ({ wave, volume, notes })),
  };
};

/** Reads a file of songs or sound effects. */
export function parseSongs(file: string, text: string): Record<string, Song> {
  const result = z.record(z.string(), songShape).safeParse(parse(text));
  if (!result.success) {
    throw new Error(problemsOf(file, result.error));
  }
  return Object.fromEntries(
    Object.entries(result.data).map(([name, source]) => {
      try {
        return [name, parseSong(source)];
      } catch (error) {
        throw new Error(`${file}: ${name}: ${(error as Error).message}`);
      }
    }),
  );
}
