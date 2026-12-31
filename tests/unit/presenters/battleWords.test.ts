import { describe, expect, it } from 'vitest';

import type { Enemy, Who } from '../../../src/core/battle/battle';
import { STATUSES, type Skill } from '../../../src/core/battle/effects';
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
    expect(start(['Rat', 'Moth'], ['The Rat', 'The Moth'])).toBe('The Rat and the Moth appear!');
    expect(start(['Boss'])).toBe('Boss blocks the way!');
    expect(start(['Boss', 'Rat'])).toBe('Boss and Rat block the way!');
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

  it('says what thorns and the tide did, below the blow that woke them', () => {
    expect(tell(blow({ by: 'thorn' }))).toMatchObject({ lines: ['The thorns cost Rat 12 HP.'], isNew: false });
    const healed = { type: 'healed', who: rowan, amount: 4, hp: 20 } as const;
    expect(line(healed)).toBe('Rowan recovers 4 HP.');
    expect(tell({ ...healed, by: 'tide' })).toMatchObject({ lines: ['The tide brings Rowan 4 HP.'], isNew: false });
  });

  it('knows why somebody else feels better', () => {
    const healed = { type: 'healed', who: rat, amount: 4, hp: 20 } as const;
    expect(line({ ...healed, by: 'shared' })).toBe('Rat feels better as well: 4 HP.');
    expect(line({ ...healed, by: 'fed' })).toBe('Rat likes that, and recovers 4 HP.');
  });

  it('says who comes next', () => {
    expect(tell({ type: 'foesCame', foes: ['Rat', 'Moth'], names: ['Rat', 'Moth'] })).toMatchObject({
      lines: ['Rat and Moth appear!'],
      isNew: true,
    });
  });

  it('says what became of plates and of the bag', () => {
    expect(line({ type: 'plateMended', who: rat, left: 2 })).toBe('A plate is back on Rat.');
    expect(line({ type: 'ate', who: rat, itemId: 'minor-potion' })).toBe('One less in the bag: Minor Potion.');
    expect(tell({ type: 'ate', who: rat, itemId: null })).toMatchObject({
      lines: ['There is nothing left to eat.'],
      soundId: 'no-effect',
    });
  });

  it('lets an enemy have its own words for getting up and getting hot', () => {
    const smith: Enemy = {
      ...(content.enemies['Rat'] as Enemy),
      rises: { share: 0.5, says: 'He gets up.' },
      heats: { by: 0.5, most: 3, grows: 'It glows.', cools: 'It hisses.' },
    };
    const says = (event: GameEvent): Beat => beatOf(content, event, () => 'Smith', () => smith);
    expect(says({ type: 'rose', who: rat, hp: 9 })).toMatchObject({ lines: ['He gets up.'], isNew: true });
    expect(says({ type: 'heated', who: rat, heat: 1 })).toMatchObject({ lines: ['It glows.'], isNew: true });
    expect(says({ type: 'cooled', who: rat })).toMatchObject({ lines: ['It hisses.'], isNew: false });
  });

  it('sends nobody away after a fight that costs nothing', () => {
    expect(line({ type: 'battleLost', gold: 0, isTrial: true })).toBe(
      'Everything goes dark... / Then it is light again, and nothing is missing.',
    );
  });

  it('writes "The" small in the middle of a sentence', () => {
    const says = (text: string): string => {
      const skills = { ...content.skills, attack: { ...content.skills['attack'], says: text } as Skill };
      const event = { type: 'skillUsed', who: rat, skillId: 'attack' } as const;
      return beatOf({ ...content, skills }, event, () => 'The Keeper').lines.join();
    };
    expect(says('{name} attacks!')).toBe('The Keeper attacks!');
    expect(says('Out of the dark, {name} takes your arm.')).toBe('Out of the dark, the Keeper takes your arm.');
    const keeper = (event: GameEvent): string => beatOf(content, event, () => 'The Keeper').lines.join();
    expect(keeper({ type: 'unaffected', who: rat })).toBe('Nothing happens to the Keeper.');
    expect(keeper({ type: 'coverBroken', who: rat })).toContain('and the Keeper stumbles');
    expect(keeper({ type: 'regrowthStopped', who: rat })).toContain('parts of the Keeper');
    expect(keeper(blow({ by: 'burn' }))).toBe('The fire costs the Keeper 12 HP.');
    expect(keeper(blow({ match: 'weak' }))).toBe('That hurts a lot! The Keeper takes 12 damage.');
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
    expect(tell({ type: 'skillUsed', who: rowan, skillId: 'attack', blade: 'frost' }).soundId).toBeNull();
    expect(tell({ type: 'skillUsed', who: rowan, skillId: 'attack', blade: 'fire' }).soundId).toBe('flame');
    const lit = { ...content.skills['attack'], effects: [{ type: 'strike', power: 1, element: 'fire' }] } as Skill;
    const world = { ...content, skills: { ...content.skills, attack: lit } };
    const arrow = { type: 'skillUsed', who: rowan, skillId: 'attack', blade: 'frost' } as const;
    expect(beatOf(world, arrow, () => 'Rowan').soundId).toBe('flame');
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

  it('counts the plates that come off', () => {
    expect(tell({ type: 'plateLost', who: rat, left: 2 })).toMatchObject({
      lines: ['A plate breaks off Rat!'],
      isNew: false,
      soundId: 'break',
      look: { kind: 'critical' },
    });
    expect(line({ type: 'plateLost', who: rat, left: 0 })).toBe('The last plate breaks off Rat!');
  });

  it('tells what marked gear and a mirage did', () => {
    expect(tell({ type: 'missed', who: rowan })).toMatchObject({
      lines: ['Rowan is not where the blow lands.'],
      isNew: false,
      look: { kind: 'nothing' },
    });
    expect(tell({ type: 'endured', who: rowan })).toMatchObject({
      lines: ['Rowan should fall, and does not.'],
      isNew: false,
      soundId: 'guard',
    });
    expect(line({ type: 'shrugged', who: rowan, status: 'sleep' })).toBe("Rowan's shield turns it away.");
  });

  it('tells what happens in the air, and to whom', () => {
    expect(tell({ type: 'broughtDown', who: rat })).toMatchObject({
      lines: ['Rat is brought down, and lies there stunned!'],
      isNew: false,
      soundId: 'break',
    });
    expect(tell({ type: 'outOfReach', who: rat })).toMatchObject({
      lines: ['Rat is too high up for that.'],
      look: { kind: 'nothing' },
    });
  });

  it('tells what frost, an echo and a hearth did', () => {
    expect(line({ type: 'withstood', who: rowan, status: 'frozen' })).toBe('Rowan was ready for the cold.');
    expect(line({ type: 'afflicted', who: rat, status: 'bared' })).toBe('Rat has a gap in its scales!');
    expect(tell({ type: 'echoed', who: rowan })).toMatchObject({
      lines: ['The blade rings on, and strikes again!'],
      look: { kind: 'act' },
    });
    expect(tell({ type: 'healed', who: rowan, amount: 5, hp: 40, by: 'hearth' })).toMatchObject({
      lines: [],
      time: 0,
      look: { kind: 'heal', amount: 5 },
    });
  });

  it('lets magic that trickles back pass without a word', () => {
    const magic = { type: 'magicRestored', who: rowan, amount: 2, mp: 9 } as const;
    expect(tell(magic)).toMatchObject({ lines: ['Rowan recovers 2 MP.'], soundId: 'heal', time: 1 });
    for (const by of ['spring', 'well'] as const) {
      expect(tell({ ...magic, by })).toMatchObject({
        lines: [],
        soundId: null,
        look: { kind: 'magic', amount: 2 },
        time: 0,
      });
    }
  });

  it('asks and judges in the words of the enemy', () => {
    const riddles = {
      every: 3,
      list: [{ question: 'What?', answers: ['This', 'That'], right: 1 }],
      right: { says: 'Yes.', gives: ['stun'] },
      wrong: { says: 'No.', gives: ['roused'] },
    } as const;
    const world = makeContent({ enemies: { Boss: { ...(content.enemies['Boss'] as Enemy), riddles } } });
    const hear = (event: GameEvent) => beatOf(world, event, () => 'Boss');
    expect(hear({ type: 'riddleAsked', who: rat, enemyId: 'Boss', riddle: 0 })).toMatchObject({
      lines: ['What?'],
      isNew: true,
      soundId: 'warning',
    });
    const judge = (isRight: boolean) => hear({ type: 'riddleAnswered', who: rat, enemyId: 'Boss', isRight });
    expect(judge(true)).toMatchObject({ lines: ['Yes.'], isNew: true, soundId: 'secret' });
    expect(judge(false)).toMatchObject({ lines: ['No.'], isNew: true, soundId: 'no-effect' });
    expect(tell({ type: 'afflicted', who: rat, status: 'roused' })).toMatchObject({ soundId: 'guard' });
  });

  it('tells who falls and what is lost', () => {
    expect(line({ type: 'fell', who: rat })).toBe('Rat is beaten!');
    expect(line({ type: 'fell', who: rowan })).toBe('Rowan falls!');
    expect(line({ type: 'battleLost', gold: 0 })).not.toContain('gold');
    expect(line({ type: 'battleLost', gold: 5 })).toContain('5 gold is missing');
  });

  it('does not cheer when somebody gives in', () => {
    const boss = { ...(content.enemies['Boss'] as Enemy), yields: 'It puts its head down.' };
    const hear = (event: GameEvent) =>
      beatOf(content, event, () => 'Boss', ({ side }) => (side === 'foes' ? boss : undefined));
    expect(hear({ type: 'fell', who: rat })).toMatchObject({
      lines: ['It puts its head down.'],
      isNew: true,
      look: null,
      soundId: null,
    });
    expect(hear({ type: 'fell', who: rowan }).look).toMatchObject({ kind: 'fall' });
    const won = { type: 'battleWon', xp: 5, gold: 2 } as GameEvent;
    expect(hear(won)).toMatchObject({ lines: ['It is over.', '5 XP and 2 gold.'], soundId: null });
    expect(tell(won)).toMatchObject({ lines: ['Victory!', '5 XP and 2 gold.'], soundId: 'victory' });
    expect(hear({ ...won, gold: 0 } as GameEvent).lines).toEqual(['It is over.', '5 XP.']);
  });

  it('has nothing to say about what happens elsewhere', () => {
    expect(tell({ type: 'shopOpened', shopId: 'stall' })).toMatchObject({ lines: [], time: 0 });
  });
});
