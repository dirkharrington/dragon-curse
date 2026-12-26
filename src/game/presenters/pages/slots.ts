import type { GameContent } from '../../../content/types';
import { summarise, type Save } from '../../../core/save/save';
import { AUTOSAVE, fromTransfer, SLOTS, toTransfer, type SaveSlots, type Slot } from '../saves';
import type { Session } from '../session';
import { Page, sound, type Fact, type PageRow, type PageSignal, type SideView } from './page';

const LABELS: Readonly<Record<Slot, string>> = {
  'save-1': 'Slot 1',
  'save-2': 'Slot 2',
  'save-3': 'Slot 3',
  autosave: 'Autosave',
};

const WHY = {
  damaged: 'This save is damaged and cannot be read.',
  newer: 'This save comes from a newer version of the game.',
} as const;

const isSlot = (id: string): id is Slot => Object.hasOwn(LABELS, id);

const MINUTE = 60;

/** A time in hours and minutes, such as 1:07. */
export function clockTime(seconds: number): string {
  const minutes = Math.floor(seconds / MINUTE);
  return `${Math.floor(minutes / MINUTE)}:${String(minutes % MINUTE).padStart(2, '0')}`;
}

/** What saving and loading have in common: the slots, and what is in them. */
abstract class SlotsPage extends Page {
  constructor(
    protected readonly content: GameContent,
    protected readonly slots: SaveSlots,
    /** Writes a moment the way the player's device does. */
    private readonly formatDate: (savedAt: number) => string,
  ) {
    super();
  }

  /** What a line that is not a slot shows at the side. */
  protected abstract otherFacts(): readonly Fact[];

  protected side(row: PageRow | null): SideView {
    const { id, label, value = '' } = row as PageRow;
    if (!isSlot(id)) {
      return { kind: 'facts', title: label, facts: this.otherFacts() };
    }
    const reading = this.slots.read(id);
    const facts = reading?.isOk === true ? this.factsOf(reading.save) : [{ label: value, value: '' }];
    return { kind: 'facts', title: label, facts };
  }

  /** What is worth knowing about a save. */
  protected factsOf(save: Save): readonly Fact[] {
    const { chapter, level, place, seconds } = summarise(this.content, save);
    return [
      { label: 'Chapter', value: String(chapter) },
      { label: 'Level', value: String(level) },
      { label: 'Place', value: place },
      { label: 'Time played', value: clockTime(seconds) },
      { label: 'Saved', value: this.formatDate(save.savedAt) },
    ];
  }

  /** A line for a slot, with a word for what is in it. */
  protected slotRow(slot: Slot, detail: string): PageRow {
    const reading = this.slots.read(slot);
    const label = LABELS[slot];
    if (reading === null) {
      return { id: slot, label, value: 'Empty', detail };
    }
    if (!reading.isOk) {
      const value = reading.why === 'newer' ? 'Too new' : 'Damaged';
      return { id: slot, label, value, detail: `${WHY[reading.why]} ${detail}` };
    }
    const { level } = summarise(this.content, reading.save);
    return { id: slot, label, value: `Level ${level}`, detail };
  }
}

/** Writes the game into a slot, or hands it over as text. */
export class SavePage extends SlotsPage {
  protected readonly title = 'Save';

  constructor(
    private readonly session: Session,
    slots: SaveSlots,
    formatDate: (savedAt: number) => string,
    private readonly now: () => number,
  ) {
    super(session.content, slots, formatDate);
  }

  protected rows(): readonly PageRow[] {
    return [
      ...SLOTS.filter((slot) => slot !== AUTOSAVE).map((slot) =>
        this.slotRow(slot, 'Save the game here.'),
      ),
      {
        id: 'export',
        label: 'Export',
        detail: 'Copy this game as text, to keep it safe or play on somewhere else.',
      },
    ];
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (!isSlot(id)) {
      return [sound('confirm'), { type: 'exported', text: toTransfer(this.#save) }];
    }
    if (this.slots.read(id) === null) {
      return this.#write(id);
    }
    this.ask(`Replace what is in ${LABELS[id]}?`, 'Replace', 'Keep it', () => this.#write(id));
    return [sound('confirm')];
  }

  protected otherFacts(): readonly Fact[] {
    // What is handed over is the game as it is now.
    return this.factsOf(this.#save).slice(0, -1);
  }

  get #save(): Save {
    return this.session.toSave(this.now());
  }

  #write(slot: Slot): readonly PageSignal[] {
    this.say(
      this.slots.write(slot, this.#save)
        ? 'Saved.'
        : 'Saved for now, but this browser forgets it when you leave. Export the game to keep it.',
    );
    return [sound('save')];
  }
}

/** Goes on with a saved game, or with one that was handed over as text. */
export class LoadPage extends SlotsPage {
  protected readonly title = 'Load';

  protected rows(): readonly PageRow[] {
    return [
      ...SLOTS.map((slot): PageRow => {
        const reading = this.slots.read(slot);
        const row = this.slotRow(slot, 'Go on from here.');
        if (reading === null) {
          return { ...row, reason: 'There is nothing in this slot.' };
        }
        return reading.isOk ? row : { ...row, reason: WHY[reading.why] };
      }),
      { id: 'import', label: 'Import', detail: 'Go on with a game that was exported as text.' },
    ];
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    const reading = isSlot(id) ? this.slots.read(id) : null;
    return reading?.isOk === true
      ? [sound('confirm'), { type: 'loaded', save: reading.save }]
      : [sound('confirm'), { type: 'importing' }];
  }

  protected otherFacts(): readonly Fact[] {
    return [{ label: 'From a text you have copied', value: '' }];
  }

  /** Goes on with the game in a text that the player has pasted. */
  override receive(text: string): readonly PageSignal[] {
    const reading = fromTransfer(this.content, text);
    if (reading.isOk) {
      return [sound('confirm'), { type: 'loaded', save: reading.save }];
    }
    this.say(
      reading.why === 'newer'
        ? WHY.newer
        : 'That is not a saved game, or a part of it is missing. Copy all of the text and try again.',
    );
    return [sound('bump')];
  }
}
