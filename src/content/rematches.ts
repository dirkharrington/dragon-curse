import type { Note, Rematch } from '../core/journal/journal';
import { PLATES } from './props';
import { SECOND_ENEMIES } from './secondEdition';

/** Whom one can go through the whole story without ever meeting, and what says that somebody has. */
const MET: Readonly<Record<string, string>> = {
  'tallow-ghost': 'beat-tallow',
  una: 'beat-una',
  nameless: 'beat-nameless',
};

const isSet = (flag: string): { readonly flag: string; readonly isSet: true } => ({ flag, isSet: true });

/** Whether somebody has been in the book. Until then, the journal only says where it is. */
const HAS_READ = isSet('read-again');

const clues = (text: string): readonly Note[] => [
  { when: [], text: 'A book is lying open in the Study, right next to the shrine. It has not been there before.' },
  { when: [HAS_READ], text },
];

/** What is won in the second edition, page by page, and last of all from cover to cover. */
export const REMATCHES: readonly Rematch[] = [
  ...PLATES.map((plate): Rematch => {
    const { id, name, about } = SECOND_ENEMIES.find((enemy) => enemy.id === `${plate}-again`) as (typeof SECOND_ENEMIES)[number];
    const met = MET[plate];
    return {
      id: plate,
      name,
      about,
      clues: clues('There is an empty frame in the book. Somebody has written "To follow" in it.'),
      enemyId: id,
      open: [HAS_READ, ...(met === undefined ? [] : [isSet(met)])],
      won: `mark-${plate}`,
    };
  }),
  {
    id: 'everybody',
    name: 'From Cover to Cover',
    about: 'All thirteen, one after the other, and no rest in between. Abridged, he says.',
    clues: clues('The last page is stuck to the cover. It wants the others to be finished first.'),
    enemyId: null,
    open: [HAS_READ, ...PLATES.map((plate) => isSet(`mark-${plate}`))],
    won: 'mark-everybody',
  },
];
