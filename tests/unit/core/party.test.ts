import { describe, expect, it } from 'vitest';

import {
  gainXp,
  gearOf,
  levelAt,
  MAX_LEVEL,
  newHero,
  newPiece,
  powerOf,
  rested,
  skillsOf,
  statsAt,
  xpForLevel,
} from '../../../src/core/party/hero';
import { makeContent } from '../../helpers/world';

const content = makeContent();
const rowan = newHero(content, 'rowan');
const atLevel = (level: number) => ({ ...rowan, xp: xpForLevel(level) });

describe('levels', () => {
  it('start at 1 and need more experience every time', () => {
    expect(xpForLevel(1)).toBe(0);
    for (let level = 2; level <= MAX_LEVEL; level += 1) {
      const step = xpForLevel(level) - xpForLevel(level - 1);
      expect(step).toBeGreaterThan(level === 2 ? 0 : xpForLevel(level - 1) - xpForLevel(level - 2));
    }
  });

  it('change exactly when the experience is reached', () => {
    expect(levelAt(0)).toBe(1);
    expect(levelAt(xpForLevel(5) - 1)).toBe(4);
    expect(levelAt(xpForLevel(5))).toBe(5);
    expect(levelAt(1e9)).toBe(MAX_LEVEL);
  });

  it('add up fractions of a point', () => {
    const plan = content.heroes['rowan'];
    if (plan === undefined) throw new Error('no plan');
    expect([1, 2, 3].map((level) => statsAt(plan, level).toughness)).toEqual([8, 9, 11]);
  });
});

describe('a new hero', () => {
  it('is on level 1, in good health, and wears what they own', () => {
    expect(rowan).toEqual({
      id: 'rowan',
      xp: 0,
      hp: 40,
      mp: 10,
      gear: { weapon: newPiece('hammer'), armour: null, shield: null, charm: null },
    });
  });
});

describe('gear', () => {
  it('adds to what the hero can do', () => {
    expect(powerOf(content, rowan)).toEqual({
      maxHp: 40,
      maxMp: 10,
      attack: 20,
      defence: 8,
      agility: 10,
      wisdom: 4,
    });
    const dressed = { ...rowan, gear: { ...rowan.gear, armour: newPiece('vest') } };
    expect(powerOf(content, dressed)).toMatchObject({ maxHp: 50, defence: 14 });
  });

  it('must be something to wear', () => {
    expect(() => gearOf(content.items, newPiece('relic'))).toThrow('nothing to wear');
  });
});

describe('experience', () => {
  it('changes nothing until a level is reached', () => {
    const { hero, gains } = gainXp(content, rowan, 1);
    expect(hero).toEqual({ ...rowan, xp: 1 });
    expect(gains).toEqual([]);
  });

  it('brings levels, stats and skills, several at once if need be', () => {
    const { hero, gains } = gainXp(content, { ...rowan, hp: 3 }, xpForLevel(3));
    expect(gains.map(({ level, skillIds }) => [level, skillIds])).toEqual([
      [2, ['sparks']],
      [3, ['lullaby', 'breather', 'venom']],
    ]);
    expect(gains[0]?.stats).toEqual({
      hp: 5,
      mp: 1,
      strength: 2,
      toughness: 1,
      agility: 1,
      wisdom: 0,
    });
    // The new health is there at once. The old wounds stay.
    expect(hero.hp).toBe(13);
    expect(hero.mp).toBe(13);
    expect(skillsOf(content, hero)).toEqual(['smash', 'mend', 'sparks', 'lullaby', 'breather', 'venom']);
  });

  it('stops at the highest level', () => {
    const { hero, gains } = gainXp(content, atLevel(MAX_LEVEL), 1000);
    expect(hero.xp).toBe(xpForLevel(MAX_LEVEL));
    expect(gains).toEqual([]);
  });
});

describe('a rest', () => {
  it('gives back all health and magic', () => {
    expect(rested(content, { ...rowan, hp: 0, mp: 1 })).toEqual(rowan);
  });
});
