import { SECRETS_PLANNED } from '../../../content/secrets';
import type { Enemy } from '../../../core/battle/battle';
import { ELEMENTS, type Element } from '../../../core/battle/effects';
import { countFound, knownQuests, lastNote } from '../../../core/journal/journal';
import { lookup } from '../../../core/state/lookup';
import { seenEndings } from '../endings';
import { STAT_WORDS } from '../party';
import type { Session } from '../session';
import { Page, sound, UNKNOWN, type Fact, type PageRow, type PageSignal, type SideView } from './page';

const ELEMENT_WORDS: Readonly<Record<Element, string>> = {
  fire: 'Fire',
  frost: 'Frost',
  storm: 'Storm',
};

/** A line of the journal, with what stands at the side about it. */
interface Entry {
  readonly row: PageRow;
  readonly facts: readonly Fact[];
}

/** What the party has been asked, has beaten and has found. */
export class JournalPage extends Page {
  protected readonly title = 'Journal';

  constructor(private readonly session: Session) {
    super();
  }

  protected override tabs(): readonly string[] {
    const isOver = seenEndings(this.session.content, this.session.state.flags).length > 0;
    return ['Quests', 'Creatures', 'Secrets', ...(isOver ? ['Endings'] : [])];
  }

  protected override corner(): string {
    const { content, state } = this.session;
    switch (this.tab) {
      case 0: {
        const quests = knownQuests(state.flags, content.quests);
        const done = quests.filter(({ isDone }) => isDone).length;
        return quests.length === 0 ? '' : `${done} of ${quests.length} done`;
      }
      case 1: {
        const enemies = this.#listed;
        return `${enemies.filter((enemy) => this.#timesBeaten(enemy) > 0).length} of ${enemies.length}`;
      }
      case 2:
        return `${countFound(state.flags, content.secrets)} of ${SECRETS_PLANNED}`;
      default:
        return `${seenEndings(content, state.flags).length} of ${content.endings.length}`;
    }
  }

  protected override empty(): string {
    return 'Nobody has asked you for anything yet.';
  }

  protected rows(): readonly PageRow[] {
    return this.#entries.map(({ row }) => row);
  }

  protected side(row: PageRow | null): SideView | null {
    const entry = this.#entries.find((one) => one.row.id === row?.id);
    return entry === undefined
      ? null
      : { kind: 'facts', title: entry.row.label, facts: entry.facts };
  }

  /** There is nothing to do here but read. */
  protected pick(): readonly PageSignal[] {
    return [sound('bump')];
  }

  get #entries(): readonly Entry[] {
    switch (this.tab) {
      case 0:
        return this.#quests();
      case 1:
        return this.#creatures();
      case 2:
        return this.#secrets();
      default:
        return this.#endings();
    }
  }

  #endings(): readonly Entry[] {
    const { content, state } = this.session;
    return content.endings.map(({ id, name, about, clue, seen }) => ({
      row:
        state.flags[seen] === true
          ? { id, label: name, value: 'Seen', detail: about }
          : { id, label: UNKNOWN, detail: clue },
      facts: [],
    }));
  }

  #quests(): readonly Entry[] {
    const { content, state } = this.session;
    return knownQuests(state.flags, content.quests).map(({ quest, isDone, note }) => ({
      row: { id: quest.id, label: quest.name, ...(isDone ? { value: 'Done' } : {}), detail: note },
      facts: [{ label: 'Asked by', value: quest.from }],
    }));
  }

  get #listed(): readonly Enemy[] {
    return Object.values(this.session.content.enemies).filter(({ isListed }) => isListed);
  }

  #creatures(): readonly Entry[] {
    return this.#listed.map((enemy) => {
      const { id, name, about } = enemy;
      const count = this.#timesBeaten(enemy);
      return count === 0
        ? { row: { id, label: UNKNOWN, detail: 'You have not beaten one of these yet.' }, facts: [] }
        : { row: { id, label: name, value: `${count} beaten`, detail: about }, facts: this.#factsOf(enemy) };
    });
  }

  #timesBeaten({ id }: Enemy): number {
    return this.session.state.beaten[id] ?? 0;
  }

  #factsOf({ hp, attack, defence, agility, elements, drop }: Enemy): readonly Fact[] {
    const those = (isOne: (share: number) => boolean): string =>
      ELEMENTS.filter((element) => isOne(elements[element] ?? 1))
        .map((element) => ELEMENT_WORDS[element])
        .join(', ');
    const [weak, strong] = [those((share) => share > 1), those((share) => share < 1)];
    return [
      { label: 'HP', value: String(hp) },
      { label: STAT_WORDS.attack, value: String(attack) },
      { label: STAT_WORDS.defence, value: String(defence) },
      { label: STAT_WORDS.agility, value: String(agility) },
      ...(weak === '' ? [] : [{ label: 'Weak to', value: weak }]),
      ...(strong === '' ? [] : [{ label: 'Resists', value: strong }]),
      ...(drop === null
        ? []
        : [{ label: 'Drops', value: lookup(this.session.content.items, drop.itemId, 'item').name }]),
    ];
  }

  #secrets(): readonly Entry[] {
    const { content, state } = this.session;
    return content.secrets.map(({ id, name, place, about, found, clues }) => {
      const isFound = state.flags[found] === true;
      return {
        row: {
          id,
          label: isFound ? name : UNKNOWN,
          ...(isFound ? { value: 'Found' } : {}),
          detail: isFound ? about : (lastNote(state.flags, clues) ?? 'Nobody has said a word about it.'),
        },
        facts: [{ label: 'Where', value: place }],
      };
    });
  }
}
