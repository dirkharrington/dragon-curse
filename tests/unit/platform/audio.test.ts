import { describe, expect, it } from 'vitest';

import type { Song } from '../../../src/core/music/song';
import { Speakers } from '../../../src/platform/audio/speakers';

/** A beep every half second, with a drum between two of them. */
const SONG: Song = {
  loop: true,
  seconds: 0.5,
  voices: [
    { wave: 'soft', volume: 1, notes: [{ at: 0, seconds: 0.2, pitch: 440 }] },
    { wave: 'noise', volume: 1, notes: [{ at: 0.25, seconds: 0.1, pitch: 200 }] },
  ],
};

/** The sound of a browser without the sound. Its clock only moves when a test says so. */
class SilentContext {
  currentTime = 0;
  readonly sampleRate = 8;
  readonly state = 'running';
  readonly destination = {};
  /** When each note begins, in the order in which they were planned. */
  readonly starts: number[] = [];

  readonly #param = {
    value: 0,
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
  };

  readonly #node = () => ({
    gain: this.#param,
    frequency: { value: 0 },
    Q: { value: 0 },
    connect: () => undefined,
    setPeriodicWave: () => undefined,
    start: (at: number) => {
      this.starts.push(at);
    },
    stop: () => undefined,
  });

  createGain = this.#node;
  createOscillator = this.#node;
  createBufferSource = this.#node;
  createBiquadFilter = this.#node;
  createPeriodicWave = () => ({});
  createBuffer = (_channels: number, length: number) => {
    const samples = new Float32Array(length);
    return { getChannelData: () => samples };
  };
}

const turnOn = (): { readonly context: SilentContext; readonly speakers: Speakers } => {
  const context = new SilentContext();
  const speakers = new Speakers(() => context as unknown as AudioContext);
  speakers.playMusic(SONG);
  speakers.turnOn();
  return { context, speakers };
};

describe('the music', () => {
  it('plans every note once and in time, however often the screen is drawn', () => {
    const { context, speakers } = turnOn();
    for (let frame = 1; frame <= 60; frame += 1) {
      context.currentTime = frame / 60;
      speakers.update();
      speakers.update();
    }
    const beats = context.starts.map((at) => Math.round((at - (context.starts[0] ?? 0)) * 100) / 100);
    expect(beats).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it('goes on from now after a long break, and does not catch up on what was missed', () => {
    const { context, speakers } = turnOn();
    const before = context.starts.length;
    // Ten minutes in a tab that nobody looked at.
    context.currentTime = 600;
    speakers.update();
    const late = context.starts.slice(before);
    expect(late.length).toBeGreaterThan(0);
    expect(late.length).toBeLessThanOrEqual(2);
    expect(Math.min(...late)).toBeGreaterThanOrEqual(600);
  });
});
