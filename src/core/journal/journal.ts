import { meets, type Condition, type Flags } from '../state/conditions';

/** Something to say as soon as the story allows it. */
export interface Note {
  readonly when: readonly Condition[];
  readonly text: string;
}

/** What to do next, and where. */
export interface QuestNote extends Note {
  /** The part of the world in which it goes on. */
  readonly region: string;
}

/** Something people ask of the hero. */
export interface Quest {
  readonly id: string;
  readonly name: string;
  /** Who asked for it. */
  readonly from: string;
  /** What to do next. The last one that fits counts, and the quest is known from the first one on. */
  readonly notes: readonly QuestNote[];
  /** What ends it. */
  readonly done: readonly Condition[];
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

/** A fight that can be fought once more after the story, and the mark that it leaves. */
export interface Rematch {
  readonly id: string;
  readonly name: string;
  /** What is different this time. */
  readonly about: string;
  /** What to say about it while it cannot be fought yet. The last one that fits counts. */
  readonly clues: readonly Note[];
  /** The enemy, unless it is about more than one. */
  readonly enemyId: string | null;
  /** What has to have happened before it can be fought. */
  readonly open: readonly Condition[];
  /** The story flag that is set for good when it has been won. */
  readonly won: string;
}

const lastThatFits = <T extends Note>(flags: Flags, notes: readonly T[]): T | undefined =>
  notes.findLast(({ when }) => meets(flags, when));

/** The last note that fits, or null if there is none yet. */
export function lastNote(flags: Flags, notes: readonly Note[]): string | null {
  return lastThatFits(flags, notes)?.text ?? null;
}

/** A quest as the journal shows it. */
export interface QuestEntry {
  readonly quest: Quest;
  readonly isDone: boolean;
  readonly note: string;
  /** Where it goes on, or where it ended. */
  readonly region: string;
}

/** The quests the party has heard of: first the open ones, then those that are done. */
export function knownQuests(flags: Flags, quests: readonly Quest[]): readonly QuestEntry[] {
  const entries = quests.flatMap((quest): QuestEntry[] => {
    const note = lastThatFits(flags, quest.notes);
    return note === undefined
      ? []
      : [{ quest, isDone: meets(flags, quest.done), note: note.text, region: note.region }];
  });
  return [...entries.filter(({ isDone }) => !isDone), ...entries.filter(({ isDone }) => isDone)];
}

/** How many of the secrets have been found. */
export function countFound(flags: Flags, secrets: readonly Secret[]): number {
  return secrets.filter(({ found }) => flags[found] === true).length;
}
