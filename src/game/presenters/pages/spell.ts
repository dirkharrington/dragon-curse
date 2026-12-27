import type { Spelling } from '../../../core/script/spelling';
import { openSpelling } from '../../../core/script/spelling';
import { lookup } from '../../../core/state/lookup';
import type { Session } from '../session';
import { Page, sound, type PageRow, type PageSignal, type PlacedLetter, type SideView } from './page';

/** A letter with the note that it sounds. */
interface Letter extends PlacedLetter {
  readonly id: string;
  readonly soundId: string;
}

const SAY = 'say';
const BACK = 'back';

/** How a letter sounds, from low to high, for everybody who cannot hear it. */
const HEIGHTS = ['lowest', 'low', 'middle', 'high', 'highest'] as const;

const heightWord = (height: number): string => HEIGHTS[Math.round(height * (HEIGHTS.length - 1))] as string;

/**
 * Putting a name together from its letters. Every letter sounds a note, so that
 * those who know the tune can hear the name. A mistake costs nothing.
 */
export class SpellPage extends Page {
  protected readonly title = 'A name';
  readonly #spelling: Spelling;
  /** The letters in the order of the alphabet, which says nothing about the name. */
  readonly #letters: readonly Letter[];
  #placed: readonly Letter[] = [];
  #mistakes = 0;

  constructor(private readonly session: Session) {
    super();
    const { content, state } = session;
    const spelling = openSpelling(content, state);
    if (spelling === null) {
      throw new Error('There is nothing to spell right now');
    }
    const pitches = spelling.notes.map(
      (soundId) => lookup(content.sounds, soundId, 'sound').voices[0]?.notes[0]?.pitch ?? 0,
    );
    const steps = [...new Set(pitches)].sort((a, b) => a - b);
    this.#spelling = spelling;
    this.#letters = [...spelling.word]
      .map((letter, index): Letter => ({
        id: `${letter}-${index}`,
        letter,
        soundId: spelling.notes[index] as string,
        height: steps.indexOf(pitches[index] as number) / Math.max(1, steps.length - 1),
      }))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  /** The letter under the cursor sounds its note. */
  override get cursorSound(): string {
    const id = this.view.list?.selected.id;
    return this.#letters.find((letter) => letter.id === id)?.soundId ?? super.cursorSound;
  }

  protected rows(): readonly PageRow[] {
    // Every mistake brings a clearer hint, until the last one says it all.
    const { hints } = this.#spelling;
    const detail = hints[Math.min(this.#mistakes, hints.length - 1)] as string;
    const left = this.#letters.filter((letter) => !this.#placed.includes(letter));
    return [
      ...left.map(({ id, letter, height }) => ({ id, label: letter, value: heightWord(height), detail })),
      ...(left.length === 0 ? [{ id: SAY, label: 'Say it', detail }] : []),
      ...(this.#placed.length === 0 ? [] : [{ id: BACK, label: 'Take one back', detail }]),
    ];
  }

  protected side(): SideView {
    return {
      kind: 'word',
      title: 'So far',
      places: this.#letters.map((_, index) => this.#placed[index] ?? null),
    };
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (id === BACK) {
      return this.back();
    }
    if (id === SAY) {
      return this.#say();
    }
    const letter = this.#letters.find((one) => one.id === id) as Letter;
    this.#placed = [...this.#placed, letter];
    if (this.#placed.length === this.#letters.length) {
      // What was a list of letters is now a question of saying it or not.
      this.startOver();
    }
    return [sound(letter.soundId)];
  }

  /** There is no way out but the name. Until then, going back takes the last letter away. */
  protected override back(): readonly PageSignal[] {
    if (this.#placed.length === 0) {
      return [sound('bump')];
    }
    this.#placed = this.#placed.slice(0, -1);
    return [sound('cancel')];
  }

  #say(): readonly PageSignal[] {
    const word = this.#placed.map(({ letter }) => letter).join('');
    const events = this.session.do({ type: 'spell', word });
    if (events.some((event) => event.type === 'spelled' && event.isRight)) {
      return [{ type: 'closed', events }];
    }
    this.#mistakes += 1;
    this.#placed = [];
    this.startOver();
    return [sound('bump')];
  }
}
