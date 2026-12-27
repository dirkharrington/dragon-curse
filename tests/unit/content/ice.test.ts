import { describe, expect, it } from 'vitest';

import { hasIce, surveyIce } from '../../../tools/content/ice';
import { parseScripts } from '../../../tools/content/scripts';
import { makeContent, map } from '../../helpers/world';

const base = makeContent();

/** What there is to find out about a pond that somebody comes to on the snow at its left. */
const survey = (ground: string, more = '', scripts = '') => {
  const pond = map(`
id: pond
name: Pond
music: calm
ground: |2
${ground}
${more}
exits:
  - { at: [0, 2], to: [field, 0, 2, up] }
`);
  const content = makeContent({
    maps: { ...base.maps, pond },
    scripts: { ...base.scripts, ...parseScripts('pond.yaml', scripts || 'nothing: [Cold.]') },
  });
  const { reach, traps } = surveyIce(content, pond, [{ x: 0, y: 1 }]);
  const names = (squares: ReadonlySet<number>): readonly string[] =>
    [...squares]
      .sort((a, b) => a - b)
      .map((square) => `${square % pond.width},${Math.floor(square / pond.width)}`);
  return { reach: names(reach), traps: names(traps) };
};

/** Whoever slides to the right and then down never stops at the corner again. */
const TRAP = `
  ~~~-~
  ,---~
  ,~~-~`.slice(1);

describe('a map with ice', () => {
  it('is told from others', () => {
    const [field] = [base.maps['field']];
    expect(hasIce(base, field as never)).toBe(false);
    expect(hasIce(base, map('id: a\nname: A\nmusic: calm\nground: |2\n  ,-\n'))).toBe(true);
  });

  it('is only reached where somebody comes to a stop', () => {
    expect(survey('  ~~~~~\n  ,---~\n  ,~~~~')).toEqual({ reach: ['0,1', '3,1', '0,2'], traps: [] });
  });

  it('can be left from the very spot where somebody comes in', () => {
    // There is no way back to the door, but a rope beside it, and somebody to talk to.
    const more = `
spots:
  - { id: rope, at: [0, 0], on: search, script: rope }
  - { id: sign, at: [1, 0], on: search, script: nothing }`.slice(1);
    const scripts = 'rope:\n  - warp: [field, 0, 2, up]\nnothing: [Cold.]';
    expect(survey('  ~~~\n  ,--\n  ,~~', more, scripts).traps).toEqual([]);
  });

  it('is a trap where no slide leads back', () => {
    expect(survey(TRAP)).toEqual({ reach: ['3,0', '0,1', '3,1', '0,2', '3,2'], traps: ['3,0', '3,2'] });
  });

  it('is judged at every moment of the story', () => {
    // A stone above the corner stops whoever comes from below, but only for as long as it is there.
    const stone = (when: string) => `place:\n  - { prop: oak, at: [3, 0]${when} }`;
    expect(survey(TRAP, stone('')).traps).toEqual([]);
    expect(survey(TRAP, stone(", when: '!melted'")).traps).toEqual(['3,0', '3,2']);
    // Flowers stop nobody, and nor does the time of year.
    expect(survey(TRAP, "place:\n  - { prop: flowers-red, at: [3, 0], when: '!melted' }").traps).toEqual(['3,0', '3,2']);
  });

  it('is no trap for somebody who can do something about it', () => {
    const lever = (script: string, at = '[4, 2]', on = 'search') =>
      `place:\n  - { prop: oak, at: [3, 0], when: shut }\nspots:\n  - { id: lever, at: ${at}, on: ${on}, script: ${script} }`;
    const SCRIPTS = `
shut:
  - set: shut
turn:
  - if: shut
    then: [{ clear: shut }]
    else: [{ set: shut }]
rope:
  - warp: [field, 0, 2, up]
`;
    expect(survey(TRAP, lever('shut'), SCRIPTS).traps).toEqual([]);
    expect(survey(TRAP, lever('turn'), SCRIPTS).traps).toEqual([]);
    expect(survey(TRAP, lever('rope'), SCRIPTS).traps).toEqual([]);
    expect(survey(TRAP, lever('shut', '[3, 2]', 'touch'), SCRIPTS).traps).toEqual([]);
    // Nobody steps on a square next to them, and what is not there cannot be used.
    expect(survey(TRAP, lever('shut', '[4, 2]', 'touch'), SCRIPTS).traps).toEqual(['3,0', '3,2']);
    const gone = lever('shut').replace('script: shut }', 'script: shut, when: shut }');
    expect(survey(TRAP, gone, SCRIPTS).traps).toEqual(['3,0', '3,2']);
    // What depends on another part of the story is there some time.
    const later = lever('shut').replace('script: shut }', 'script: shut, when: elsewhere }');
    expect(survey(TRAP, later, SCRIPTS).traps).toEqual([]);
  });
});
