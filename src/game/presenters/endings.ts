import type { GameContent } from '../../content/types';
import type { Ending } from '../../core/journal/journal';
import type { AwardShelf } from './awards';
import type { SaveSlots } from './saves';

/** What the title screen looks like as long as nothing has changed it. */
const PICTURE = 'title';

/** What the title screen shows of what the player has seen. */
export interface TitleLook {
  /** The name of the picture. */
  readonly picture: string;
  /** How many awards were won and endings seen, from top to bottom. Nothing is said before the first one of each. */
  readonly notes: readonly string[];
}

/** Looks through all saved games, so that a new game does not make the title forget. */
export function titleLook({ endings }: GameContent, slots: SaveSlots, awards: AwardShelf): TitleLook {
  const seen = endings.filter((ending) => slots.hasEver(ending.seen));
  return {
    picture: seen.findLast(({ picture }) => picture !== undefined)?.picture ?? PICTURE,
    notes: [awards.note, seen.length === 0 ? '' : `Endings: ${seen.length} of ${endings.length}`].filter(Boolean),
  };
}

/** The endings that a game has seen. */
export function seenEndings(
  { endings }: GameContent,
  flags: Readonly<Record<string, boolean>>,
): readonly Ending[] {
  return endings.filter(({ seen }) => flags[seen] === true);
}
