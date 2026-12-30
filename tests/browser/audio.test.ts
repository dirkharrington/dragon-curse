import loadContent from 'virtual:content';
import { describe, expect, it, vi } from 'vitest';

import type { Song } from '../../src/core/music/song';
import { Speakers } from '../../src/platform/audio/speakers';
import { Synth } from '../../src/platform/audio/synth';
import { loudnessOf, RATE, strikeOf } from '../helpers/loudness';

const content = await loadContent();

/** How much of every song is listened to, in seconds. */
const LISTEN = 20;
/** What plays after the worst day of the story. It is meant to be hardly there. */
const HUSHED = 'silence';
/** Sounds that come again and again, and would wear everybody out. */
const OFTEN = ['cursor', 'speak'];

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
  const context = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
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

  it('plays every song about as loud as the others, and never distorts', { timeout: 120_000 }, async () => {
    for (const [id, song] of Object.entries(content.songs)) {
      const samples = await record(LISTEN, (synth) => {
        synth.playSound({ ...song, seconds: Math.min(LISTEN, song.seconds), loop: false });
      });
      expect(loudness(samples, 0, LISTEN), id).toBeLessThan(1);
      // Sounds are a little louder than music when both stand on 10.
      const heard = loudnessOf(samples) + 20 * Math.log10(0.3 / 0.4);
      expect(heard, id).toBeGreaterThan(id === HUSHED ? -25 : -23);
      expect(heard, id).toBeLessThan(-16);
    }
  });

  it('plays every sound loud enough to be heard above the music', async () => {
    for (const [id, sound] of Object.entries(content.sounds)) {
      const seconds = sound.seconds + 0.2;
      const samples = await record(seconds, (synth) => {
        synth.playSound(sound);
      });
      expect(loudness(samples, 0, seconds), id).toBeLessThan(1);
      expect(strikeOf(samples), id).toBeGreaterThan(OFTEN.includes(id) ? -36 : -28);
      expect(strikeOf(samples), id).toBeLessThan(-13);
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
