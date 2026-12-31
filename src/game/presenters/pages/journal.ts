import { SECRETS_PLANNED } from '../../../content/secrets';
import { progressOf } from '../../../core/awards/awards';
import type { Enemy } from '../../../core/battle/battle';
import { countFound, knownQuests, lastNote } from '../../../core/journal/journal';
import { meets } from '../../../core/state/conditions';
import { lookup } from '../../../core/state/lookup';
import { openPicture, wonPicture } from '../awards';
import { elementsOf } from '../creatures';
import { seenEndings } from '../endings';
import { STAT_WORDS } from '../party';
import type { Session } from '../session';
import { capitalised } from '../text';
import {
  Page,
  sound,
  UNKNOWN,
  type Fact,
  type FramedPicture,
  type PageRow,
  type PageSignal,
  type SideView,
} from './page';

/** A line of the journal, with what stands at the side about it. */
interface Entry {
  readonly row: PageRow;
  readonly picture?: FramedPicture;
  readonly facts: readonly Fact[];
}

/** One of the lists in it. */
interface Tab {
  readonly name: string;
  /** How far the party has come with it. */
  readonly corner: string;
  readonly entries: () => readonly Entry[];
}

/** What the party has been asked, has beaten and has found. */
export class JournalPage extends Page {
  protected readonly title = 'Journal';

  constructor(private readonly session: Session) {
    super();
  }

  protected override tabs(): readonly string[] {
    return this.#tabs.map(({ name }) => name);
  }

  protected override corner(): string {
    return this.#open.corner;
  }

  protected override empty(): string {
    return 'Nobody has asked you for anything yet.';
  }

  protected rows(): readonly PageRow[] {
    return this.#entries.map(({ row }) => row);
  }

  protected side(row: PageRow | null): SideView | null {
    const entry = this.#entries.find((one) => one.row.id === row?.id);
    if (entry === undefined) {
      return null;
    }
    const { row: { label }, picture, facts } = entry;
    return { kind: 'facts', title: label, ...(picture && { picture }), facts };
  }

  /** There is nothing to do here but read. */
  protected pick(): readonly PageSignal[] {
    return [sound('bump')];
  }

  get #entries(): readonly Entry[] {
    return this.#open.entries();
  }

  get #open(): Tab {
    return this.#tabs[this.tab] as Tab;
  }

  /** What there is to read, from left to right. The last two only make sense to somebody who has seen an ending. */
  get #tabs(): readonly Tab[] {
    const { content, state, awards } = this.session;
    const { flags } = state;
    const quests = knownQuests(flags, content.quests);
    const enemies = this.#listed;
    const beaten = enemies.filter((enemy) => this.#timesBeaten(enemy) > 0);
    const seen = seenEndings(content, flags);
    const won = content.rematches.filter((rematch) => flags[rematch.won] === true);
    return [
      {
        name: 'Quests',
        corner: quests.length === 0 ? '' : `${quests.filter(({ isDone }) => isDone).length} of ${quests.length} done`,
        entries: () => this.#quests(),
      },
      { name: 'Creatures', corner: `${beaten.length} of ${enemies.length}`, entries: () => this.#creatures() },
      {
        name: 'Secrets',
        corner: `${countFound(flags, content.secrets)} of ${SECRETS_PLANNED}`,
        entries: () => this.#secrets(),
      },
      { name: 'Awards', corner: `${awards.won.length} of ${content.awards.length}`, entries: () => this.#awards() },
      ...(seen.length === 0
        ? []
        : [
            { name: 'Endings', corner: `${seen.length} of ${content.endings.length}`, entries: () => this.#endings() },
            {
              name: 'Rematches',
              corner: `${won.length} of ${content.rematches.length}`,
              entries: () => this.#rematches(),
            },
          ]),
    ];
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

  #rematches(): readonly Entry[] {
    const { content, state } = this.session;
    return content.rematches.map(({ id, name, about, clues, enemyId, open, won }) => {
      if (!meets(state.flags, open)) {
        return { row: { id, label: UNKNOWN, detail: lastNote(state.flags, clues) as string }, facts: [] };
      }
      const isWon = state.flags[won] === true;
      return {
        row: { id, label: name, ...(isWon ? { value: 'Won' } : {}), detail: about },
        facts: isWon && enemyId !== null ? this.#factsOf(lookup(content.enemies, enemyId, 'enemy')) : [],
      };
    });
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

  #factsOf(enemy: Enemy): readonly Fact[] {
    const { hp, attack, defence, agility, drop } = enemy;
    const { weak, strong } = elementsOf(enemy);
    return [
      { label: 'HP', value: String(hp) },
      { label: STAT_WORDS.attack, value: String(attack) },
      { label: STAT_WORDS.defence, value: String(defence) },
      { label: STAT_WORDS.agility, value: String(agility) },
      ...(weak.length === 0 ? [] : [{ label: 'Weak to', value: weak.map(capitalised).join(', ') }]),
      ...(strong.length === 0 ? [] : [{ label: 'Resists', value: strong.map(capitalised).join(', ') }]),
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

  /** They belong to the player, so some of them may have been won in another game. */
  #awards(): readonly Entry[] {
    const { content, state, awards } = this.session;
    return content.awards.map((award) => {
      const { id, name, kind, task, about, hint, proof } = award;
      const kindFact = { label: 'Kind', value: capitalised(kind) };
      if (awards.has(id)) {
        return {
          row: { id, label: name, value: 'Won', detail: `${task} ${about}` },
          picture: wonPicture(award),
          facts: [kindFact],
        };
      }
      const picture = openPicture(award);
      if (hint !== undefined) {
        return { row: { id, label: UNKNOWN, detail: hint }, picture, facts: [] };
      }
      const { have, want } = progressOf(content, state, proof);
      return {
        row: { id, label: name, detail: task },
        picture,
        facts: [kindFact, ...(want > 1 ? [{ label: 'So far', value: `${have} of ${want}` }] : [])],
      };
    });
  }
}
