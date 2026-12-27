import { meets, type Condition, type Flags } from '../state/conditions';

/** Something to say as soon as the story allows it. */
export interface Note {
  readonly when: readonly Condition[];
  readonly text: string;
}

/** Something people ask of the hero. */
export interface Quest {
  readonly id: string;
  readonly name: string;
  /** Who asked for it. */
  readonly from: string;
  /** What to do next. The last one that fits counts, and the quest is known from the first one on. */
  readonly notes: readonly Note[];
  /** What ends it, or null while its end has not been written yet. */
  readonly done: readonly Condition[] | null;
}

/** Something hidden. */
export interface Secret {
  readonly id: string;
  readonly name: string;
  readonly place: string;
  /** What it was, once it is found. */
  readonly about: string;
  /** The story flag that is set when it is found. */
  readonly found: string;
  /** What people or books say about it. The last one that was heard counts. */
  readonly clues: readonly Note[];
}

/** One of the ways in which the story can end. */
export interface Ending {
  readonly id: string;
  readonly name: string;
  /** What happened, once it has been seen. */
  readonly about: string;
  /** What to say about it while only the other one has been seen. */
  readonly clue: string;
  /** The story flag that is set for good when it has been seen. */
  readonly seen: string;
  /** The story flag that is set from its last battle until the credits are over. */
  readonly now: string;
  /** What the title screen looks like once it has been seen, if it changes. */
  readonly picture?: string;
}

/** The last note that fits, or null if there is none yet. */
export function lastNote(flags: Flags, notes: readonly Note[]): string | null {
  return notes.findLast(({ when }) => meets(flags, when))?.text ?? null;
}

/** A quest as the journal shows it. */
export interface QuestEntry {
  readonly quest: Quest;
  readonly isDone: boolean;
  readonly note: string;
}

/** The quests the party has heard of: first the open ones, then those that are done. */
export function knownQuests(flags: Flags, quests: readonly Quest[]): readonly QuestEntry[] {
  const entries = quests.flatMap((quest): QuestEntry[] => {
    const note = lastNote(flags, quest.notes);
    return note === null ? [] : [{ quest, isDone: quest.done !== null && meets(flags, quest.done), note }];
  });
  return [...entries.filter(({ isDone }) => !isDone), ...entries.filter(({ isDone }) => isDone)];
}

/** How many of the secrets have been found. */
export function countFound(flags: Flags, secrets: readonly Secret[]): number {
  return secrets.filter(({ found }) => flags[found] === true).length;
}
