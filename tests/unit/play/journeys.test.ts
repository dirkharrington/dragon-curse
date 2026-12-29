import { describe, expect, it } from 'vitest';

import { buildContent } from '../../../tools/content/build';
import { journeyTable, levelTable } from '../../../tools/docs/balance';
import { middles, play, ranges, type Journey } from '../../../tools/play/journeys';

const note = {
  ...{ level: 5, gold: 70, battles: 9, defeats: 1, rounds: 40, plainRounds: 10 },
  ...{ earned: 300, spent: 230, seconds: 600 },
};

const story = { route: 'story', difficulty: 'normal' } as const;

describe('play', () => {
  it('only knows the routes there are', () => {
    expect(() => play(buildContent(), 'nowhere', 1)).toThrow('no route "nowhere"');
  });
});

describe('middles', () => {
  it('takes every count from the middle of all games on a route', () => {
    const journeys = [3, 9, 4].map(
      (level, seed): Journey => ({ ...story, seed, chapters: [{ ...note, level, defeats: seed }] }),
    );
    const other: Journey = { ...story, route: 'secrets', seed: 1, chapters: [note] };
    expect(middles([other, ...journeys])).toEqual([
      { route: 'The story and nothing else', chapters: [{ ...note, level: 4, defeats: 1 }] },
      { route: 'Every secret and every chest', chapters: [note] },
    ]);
    expect(middles([]).flatMap(({ chapters }) => chapters)).toEqual([]);
  });
});

describe('ranges', () => {
  it('goes from the least of all games on a route to the most', () => {
    const journeys = [3, 9, 4].map(
      (level, seed): Journey => ({ ...story, seed, chapters: [note, { ...note, level, defeats: seed }] }),
    );
    const [plot, secrets] = ranges(journeys);
    expect(plot?.map(({ least }) => least)).toEqual([note, { ...note, level: 3, defeats: 0 }]);
    expect(plot?.map(({ most }) => most)).toEqual([note, { ...note, level: 9, defeats: 2 }]);
    expect(secrets).toEqual([]);
  });
});

describe('levelTable', () => {
  it('has a line for every level on which somebody has played, from beginning to end', () => {
    const journeys = [
      { ...story, seed: 1, chapters: [note, { ...note, level: 9, seconds: 6600, defeats: 2 }] },
      { ...story, seed: 1, difficulty: 'hard', chapters: [{ ...note, defeats: 4 }] },
      { ...story, seed: 2, difficulty: 'hard', chapters: [{ ...note, defeats: 7 }] },
      { ...story, seed: 3, difficulty: 'easy', chapters: [] },
    ] as const;
    const lines = levelTable(journeys).split('\n').slice(2);
    expect(lines).toEqual([
      '| The story and nothing else | Easy | 1 | 0.0 | 0 | 0 | 1 |',
      '| The story and nothing else | Normal | 1 | 2.0 | 18 | 3 | 9 |',
      '| The story and nothing else | Hard | 2 | 0.2 | 9 | 7 (4 to 7) | 5 |',
    ]);
  });
});

describe('journeyTable', () => {
  it('is only about Normal', () => {
    const journeys = [
      { ...story, seed: 1, chapters: [note] },
      { ...story, seed: 1, difficulty: 'easy', chapters: [{ ...note, defeats: 0 }] },
    ] as const;
    expect(journeyTable(journeys)).toContain('| The story and nothing else | 1 | 5 | 10 | 9 | 1 | 25% |');
  });

  it('has a line for every chapter', () => {
    const quiet = { ...note, rounds: 0, plainRounds: 0 };
    const page = journeyTable([{ ...story, seed: 1, chapters: [note, quiet] }]);
    expect(page).toContain('| The story and nothing else | 1 | 5 | 10 | 9 | 1 | 25% | 300 | 230 | 70 |');
    expect(page).toContain('| The story and nothing else | 2 | 5 | 10 | 9 | 1 | 0% |');
  });

  it('says how far the games are apart, where they are', () => {
    const journeys = [600, 900, 1200].map(
      (seconds, seed): Journey => ({ ...story, seed, chapters: [{ ...note, seconds, defeats: seed }] }),
    );
    expect(journeyTable(journeys)).toContain(
      '| The story and nothing else | 1 | 5 | 15 (10 to 20) | 9 | 1 (0 to 2) | 25% |',
    );
  });
});
