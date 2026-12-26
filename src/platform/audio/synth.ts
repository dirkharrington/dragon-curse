import { cuesBetween, type Cue, type Song, type Wave } from '../../core/music/song';

/** How far ahead notes are planned, in seconds. Longer than a slow frame. */
const AHEAD = 0.25;
const NOISE_SECONDS = 1;

/** Strengths of the overtones that give a voice its colour. */
const OVERTONES: Readonly<Record<Exclude<Wave, 'noise'>, readonly number[]>> = {
  square: [0, 1, 0.45, 0.32, 0.05, 0.18, 0.12, 0.1],
  soft: [0, 1, 0.12, 0.05, 0.02],
  triangle: [0, 1, 0, 0.11, 0, 0.04],
};

/**
 * A small synthesiser. It plays the notes of a song as they come due, so the
 * game needs no sound files.
 */
export class Synth {
  readonly #context: BaseAudioContext;
  readonly #music: GainNode;
  readonly #sound: GainNode;
  readonly #waves = new Map<Wave, PeriodicWave>();
  #noise: AudioBuffer | null = null;
  #playing: { readonly song: Song; readonly startedAt: number; plannedTo: number } | null = null;

  constructor(context: BaseAudioContext) {
    this.#context = context;
    this.#music = context.createGain();
    this.#sound = context.createGain();
    this.#music.connect(context.destination);
    this.#sound.connect(context.destination);
  }

  /** The song that is playing, if any. */
  get song(): Song | null {
    return this.#playing?.song ?? null;
  }

  /** Sets how loud music and sounds are, from 0 to 1. */
  setVolumes(music: number, sound: number): void {
    // Loudness is felt in steps, not in a straight line.
    this.#music.gain.value = music ** 2 * 0.3;
    this.#sound.gain.value = sound ** 2 * 0.4;
  }

  /** Starts a song, or stops the music with null. A song that already plays goes on. */
  play(song: Song | null): void {
    if (song === this.song) {
      return;
    }
    this.#playing = song === null ? null : { song, startedAt: this.#context.currentTime + 0.05, plannedTo: 0 };
    this.update();
  }

  /** Plays a sound effect once, on top of the music. */
  playSound(sound: Song): void {
    const now = this.#context.currentTime;
    for (const cue of cuesBetween(sound, 0, sound.seconds)) {
      this.#plan(cue, now + cue.at, this.#sound);
    }
  }

  /** Plans the notes that are due soon. Call it every frame. */
  update(): void {
    const playing = this.#playing;
    if (playing === null) {
      return;
    }
    const elapsed = this.#context.currentTime - playing.startedAt;
    // After a long break, such as a hidden tab, go on from here and skip the rest.
    const from = Math.max(playing.plannedTo, elapsed - AHEAD);
    const to = elapsed + AHEAD;
    if (to <= from) {
      return;
    }
    for (const cue of cuesBetween(playing.song, from, to)) {
      this.#plan(cue, playing.startedAt + cue.at, this.#music);
    }
    playing.plannedTo = to;
  }

  #plan(cue: Cue, at: number, output: GainNode): void {
    const start = Math.max(at, this.#context.currentTime);
    const end = start + cue.seconds;
    const envelope = this.#context.createGain();
    const { gain } = envelope;
    const isDrum = cue.wave === 'noise';
    gain.setValueAtTime(0, start);
    gain.linearRampToValueAtTime(cue.volume, start + 0.008);
    gain.exponentialRampToValueAtTime(Math.max(0.0001, cue.volume * (isDrum ? 0.02 : 0.45)), isDrum ? start + 0.09 : end);
    gain.linearRampToValueAtTime(0, end + 0.03);
    envelope.connect(output);

    const source = isDrum ? this.#drum(cue, envelope) : this.#tone(cue, envelope);
    source.start(start);
    source.stop(end + 0.04);
  }

  #tone(cue: Cue, output: AudioNode): AudioScheduledSourceNode {
    const tone = this.#context.createOscillator();
    tone.setPeriodicWave(this.#waveOf(cue.wave as Exclude<Wave, 'noise'>));
    tone.frequency.value = cue.pitch;
    tone.connect(output);
    return tone;
  }

  #drum(cue: Cue, output: AudioNode): AudioScheduledSourceNode {
    const hiss = this.#context.createBufferSource();
    hiss.buffer = this.#noiseBuffer();
    hiss.loop = true;
    const filter = this.#context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cue.pitch * 8;
    filter.Q.value = 0.6;
    hiss.connect(filter);
    filter.connect(output);
    return hiss;
  }

  #waveOf(wave: Exclude<Wave, 'noise'>): PeriodicWave {
    const known = this.#waves.get(wave);
    if (known !== undefined) {
      return known;
    }
    const overtones = OVERTONES[wave];
    const made = this.#context.createPeriodicWave(
      new Float32Array(overtones.length),
      Float32Array.from(overtones),
    );
    this.#waves.set(wave, made);
    return made;
  }

  #noiseBuffer(): AudioBuffer {
    if (this.#noise === null) {
      const { sampleRate } = this.#context;
      this.#noise = this.#context.createBuffer(1, sampleRate * NOISE_SECONDS, sampleRate);
      const samples = this.#noise.getChannelData(0);
      let value = 1;
      for (let index = 0; index < samples.length; index += 1) {
        value = (Math.imul(value, 48271) >>> 0) % 0x7fffffff;
        samples[index] = (value / 0x7fffffff) * 2 - 1;
      }
    }
    return this.#noise;
  }
}
