import type { Song } from '../../core/music/song';
import { Synth } from './synth';

/**
 * Turns the sound on. Browsers only allow that after a key press or a tap, so
 * everything before then is remembered: the right song starts once they do.
 */
export class Speakers {
  readonly #makeContext: () => AudioContext;
  #device: { readonly context: AudioContext; readonly synth: Synth } | null = null;
  #song: Song | null = null;
  #volumes: readonly [music: number, sound: number] = [1, 1];

  constructor(makeContext: () => AudioContext) {
    this.#makeContext = makeContext;
  }

  /** Whether sound has been turned on. */
  get isOn(): boolean {
    return this.#device !== null;
  }

  /** Call from a key press or a tap. Does nothing where there is no sound. */
  turnOn(): void {
    if (this.#device === null) {
      try {
        const context = this.#makeContext();
        this.#device = { context, synth: new Synth(context) };
      } catch {
        return;
      }
      this.#device.synth.setVolumes(...this.#volumes);
      this.#device.synth.play(this.#song);
    }
    const { context } = this.#device;
    // An iPhone says neither suspended nor running after a telephone call.
    if (context.state !== 'running') {
      context.resume().catch(() => {
        // The next key press tries again.
      });
    }
  }

  /** Sets how loud music and sounds are, from 0 to 1. */
  setVolumes(music: number, sound: number): void {
    this.#volumes = [music, sound];
    this.#device?.synth.setVolumes(music, sound);
  }

  /** Changes the music, or stops it with null. */
  playMusic(song: Song | null): void {
    this.#song = song;
    this.#device?.synth.play(song);
  }

  /** Plays a sound effect. */
  playSound(sound: Song): void {
    this.#device?.synth.playSound(sound);
  }

  /** Call every frame to keep the music going. */
  update(): void {
    this.#device?.synth.update();
  }
}
