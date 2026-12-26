import { describe, expect, it } from 'vitest';

import type { Enemy, Who } from '../../../src/core/battle/battle';
import { STATUSES } from '../../../src/core/battle/effects';
import type { GameEvent } from '../../../src/core/state/events';
import { beatOf, type Beat } from '../../../src/game/presenters/battleWords';
import { makeContent } from '../../helpers/world';

const content = makeContent();
const rat: Who = { side: 'foes', index: 0 };
const rowan: Who = { side: 'party', index: 0 };
const tell = (event: GameEvent): Beat =>
  beatOf(content, event, ({ side }) => (side === 'foes' ? 'Rat' : 'Rowan'));
const line = (event: GameEvent): string => tell(event).lines.join(' / ');

const blow = (changes: Partial<Extract<GameEvent, { type: 'hurt' }>> = {}): GameEvent => ({
  type: 'hurt',
  who: rat,
  amount: 12,
  hp: 8,
  isCritical: false,
  match: null,
  by: null,
  ...changes,
});

describe('beatOf', () => {
  it('announces enemies', () => {
    const start = (foes: string[], names = foes): string =>
      line({
        type: 'battleStarted',
        formation: { foes, background: 'cellar', canFlee: true },
        names,
      });
    expect(start(['Rat'])).toBe('A Rat appears!');
    expect(start(['Rat'], ['Imp'])).toBe('An Imp appears!');
    expect(start(['Rat', 'Moth'])).toBe('Rat and Moth appear!');
    expect(start(['Boss'])).toBe('Boss blocks the way!');
  });

  it('has words for every status', () => {
    for (const status of STATUSES) {
      expect(line({ type: 'afflicted', who: rat, status }), status).toMatch(/^Rat \w+/);
      expect(line({ type: 'cured', who: rowan, status }), status).toMatch(/^Rowan \w+/);
      expect(line({ type: 'turnLost', who: rowan, status }), status).toMatch(/^Rowan \w+/);
    }
    expect(line(blow({ by: 'poison' }))).toBe('The poison costs Rat 12 HP.');
    expect(line(blow({ by: 'burn' }))).toBe('The fire costs Rat 12 HP.');
    expect(line(blow({ by: 'sleep' }))).toBe('It costs Rat 12 HP.');
  });

  it('tells a good hit from a bad one', () => {
    expect(line(blow())).toBe('Rat takes 12 damage.');
    expect(line(blow({ match: 'weak' }))).toBe('That hurts a lot! Rat takes 12 damage.');
    expect(line(blow({ match: 'strong' }))).toBe('That barely hurts. Rat takes 12 damage.');
    expect(tell(blow({ isCritical: true }))).toMatchObject({
      lines: ['A critical hit! Rat takes 12 damage.'],
      soundId: 'critical',
      look: { kind: 'critical', amount: 12 },
    });
    expect(tell(blow({ who: rowan })).soundId).toBe('hurt');
  });

  it('explains what did not work', () => {
    expect(line({ type: 'orderFailed', who: rowan, why: 'silence' })).toBe('Rowan cannot make a sound.');
    expect(line({ type: 'orderFailed', who: rowan, why: 'item' })).toContain('none left');
    expect(line({ type: 'unaffected', who: rat })).toBe('Nothing happens to Rat.');
    expect(line({ type: 'fleeFailed' })).toBe('There is no way past!');
  });

  it('gives fire a sound of its own', () => {
    expect(tell({ type: 'skillUsed', who: rowan, skillId: 'sparks' }).soundId).toBe('flame');
    expect(tell({ type: 'skillUsed', who: rowan, skillId: 'attack' }).soundId).toBeNull();
    expect(tell({ type: 'skillUsed', who: rat, skillId: 'rear-up' })).toMatchObject({
      soundId: 'warning',
      look: { kind: 'warn' },
    });
  });

  it('tells how a shield is doing', () => {
    expect(tell({ type: 'coverRaised', who: rat, left: 3 })).toMatchObject({
      lines: [],
      soundId: 'guard',
      look: { kind: 'guard' },
    });
    expect(line({ type: 'coverHeld', who: rat, left: 2 })).toBe('The shield holds.');
    expect(line({ type: 'coverHeld', who: rat, left: 1 })).toBe('The shield is about to break!');
    expect(tell({ type: 'coverBroken', who: rat })).toMatchObject({
      lines: ['The shield breaks, and Rat stumbles!'],
      soundId: 'break',
    });
  });

  it('shields somebody with another sound than a curse', () => {
    expect(tell({ type: 'afflicted', who: rowan, status: 'shielded' })).toMatchObject({
      soundId: 'guard',
      look: { kind: 'guard' },
    });
    expect(tell({ type: 'afflicted', who: rat, status: 'weakened' })).toMatchObject({
      soundId: 'curse',
      look: { kind: 'curse' },
    });
  });

  it('tells what grows back, and what the fire has stopped', () => {
    expect(tell({ type: 'regrew', who: rat, amount: 9, hp: 20 })).toMatchObject({
      lines: ['Rat grows back, and recovers 9 HP.'],
      look: { kind: 'heal', amount: 9 },
    });
    expect(line({ type: 'regrowthStopped', who: rat })).toBe('The burnt parts of Rat do not grow back.');
  });

  it('announces another way of fighting in the words of the enemy', () => {
    const phase = { background: 'cellar', moves: [], steel: 1, magic: 1 };
    const boss = {
      ...(content.enemies['Boss'] as Enemy),
      phases: { rounds: 2, list: [{ ...phase, nears: 'It flickers.', begins: 'It is lit.' }] },
    };
    const world = makeContent({ enemies: { Boss: boss } });
    const hear = (type: 'phaseNears' | 'phaseBegan') =>
      beatOf(world, { type, enemyId: 'Boss', phase: 0 }, () => '').lines;
    expect(hear('phaseNears')).toEqual(['It flickers.']);
    expect(hear('phaseBegan')).toEqual(['It is lit.']);
  });

  it('tells who falls and what is lost', () => {
    expect(line({ type: 'fell', who: rat })).toBe('Rat is beaten!');
    expect(line({ type: 'fell', who: rowan })).toBe('Rowan falls!');
    expect(line({ type: 'battleLost', gold: 0 })).not.toContain('gold');
    expect(line({ type: 'battleLost', gold: 5 })).toContain('5 gold is missing');
  });

  it('has nothing to say about what happens elsewhere', () => {
    expect(tell({ type: 'shopOpened', shopId: 'stall' })).toMatchObject({ lines: [], time: 0 });
  });
});
