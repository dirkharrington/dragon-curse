import content from 'virtual:content';
import { describe, expect, it, vi } from 'vitest';

import type { Song } from '../../src/core/music/song';
import { Speakers } from '../../src/platform/audio/speakers';
import { Synth } from '../../src/platform/audio/synth';

const RATE = 22_050;

const tone = (loop: boolean): Song => ({
  loop,
  seconds: 0.5,
  voices: [
    { wave: 'soft', volume: 1, notes: [{ at: 0, seconds: 0.2, pitch: 440 }] },
    { wave: 'noise', volume: 1, notes: [{ at: 0.25, seconds: 0.1, pitch: 200 }] },
  ],
});

/** Records what a synthesiser plays, faster than real time. */
const record = async (seconds: number, play: (synth: Synth) => void): Promise<Float32Array> => {
  const context = new OfflineAudioContext(1, seconds * RATE, RATE);
  const synth = new Synth(context);
  synth.setVolumes(1, 1);
  play(synth);
  return (await context.startRendering()).getChannelData(0);
};

const loudness = (samples: Float32Array, from: number, to: number): number =>
  samples.slice(from * RATE, to * RATE).reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);

describe('Synth', () => {
  it('plays the notes of a sound and then falls silent', async () => {
    const samples = await record(1, (synth) => {
      synth.playSound(tone(false));
    });
    expect(loudness(samples, 0.02, 0.18)).toBeGreaterThan(0.05);
    expect(loudness(samples, 0.26, 0.34)).toBeGreaterThan(0.005);
    expect(loudness(samples, 0.6, 1)).toBeLessThan(0.001);
  });

  it('starts a song and stops it again', async () => {
    const samples = await record(0.5, (synth) => {
      synth.update();
      const song = tone(true);
      synth.play(song);
      synth.play(song);
      expect(synth.song).toBe(song);
      synth.update();
    });
    expect(loudness(samples, 0.06, 0.2)).toBeGreaterThan(0.05);

    const silent = await record(0.5, (synth) => {
      synth.play(null);
      expect(synth.song).toBeNull();
    });
    expect(loudness(silent, 0, 0.5)).toBe(0);
  });

  it('is silent when the volume is off', async () => {
    const samples = await record(0.3, (synth) => {
      synth.setVolumes(0, 0);
      synth.playSound(tone(false));
    });
    expect(loudness(samples, 0, 0.3)).toBe(0);
  });

  it('never distorts, whatever song it plays', async () => {
    for (const song of [...Object.values(content.songs), ...Object.values(content.sounds)]) {
      const samples = await record(3, (synth) => {
        synth.setVolumes(1, 1);
        synth.playSound({ ...song, seconds: Math.min(3, song.seconds), loop: false });
      });
      expect(loudness(samples, 0, 3)).toBeGreaterThan(0.01);
      expect(loudness(samples, 0, 3)).toBeLessThan(1);
    }
  });
});

describe('Speakers', () => {
  it('remember what to play until they are turned on', async () => {
    const context = new AudioContext();
    const speakers = new Speakers(() => context);
    const song = tone(true);
    speakers.setVolumes(0, 0);
    speakers.playMusic(song);
    speakers.playSound(song);
    speakers.update();
    expect(speakers.isOn).toBe(false);

    speakers.turnOn();
    speakers.turnOn();
    expect(speakers.isOn).toBe(true);
    speakers.setVolumes(0, 0);
    speakers.playMusic(null);
    speakers.playSound(song);
    speakers.update();
    await context.close();
  });

  // A telephone call interrupts the sound on an iPhone.
  it.each(['suspended', 'interrupted'])('try again while the browser says %s', (state) => {
    const resume = vi.fn(() => Promise.reject(new Error('NotAllowedError')));
    const context = new AudioContext();
    Object.defineProperties(context, { state: { value: state }, resume: { value: resume } });
    const speakers = new Speakers(() => context);
    speakers.turnOn();
    speakers.turnOn();
    expect(resume).toHaveBeenCalledTimes(2);
  });

  it('leave a browser alone that already plays', () => {
    const resume = vi.fn();
    const context = new AudioContext();
    Object.defineProperties(context, { state: { value: 'running' }, resume: { value: resume } });
    new Speakers(() => context).turnOn();
    expect(resume).not.toHaveBeenCalled();
  });

  it('stay off where there is no sound', () => {
    const speakers = new Speakers(() => {
      throw new Error('NotSupportedError');
    });
    speakers.turnOn();
    expect(speakers.isOn).toBe(false);
  });
});
