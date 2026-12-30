import { readFileSync } from 'node:fs';

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { LABEL } from '../../../service/reports';
import { formAddress, ISSUES, reportFacts, type Visit } from '../../../src/game/presenters/report';
import { assign, USUAL } from '../../../src/platform/input/keys';
import type { Report } from '../../../src/platform/reports';
import { MOST_WORDS } from '../../../src/platform/reports';
import { makeContent } from '../../helpers/world';

const content = makeContent();
const [mapId = ''] = Object.keys(content.maps);

const VISIT: Visit = {
  version: '1.4.0',
  browser: 'Safari 18 on iOS',
  difficulty: 'normal',
  controls: { chosen: USUAL, letters: new Map(), hasUnknownPad: false },
  position: null,
};

const REPORT: Report = {
  happened: '\nThe goose followed me into the well.\nIt would not leave & said "honk".\n',
  expected: '',
  facts: ['Version: 1.4.0', 'Browser: Safari 18 on iOS'],
  save: null,
};

const readBack = (address: string): Record<string, string> => {
  expect(address.startsWith(`${ISSUES}new?`)).toBe(true);
  return Object.fromEntries(new URL(address).searchParams);
};

describe('what goes along with a report', () => {
  it('is short when nobody is playing yet and nothing is unusual', () => {
    expect(reportFacts(content, VISIT)).toEqual([
      'Version: 1.4.0',
      'Place: Title screen',
      'Difficulty: Normal',
      'Browser: Safari 18 on iOS',
    ]);
  });

  it('says where the party is, and which keys are not the usual ones', () => {
    const chosen = { ...USUAL, keyboard: assign(USUAL.keyboard, 'confirm', 'KeyJ') };
    const facts = reportFacts(content, {
      ...VISIT,
      difficulty: 'hard',
      controls: { ...VISIT.controls, chosen },
      position: { mapId, x: 4, y: 5, facing: 'up' },
    });
    expect(facts.slice(1, 4)).toEqual([
      `Place: ${content.maps[mapId]?.name ?? ''} (${mapId}, 4, 5)`,
      'Difficulty: Hard',
      'Keyboard: OK is J.',
    ]);
  });
});

describe("the address of GitHub's own form", () => {
  it('has the whole report in it, and its first line as the title', () => {
    expect(readBack(formAddress(REPORT))).toEqual({
      template: 'problem.yml',
      title: 'The goose followed me into the well.',
      happened: 'The goose followed me into the well.\nIt would not leave & said "honk".',
      expected: '',
      about: 'Version: 1.4.0\nBrowser: Safari 18 on iOS',
    });
  });

  it('names only what is in the form', () => {
    const form = parse(readFileSync('.github/ISSUE_TEMPLATE/problem.yml', 'utf8')) as {
      labels: string[];
      body: { type: string; id?: string }[];
    };
    const names = form.body.flatMap(({ id }) => id ?? []);
    expect(names).toEqual(['happened', 'expected', 'about', 'save']);
    const { template: _template, title: _title, ...fields } = readBack(formAddress(REPORT));
    expect(Object.keys(fields)).toEqual(names.slice(0, 3));
    expect(form.labels).toEqual([LABEL]);
  });

  it('is linked to from the page that cannot start', () => {
    const page = readFileSync('index.html', 'utf8');
    const [, link = ''] = /href="(https:\/\/github\.com[^"]+)"/.exec(page) ?? [];
    expect(readBack(link.replaceAll('&amp;', '&'))).toEqual({
      template: 'problem.yml',
      title: 'The game could not start',
      happened: 'The game could not start.',
    });
  });

  it('holds everything that an English player can write', () => {
    const words = 'The goose followed me into the well. '.repeat(100).slice(0, MOST_WORDS - 1).trim();
    const { happened, expected, title } = readBack(formAddress({ ...REPORT, happened: words, expected: words }));
    expect([happened, expected]).toEqual([words, words]);
    expect(title).toBe(`${words.slice(0, 70).trim()} …`);
  });

  it('is never too long for GitHub, whatever the letters', async () => {
    const letters = fc.string({ unit: 'binary', maxLength: MOST_WORDS });
    await fc.assert(
      fc.property(letters, letters, (happened, expected) => {
        expect(formAddress({ ...REPORT, happened, expected }).length).toBeLessThan(8000);
      }),
      { examples: [['🐉'.repeat(MOST_WORDS / 2), '火'.repeat(MOST_WORDS)]] },
    );
  });
});
