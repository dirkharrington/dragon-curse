import type { GameContent } from '../../content/types';
import { provenBy, type Award } from '../../core/awards/awards';
import type { FeatId } from '../../core/awards/feats';
import type { Save } from '../../core/save/save';
import type { GameState } from '../../core/state/state';
import type { FramedPicture } from './pages/page';
import type { TextStore } from './saves';
import { listed } from './text';

const STORE_NAME = 'awards';
/** Those that no sign has told about yet. */
const UNTOLD_NAME = 'awards-untold';
/** How much of its time somebody needs to read a sign. */
const READ = 0.5;
/** With more than this at once, nobody wants to see them one after the other. */
const MOST_SIGNS = 3;

/** What tells the player that something was won. */
export interface AwardSign {
  /** What was won: one, or several that share a big sign. */
  readonly awards: readonly Award[];
  /** Whether it fills the screen until somebody closes it. */
  readonly isGrand: boolean;
  /** The name of the only one, or how many there are. */
  readonly name: string;
  readonly about: string;
  /** What to tell people who cannot see it. */
  readonly words: string;
  /** How many the player has by now. */
  readonly total: string;
}

/** What an award looks like once it is won. */
export const wonPicture = ({ id, kind }: Award): FramedPicture => ({
  pictureId: `award/${id}`,
  frameId: `award/frame-${kind}`,
  isShape: false,
});

/** Before that there is only a shape in a plain frame. */
export const openPicture = ({ id }: Award): FramedPicture => ({
  pictureId: `award/${id}`,
  frameId: 'award/frame-none',
  isShape: true,
});

const signFor = (awards: readonly Award[], total: string): AwardSign => {
  const [first] = awards;
  if (first !== undefined && awards.length === 1) {
    const { name, about, isGrand = false } = first;
    return { awards, isGrand, name, about, words: `Award: ${name}${isGrand ? `. ${about}` : ''}`, total };
  }
  const name = `${awards.length} awards`;
  const about = awards.length > MOST_SIGNS ? 'The Journal has the list.' : listed(awards.map((award) => award.name));
  return { awards, isGrand: true, name, about, words: `${name}. ${about}`, total };
};

/** The names in a list that may have been written by anybody. */
const namesIn = (list: unknown): readonly string[] =>
  Array.isArray(list) ? list.filter((entry): entry is string => typeof entry === 'string') : [];

const readNames = (text: string | null): readonly string[] => {
  try {
    return namesIn(JSON.parse(text ?? '[]'));
  } catch {
    return [];
  }
};

/** Remembers nothing beyond this visit. */
const NOWHERE: TextStore = { read: () => null, write: () => false };

/**
 * The awards of the player. They belong to no single game, so a new game does not take
 * them away. Whatever is won is kept at once, also when nobody saves.
 */
export class AwardShelf {
  /** Names of a later version are kept as well, but never shown. */
  readonly #names: Set<string>;
  #news: readonly Award[] = [];

  constructor(
    private readonly content: Pick<GameContent, 'awards' | 'enemies' | 'quests' | 'secrets'>,
    private readonly store: TextStore = NOWHERE,
  ) {
    this.#names = new Set(this.#read(STORE_NAME));
    const untold = this.#read(UNTOLD_NAME);
    this.#news = content.awards.filter(({ id }) => this.#names.has(id) && untold.includes(id));
  }

  /** The IDs of those that were won, in the order of the journal. */
  get won(): readonly string[] {
    return this.content.awards.map(({ id }) => id).filter((id) => this.#names.has(id));
  }

  /** How many there are of all, or nothing before the first one. */
  get note(): string {
    return this.won.length === 0 ? '' : `Awards: ${this.#total}`;
  }

  get #total(): string {
    return `${this.won.length} of ${this.content.awards.length}`;
  }

  /** Whether an award was won. */
  has(id: string): boolean {
    return this.#names.has(id);
  }

  /** Counts what a saved game proves, and what it has brought along from another device. */
  add({ state, awards }: Save): void {
    const brought = new Set(namesIn(awards));
    this.#win(state, ({ id }) => brought.has(id));
  }

  /** Counts what a game proves now, and the feats that somebody has just seen. */
  see(state: GameState, feats: readonly FeatId[]): void {
    this.#win(state, ({ proof }) => proof.type === 'feat' && feats.includes(proof.feat));
  }

  /** Whether there is something to tell the player about. */
  get hasNews(): boolean {
    return this.#news.length > 0;
  }

  /**
   * The next thing to tell the player about, or null when there is nothing. It stays the next
   * one until it was shown. Whatever would come together with something big shares its sign.
   */
  nextSign(): AwardSign | null {
    const isShared = this.#news.length > MOST_SIGNS || this.#news.some(({ isGrand }) => isGrand);
    return this.hasNews ? signFor(isShared ? this.#news : this.#news.slice(0, 1), this.#total) : null;
  }

  /**
   * Says how long a sign has been there. It counts as told if somebody could read it, and
   * comes again if not, on the next visit if need be.
   *
   * @param share How much of its time it was there, from 0 to 1.
   * @returns Whether it was told.
   */
  wasShown({ awards }: AwardSign, share: number): boolean {
    if (share < READ) {
      return false;
    }
    this.#news = this.#news.filter((award) => !awards.includes(award));
    const told = new Set(awards.map(({ id }) => id));
    this.#keep(UNTOLD_NAME, this.#read(UNTOLD_NAME).filter((id) => !told.has(id)));
    return true;
  }

  #read(name: string): readonly string[] {
    return readNames(this.store.read(name));
  }

  #keep(name: string, ids: Iterable<string>): void {
    this.store.write(name, JSON.stringify([...ids]));
  }

  #win(state: GameState, isWon: (award: Award) => boolean): void {
    const open = this.content.awards.filter(({ id }) => !this.#names.has(id));
    const proven = new Set(provenBy(this.content, state, open));
    const news = open.filter((award) => proven.has(award) || isWon(award));
    if (news.length === 0) {
      return;
    }
    // Another window may have won something since, and may be gone before it could say so.
    const others = this.#read(STORE_NAME).filter((id) => !this.#names.has(id));
    const untold = this.#read(UNTOLD_NAME);
    const missed = open.filter((award) => !news.includes(award) && others.includes(award.id) && untold.includes(award.id));
    for (const id of [...others, ...news.map((award) => award.id)]) {
      this.#names.add(id);
    }
    this.#news = [...this.#news, ...missed, ...news];
    this.#keep(STORE_NAME, this.#names);
    this.#keep(UNTOLD_NAME, new Set([...untold, ...news.map((award) => award.id)]));
  }
}
