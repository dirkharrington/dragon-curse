import type { GameContent } from '../../content/types';
import type { Difficulty } from '../../core/battle/difficulty';
import { lookup } from '../../core/state/lookup';
import type { Position } from '../../core/world/map';
import type { Report } from '../../platform/reports';
import { reminder, type ControlsInfo } from './keyNames';
import { capitalised } from './text';

/** Takes reports of problems from the player, outside of the game's own screen. */
export interface Reporter {
  /**
   * Asks the player what went wrong. Is done when they have sent it or changed their mind.
   *
   * @param facts What the game adds, one thing in each line.
   * @param save A saved game that the player may add, and what is said about it.
   */
  open(facts: readonly string[], save: { readonly label: string; readonly text: string } | null): Promise<void>;
}

/** Where every problem is, and how the address of each one begins. */
export const ISSUES = 'https://github.com/dirkharrington/dragon-curse/issues/';

/**
 * The address of the service that turns reports into issues. As long as it is null,
 * players go on to GitHub themselves. docs/bug-reports.md says how it is set up.
 */
export const REPORT_SERVICE: string | null = null;

/** What the box for reports says. */
export const REPORT_WORDS = {
  title: 'Report a problem',
  notice: 'Everybody can read reports on GitHub, so leave out anything private.',
  account: 'You send it there yourself, with an account of your own.',
  happened: 'What happened?',
  expected: 'What should have happened?',
  along: 'This goes along:',
  send: 'Send',
  sending: 'Sending …',
  form: 'Go on to GitHub',
  copy: 'Copy the saved game',
  close: 'Close',
  empty: 'Say what happened first.',
  byHand: 'The saved game does not fit into the next page by itself. Copy it here, and paste it into the last field there.',
  copied: 'Copied. Paste it into the last field of the next page.',
  notCopied: 'This browser did not allow it. Choose Export under Save instead, and copy the text there.',
  failed: {
    offline: 'There is no connection. Your words stay here, so you can send them later.',
    busy: 'Too many reports came in at once. Try again later, or go on to GitHub with an account of your own.',
    trouble: 'It could not be sent. Try again, or go on to GitHub with an account of your own.',
  },
  thanksTitle: 'Thank you',
  thanks: 'Your report has arrived. On GitHub you can see what becomes of it.',
  see: 'See it on GitHub',
} as const;

/** What the player is told about the saved game that can go along. */
export const SAVE_LABELS = {
  now: 'Add my game as it is now. It shows others exactly what I see, and says nothing about me.',
  newest: 'Add my newest saved game. It shows others exactly what I see, and says nothing about me.',
} as const;

/** What the game knows about a visit. */
export interface Visit {
  readonly version: string;
  /** The browser and the system. */
  readonly browser: string;
  readonly difficulty: Difficulty;
  readonly controls: ControlsInfo;
  /** Where the party is, or null when nobody is playing yet. */
  readonly position: Position | null;
}

/** What goes along with every report, so that nobody has to ask for it. */
export function reportFacts(content: GameContent, visit: Visit): readonly string[] {
  const { version, browser, difficulty, controls, position } = visit;
  let place = 'Title screen';
  if (position !== null) {
    const { mapId, x, y } = position;
    place = `${lookup(content.maps, mapId, 'map').name} (${mapId}, ${x}, ${y})`;
  }
  return [
    `Version: ${version}`,
    `Place: ${place}`,
    `Difficulty: ${capitalised(difficulty)}`,
    ...reminder(controls),
    `Browser: ${browser}`,
  ];
}

/** GitHub refuses addresses that are longer than about 8000 letters. */
const LONGEST_ADDRESS = 7000;
const TITLE = 70;

const shortened = (text: string, most: number): string => {
  const letters = Array.from(text);
  return letters.length > most ? `${letters.slice(0, most).join('').trim()} …` : text;
};

/**
 * The address of GitHub's own form with the report in it, which is
 * `.github/ISSUE_TEMPLATE/problem.yml`. A saved game is too long for that.
 */
export function formAddress({ happened, expected, facts }: Report): string {
  const [first = ''] = happened.trim().split('\n');
  const write = (most: number): string => {
    const query = new URLSearchParams({
      template: 'problem.yml',
      title: shortened(first, TITLE),
      happened: shortened(happened.trim(), most),
      expected: shortened(expected.trim(), most),
      about: facts.join('\n'),
    });
    return `${ISSUES}new?${query.toString()}`;
  };
  // Letters that are not English take up to twelve times as much room as they seem to.
  let most = Math.max(happened.length, expected.length);
  let address = write(most);
  while (address.length > LONGEST_ADDRESS && most > TITLE) {
    most = Math.floor(most * 0.9);
    address = write(most);
  }
  return address;
}
