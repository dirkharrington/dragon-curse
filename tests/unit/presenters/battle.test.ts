import { describe, expect, it, vi } from 'vitest';

import { startBattle } from '../../../src/core/battle/fight';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import type { GameContent } from '../../../src/content/types';
import {
  BattleModel,
  type BattleInput,
  type BattleSignal,
} from '../../../src/game/presenters/battle';
import { beatOf } from '../../../src/game/presenters/battleWords';
import { Session } from '../../../src/game/presenters/session';
import type { Direction } from '../../../src/core/world/direction';
import type { Enemy } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { newPiece, type Hero } from '../../../src/core/party/hero';
import { hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const IDLE: BattleInput = { cursor: null, confirm: false, cancel: false, isHurrying: false };
const OK: BattleInput = { ...IDLE, confirm: true };
const BACK: BattleInput = { ...IDLE, cancel: true };
const BEAT = 100;

interface Setup extends Partial<GameState> {
  readonly foes?: readonly string[];
  readonly canFlee?: boolean;
  readonly content?: GameContent;
}

const start = ({ foes = ['Rat'], canFlee = true, content = makeContent(), ...changes }: Setup = {}) => {
  const outcome = startBattle(content, makeState(content, changes), {
    foes,
    background: 'cellar',
    canFlee,
  });
  const session = new Session(content, outcome.state);
  const model = new BattleModel(session, outcome.events[0] as GameEvent);
  const signals: BattleSignal[] = [];
  const run = (ms: number, input: BattleInput = IDLE): readonly BattleSignal[] => {
    const now = model.update(ms, input, BEAT);
    signals.push(...now);
    return now;
  };
  const go = (...inputs: (Direction | 'ok' | 'back')[]): readonly BattleSignal[] =>
    inputs.flatMap((input) =>
      run(16, input === 'ok' ? OK : input === 'back' ? BACK : { ...IDLE, cursor: input }),
    );
  /** Lets the story go on until there is something to do, and leaves the cursor where it is then. */
  const wait = (): string[] => {
    const told: string[] = [];
    for (let turn = 0; turn < 200 && model.menu === null && !model.isWaiting; turn += 1) {
      const isOver = run(BEAT / 2).some(({ type }) => type === 'over');
      const line = model.lines.join(' / ');
      if (line !== told.at(-1)) {
        told.push(line);
      }
      if (isOver) {
        break;
      }
    }
    return told;
  };
  /** The same, but for somebody who thinks anew about every round, and begins at the line below "Same again". */
  const listen = (): string[] => {
    const told = wait();
    if (model.menu?.selected.id === 'same-again') {
      model.point('row', 1);
    }
    return told;
  };
  /** Goes to a line of the menu and chooses it. */
  const pick = (label: string): readonly BattleSignal[] => {
    model.point('row', labels(model).indexOf(label));
    return go('ok');
  };
  return { model, session, signals, run, go, wait, listen, pick };
};

const sounds = (signals: readonly BattleSignal[]): string[] =>
  signals.flatMap((signal) => (signal.type === 'sound' ? [signal.soundId] : []));

const labels = (model: BattleModel): string[] => (model.menu?.items ?? []).map(({ label }) => label);

/** Everything that never misses, falls or wins, so that a round can be looked at. */
const calm = (foe: Partial<GameContent['enemies'][string]> = {}): GameContent => {
  const base = makeContent();
  const rat = { ...base.enemies['Rat'], hp: 500, agility: 0, ...foe } as GameContent['enemies'][string];
  return makeContent({ enemies: { ...base.enemies, Rat: rat } });
};

describe('the start of a battle', () => {
  it('says who is there and then asks for orders', () => {
    const { model, run } = start({ foes: ['Rat', 'Rat', 'Moth'] });
    run(0);
    expect(model.lines).toEqual(['Rat A, Rat B and Moth appear!']);
    expect(model.words).toBe('Rat A, Rat B and Moth appear!');
    expect(model.about).toBe('');
    expect(model.menu).toBeNull();
    expect(model.menus).toEqual([]);
    expect(model.activeHero).toBeNull();
    run(BEAT * 1.5);
    run(1);
    expect(model.lines).toEqual(['What will Rowan do?']);
    expect(model.activeHero).toBe(0);
    expect(labels(model)).toEqual(['Attack', 'Skills', 'Items', 'Defend', 'Flee']);
    expect(model.words).toBe('Rowan, 40 of 40 HP, 10 of 10 MP. Attack');
    expect(model.foes.map(({ name, enemyId, isStanding }) => [name, enemyId, isStanding])).toEqual([
      ['Rat A', 'Rat', true],
      ['Rat B', 'Rat', true],
      ['Moth', 'Moth', true],
    ]);
  });

  it('goes on at once when a button is pressed', () => {
    const { model, run, go } = start();
    run(0);
    go('back');
    expect(model.menu).not.toBeNull();
  });

  it('needs a battle', () => {
    const content = makeContent();
    const session = new Session(content, makeState(content));
    expect(() => new BattleModel(session, { type: 'fleeFailed' })).toThrow('no battle');
  });
});

describe('the menu', () => {
  it('moves up and down, with a sound', () => {
    const { model, listen, go } = start();
    listen();
    expect(sounds(go('up', 'left', 'down', 'down'))).toEqual(['cursor', 'cursor', 'cursor']);
    expect(model.menu?.selected.id).toBe('skills');
  });

  it('says how the hero is once, and then only where the cursor is', () => {
    const { model, wait, go } = start();
    wait();
    expect(model.words).toBe('Rowan, 40 of 40 HP, 10 of 10 MP. Attack');
    expect(model.about).toBe('');
    go('down');
    expect(model.words).toBe('Skills');
    // Whoever reads the words does not see any more who they are meant for.
    expect(model.about).toBe('Rowan, 40 of 40 HP, 10 of 10 MP');
    go('ok', 'back');
    expect(model.words).toBe('Skills');
    go('up');
    expect(model.words).toBe('Attack');
    model.point('row', 3);
    expect(model.words).toBe('Defend');
    go('ok');
    wait();
    expect(model.words).toMatch(/^Rowan, .* HP, .* MP\. Same again\. Rowan: Defend\.$/);
  });

  it('calls the fallen by that name, as the screen does', () => {
    const content = calm();
    const party = [hero(content, 'rowan'), hero(content, 'wren', 1, { hp: 0 })];
    const { model, listen } = start({ content, party });
    listen();
    expect(model.words).toMatch(/^Wren, 0 of \d+ HP, \d+ of \d+ MP, Fallen\. Rowan, .* MP\. Attack$/);
  });

  it('says how everybody is when a round begins, and then only whose turn it is', () => {
    const content = calm();
    const party = [hero(content, 'rowan'), hero(content, 'wren', 1, { hp: 7 })];
    const { model, listen, go } = start({ content, party });
    listen();
    expect(model.words).toMatch(/^Wren, 7 of \d+ HP, \d+ of \d+ MP\. Rowan, .* MP\. Attack$/);
    go('down', 'down', 'down', 'down');
    go('ok');
    expect(model.words).toMatch(/^Wren, 7 of \d+ HP, \d+ of \d+ MP\. Attack$/);
    go('back');
    expect(model.words).toMatch(/^Rowan, .* MP\. Attack$/);
  });

  it('says why something cannot be done', () => {
    const { model, listen, go } = start({
      canFlee: false,
      party: [hero(makeContent(), 'wren')],
    });
    listen();
    go('down');
    expect(model.lines).toEqual(['Wren has not learned any skills yet.']);
    expect(model.words).toContain('Skills. Wren has not learned any skills yet.');
    expect(sounds(go('ok'))).toEqual(['bump']);
    go('down');
    expect(model.lines).toEqual(['Nothing in the bag would help here.']);
    go('down', 'down');
    expect(model.lines).toEqual(['There is no way out of this fight.']);
    expect(sounds(go('ok'))).toEqual(['bump']);
  });

  it('shows skills with their cost, and greys out what is too expensive', () => {
    const { skills } = makeContent();
    const sparks = { ...(skills['sparks'] as GameContent['skills'][string]), description: 'Costly.' };
    const content = makeContent({ skills: { ...skills, sparks } });
    const { model, listen, go } = start({ content, party: [hero(content, 'rowan', 2, { mp: 3 })] });
    listen();
    go('down', 'ok');
    expect(model.menus).toHaveLength(2);
    expect(model.menu?.items.map(({ label, value, reason }) => [label, value, reason])).toEqual([
      ['smash', '3 MP', undefined],
      ['mend', '2 MP', undefined],
      ['sparks', '4 MP', 'Costly. Not enough MP.'],
    ]);
    expect(model.words).toBe('smash: 3 MP. ');
    expect(model.about).toBe('Rowan, 40 of 45 HP, 3 of 11 MP');
    go('up');
    expect(model.words).toBe('sparks: 4 MP. Costly. Not enough MP.');
    expect(sounds(go('ok', 'back'))).toEqual(['bump', 'cancel']);
    expect(model.menus).toHaveLength(1);
    expect(go('back')).toEqual([]);
  });

  it('knows whether there is a way back', () => {
    const { model, listen, go } = start({ party: [0, 1].map(() => hero(makeContent(), 'rowan')) });
    expect(model.canGoBack).toBe(false);
    listen();
    expect(model.canGoBack).toBe(false);
    // Nobody is being picked yet.
    expect(model.picking).toBeNull();
    go('down', 'down', 'ok');
    expect(model.canGoBack).toBe(true);
    go('back', 'up', 'up', 'ok');
    expect(model.canGoBack).toBe(true);
    // Back to the hero before.
    go('ok');
    expect(model.activeHero).toBe(1);
    expect(model.canGoBack).toBe(true);
    go('back');
    expect(model.activeHero).toBe(0);
    expect(model.canGoBack).toBe(false);
  });

  it('can be used with a mouse', () => {
    const { model, listen, go } = start({ foes: ['Rat', 'Rat'], bag: { 'minor-potion': 1 } });
    expect(model.point('row', 1)).toBe(false);
    listen();
    expect(model.point('row', 2)).toBe(true);
    expect(model.point('foe', 1)).toBe(false);
    model.point('row', 0);
    go('ok');
    expect(model.point('foe', 1)).toBe(true);
    expect(model.point('foe', 1)).toBe(false);
    expect(model.point('foe', 5)).toBe(false);
    expect(model.point('hero', 0)).toBe(false);
    expect(model.picking).toEqual({ side: 'foes', index: 1 });
    go('back', 'down', 'down', 'ok', 'ok');
    expect(model.picking).toEqual({ side: 'party', index: 0 });
    expect(model.point('hero', 0)).toBe(false);
  });
});

describe('orders', () => {
  it('pick an enemy that still stands', () => {
    const { model, listen, go, session } = start({ foes: ['Rat', 'Moth', 'Rat'] });
    listen();
    expect(sounds(go('ok'))).toEqual(['confirm']);
    expect(model.menu).toBeNull();
    expect(model.menus).toHaveLength(1);
    expect(model.lines).toEqual(['Aim at Rat A?']);
    expect(model.words).toBe('Rat A');
    expect(model.about).toBe('Rowan');
    expect(sounds(go('right', 'right', 'right', 'up'))).toEqual(['cursor', 'cursor', 'cursor', 'cursor']);
    expect(model.picking).toEqual({ side: 'foes', index: 2 });
    expect(sounds(go('back'))).toEqual(['cancel']);
    expect(model.menu?.selected.id).toBe('attack');
    go('ok', 'down');
    go('ok');
    expect(session.state.battle?.foes[1]?.hp).toBeLessThan(20);
  });

  it('pass over an enemy that is beaten', () => {
    const strong = { party: [hero(makeContent(), 'rowan', 40)] };
    const { model, listen, go } = start({ foes: ['Rat', 'Boss', 'Rat'], ...strong });
    listen();
    go('ok', 'ok');
    listen();
    expect(model.foes[0]?.isStanding).toBe(false);
    go('ok');
    expect(model.picking).toEqual({ side: 'foes', index: 1 });
    expect(model.point('foe', 0)).toBe(false);
  });

  it('do not move the cursor when there is only one to pick', () => {
    const { listen, go } = start();
    listen();
    go('ok');
    expect(go('left')).toEqual([]);
  });

  it('use a potion on a friend, and count what is promised already', () => {
    const content = makeContent();
    const party = [hero(content, 'rowan', 1, { hp: 5 }), hero(content, 'wren', 1, { hp: 9 })];
    const { model, listen, go, session } = start({
      content: calm(),
      party,
      bag: { 'minor-potion': 1, relic: 1, bitterroot: 1 },
    });
    listen();
    // Bitterroot and keepsakes are of no use in a battle.
    go('down', 'down', 'down', 'ok');
    expect(model.menu?.items.map(({ label, value }) => [label, value])).toEqual([['Minor Potion', '1']]);
    go('ok');
    expect(model.words).toBe('Rowan, 5 of 40 HP, 10 of 10 MP');
    expect(model.lines).toEqual(['For Rowan?']);
    go('down', 'ok');
    expect(model.activeHero).toBe(1);
    expect(model.menu?.items[2]?.reason).toBe('Nothing in the bag would help here.');
    // Going back takes the first order back as well.
    expect(sounds(go('back'))).toEqual(['cancel']);
    expect(model.activeHero).toBe(0);
    go('down', 'down', 'down', 'ok', 'ok', 'down', 'ok', 'down', 'down', 'down', 'ok');
    const told = listen();
    expect(told).toContain('Rowan uses: Minor Potion. / Wren recovers 21 HP.');
    expect(session.state.bag['minor-potion']).toBeUndefined();
  });

  it('go straight ahead when there is nothing to pick', () => {
    const content = makeContent();
    const { model, listen, go } = start({
      foes: ['Rat', 'Rat'],
      party: [hero(content, 'rowan', 3)],
    });
    listen();
    go('down', 'ok', 'down', 'down', 'ok');
    expect(model.menu).toBeNull();
    expect(listen().join('\n')).toMatch(/That|takes \d+ damage/);
  });

  it('can send everyone at the first enemy still standing', () => {
    const content = calm();
    const party = [hero(content, 'rowan'), hero(content, 'wren')];
    const { model, session, listen, go } = start({ content, foes: ['Rat', 'Rat'], party });
    listen();
    expect(labels(model)).toEqual(['Attack', 'All attack', 'Skills', 'Items', 'Defend', 'Flee']);
    go('down');
    expect(model.lines).toEqual(['Everyone strikes the first enemy still standing.']);
    expect(model.words).toBe('All attack. Everyone strikes the first enemy still standing.');
    expect(model.about).toBe('');
    const orders = vi.spyOn(session, 'do');
    go('ok');
    expect(orders).toHaveBeenCalledWith({
      type: 'fight',
      orders: [
        { type: 'skill', skillId: 'attack', target: 0 },
        { type: 'skill', skillId: 'attack', target: 0 },
      ],
      difficulty: 'normal',
    });
    expect(model.menu).toBeNull();
    const told = listen().join('\n');
    expect(told).toContain('Rowan');
    expect(told).toContain('Wren');
  });

  it('go to the next enemy when the first has fallen', () => {
    const content = calm();
    const party = [hero(content, 'rowan', 9), hero(content, 'wren', 9)];
    const { session, model, listen, go } = start({ content, foes: ['Rat', 'Rat'], party });
    const { battle } = session.state;
    if (battle === null) throw new Error('no battle');
    const beaten = { ...battle, foes: battle.foes.map((foe, index) => (index === 0 ? { ...foe, hp: 0 } : foe)) };
    const later = new BattleModel(
      new Session(content, { ...session.state, battle: beaten }),
      { type: 'fleeFailed' },
    );
    while (later.menu === null) later.update(BEAT, IDLE, BEAT);
    later.update(16, { ...IDLE, cursor: 'down' }, BEAT);
    later.update(16, OK, BEAT);
    expect(later.foes.map(({ isStanding }) => isStanding)).toEqual([false, true]);
    listen();
    go('ok');
    expect(model.picking).toEqual({ side: 'foes', index: 0 });
  });

  it('are given together only by the first who can act, and only to more than one', () => {
    const content = calm();
    const [rowan, wren] = [hero(content, 'rowan'), hero(content, 'wren')];
    const both = start({ content, party: [rowan, wren] });
    both.listen();
    both.go('ok', 'ok');
    expect(both.model.activeHero).toBe(1);
    expect(labels(both.model)).not.toContain('All attack');
    both.go('back');
    expect(labels(both.model)).toContain('All attack');
    const alone = start({ content, party: [rowan, { ...wren, hp: 0 }] });
    alone.listen();
    expect(labels(alone.model)).not.toContain('All attack');
    const second = start({ content, party: [{ ...rowan, hp: 0 }, wren, rowan] });
    second.listen();
    expect(second.model.activeHero).toBe(1);
    expect(labels(second.model)).toContain('All attack');
  });

  it('leave out whoever sleeps when everyone attacks', () => {
    const content = calm();
    const party = [hero(content, 'rowan'), hero(content, 'wren'), hero(content, 'rowan')];
    const ready = start({ content, party });
    const { battle } = ready.session.state;
    if (battle === null) throw new Error('no battle');
    const session = new Session(content, {
      ...ready.session.state,
      battle: { ...battle, conditions: [{}, { sleep: 3 }, {}] },
    });
    const model = new BattleModel(session, { type: 'fleeFailed' });
    while (model.menu === null) model.update(BEAT, IDLE, BEAT);
    model.update(16, { ...IDLE, cursor: 'down' }, BEAT);
    const orders = vi.spyOn(session, 'do');
    model.update(16, OK, BEAT);
    const attack = { type: 'skill', skillId: 'attack', target: 0 };
    expect(orders).toHaveBeenCalledWith({
      type: 'fight',
      orders: [attack, { type: 'guard' }, attack],
      difficulty: 'normal',
    });
  });

  it('go out with the difficulty that was chosen, and so does an escape', () => {
    const { session } = start();
    const model = new BattleModel(session, { type: 'fleeFailed' }, 'hard');
    while (model.menu === null) model.update(BEAT, IDLE, BEAT);
    const orders = vi.spyOn(session, 'do');
    model.update(16, { ...IDLE, cursor: 'up' }, BEAT);
    expect(model.menu.selected.id).toBe('flee');
    model.update(16, OK, BEAT);
    expect(orders).toHaveBeenCalledExactlyOnceWith({ type: 'flee', difficulty: 'hard' });
  });

  it('skip heroes who have fallen or sleep', () => {
    const content = makeContent();
    const party = [hero(content, 'rowan', 1, { hp: 0 }), hero(content, 'wren')];
    const { model, listen } = start({ content: calm(), party });
    listen();
    expect(model.activeHero).toBe(1);
  });

  it('are not asked for when nobody can act', () => {
    const sleepy = makeContent().skills['lullaby'] as GameContent['skills'][string];
    const content = calm({ moves: [{ skillId: 'lullaby', weight: 1 }], agility: 99 });
    const game = start({
      content: { ...content, skills: { ...content.skills, lullaby: { ...sleepy, says: '{name} sings.' } } },
    });
    game.listen();
    game.go('down', 'down', 'down', 'ok');
    const told = game.listen();
    expect(told.join('\n')).toContain('Rat sings. / Rowan falls asleep!');
    expect(told.join('\n')).toContain('Rowan is fast asleep.');
    expect(told.join('\n')).toContain('Rowan wakes up.');
  });

  it('refuse skills to those who are silenced', () => {
    const content = calm();
    const hush = {
      ...(content.skills['lullaby'] as GameContent['skills'][string]),
      effects: [{ type: 'afflict', status: 'silence', chance: 1 }],
    } as GameContent['skills'][string];
    const game = start({
      content: {
        ...content,
        skills: { ...content.skills, hush: { ...hush, id: 'hush' } },
        enemies: {
          ...content.enemies,
          Rat: { ...(content.enemies['Rat'] as GameContent['enemies'][string]), moves: [{ skillId: 'hush', weight: 1 }] },
        },
      },
    });
    game.listen();
    game.go('down', 'down', 'down', 'ok');
    game.listen();
    expect(game.model.heroes[0]?.ailments).toEqual(['Silent']);
    game.go('down', 'ok');
    expect(game.model.lines).toEqual([' Silent: skills do not work.']);
  });
});

describe('the story of a round', () => {
  it('is told step by step, behind the rules', () => {
    const { model, listen, go, session, run, signals } = start({ content: calm() });
    listen();
    go('ok');
    signals.length = 0;
    go('ok');
    expect(session.state.party[0]?.hp).toBeLessThan(40);
    // The rules know the end already, but the player sees one thing after another.
    expect(model.heroes[0]?.hp).toBe(40);
    expect(model.lines).toEqual(['Rowan acts!']);
    expect(signals).toContainEqual({ type: 'look', look: { who: { side: 'party', index: 0 }, kind: 'act' } });
    expect(model.words).toBe('Rowan acts!');
    run(BEAT);
    expect(model.lines[1]).toMatch(/Rat takes \d+ damage\./);
    // What has been read out already is not said again.
    expect(model.words).toBe(model.lines[1]);
    listen();
    expect(model.heroes[0]?.hp).toBe(session.state.party[0]?.hp);
  });

  it('keeps what a status costs up to date', () => {
    const { model, wait, go } = start({
      content: calm({ moves: [{ skillId: 'venom', weight: 1 }] }),
    });
    wait();
    go('down', 'down', 'down', 'ok');
    const told = wait().join('\n');
    expect(told).toContain('Rowan is poisoned!');
    expect(told).toMatch(/The poison costs Rowan \d+ HP\./);
    expect(model.heroes[0]?.ailments).toEqual(['Poisoned']);
    expect(model.words).toContain('Poisoned');
  });

  it('shows when an enemy gets ready for something terrible', () => {
    const content = calm({
      moves: [
        { skillId: 'attack', weight: 1 },
        { skillId: 'rear-up', weight: 0, every: 1 },
      ],
    });
    const { model, listen, go } = start({ content });
    listen();
    go('down', 'down', 'down', 'ok');
    listen();
    expect(model.foes[0]?.isPreparing).toBe(true);
    // The mark above its head is not the only thing that says so.
    go('ok');
    expect(model.lines).toEqual(['Aim at Rat?', 'Getting ready for something terrible.']);
    expect(model.words).toBe('Rat, getting ready for something terrible');
    go('back', 'down', 'down', 'down', 'ok');
    listen();
    expect(model.foes[0]?.isPreparing).toBe(false);
  });

  it('shows a raised shield, until it breaks', () => {
    const base = calm({ moves: [{ skillId: 'shield-up', weight: 1 }] });
    const content = { ...base, heroes: makeContent().heroes };
    const rowan = content.heroes['rowan'] as NonNullable<GameContent['heroes'][string]>;
    const smith = makeContent({
      ...content,
      heroes: { ...content.heroes, rowan: { ...rowan, skills: [{ level: 1, skillId: 'breaker' }] } },
    });
    const { model, listen, go, signals } = start({ content: smith });
    listen();
    go('down', 'down', 'down', 'ok');
    listen();
    expect(model.foes[0]).toMatchObject({ isCovered: true, isPreparing: true });
    go('ok');
    expect(model.lines[1]).toBe('Behind a shield and getting ready for something terrible.');
    go('ok');
    expect(listen().join('\n')).toContain('The shield holds.');
    go('down', 'ok', 'ok', 'ok');
    const told = listen().join('\n');
    expect(told).toContain('The shield breaks, and Rat stumbles!');
    expect(sounds(signals)).toContain('break');
    expect(model.foes[0]).toMatchObject({ isPreparing: false });
  });

  it('counts the plates of armour, and shows a picture for every one that is gone', () => {
    const plated = calm({ plates: { count: 2, blows: 1, blocks: 0.2, hastens: 0 } });
    const { model, listen, go } = start({ content: plated });
    listen();
    expect(model.foes[0]).toMatchObject({ picture: 'Rat' });
    go('ok');
    expect(model.lines).toEqual(['Aim at Rat?', 'Behind 2 plates.']);
    expect(model.words).toBe('Rat, behind 2 plates');
    go('ok');
    expect(listen().join('\n')).toContain('A plate breaks off Rat!');
    expect(model.foes[0]).toMatchObject({ picture: 'Rat-1' });
    go('ok');
    expect(model.lines[1]).toBe('Behind its last plate.');
    go('ok');
    listen();
    expect(model.foes[0]).toMatchObject({ picture: 'Rat-0' });
    go('ok');
    expect(model.lines).toEqual(['Aim at Rat?']);
  });

  it('changes the light when the story gets there, not before', () => {
    const phase = { moves: [{ skillId: 'attack', weight: 1 }], steel: 1, magic: 1 };
    const content = calm({
      phases: {
        rounds: 1,
        list: [
          { ...phase, background: 'lit', nears: 'It flares up.', begins: 'It is lit.' },
          { ...phase, background: 'dark', nears: 'It flickers.', begins: 'It is dark.' },
        ],
      },
    });
    const { model, listen, go } = start({ content });
    expect(model.background).toBe('lit');
    listen();
    go('ok', 'ok');
    expect(model.background).toBe('lit');
    expect(listen()).toEqual(expect.arrayContaining(['It is dark.', 'It flares up.']));
    expect(model.background).toBe('dark');
    expect(start().model.background).toBe('cellar');
  });

  it('marks who is shielded, but does not call it an ailment', () => {
    const content = calm();
    const shelter = { ...content.skills['choir'], cost: 0, effects: [{ type: 'afflict', status: 'shielded', chance: 1 }] };
    const world = {
      ...content,
      skills: { ...content.skills, smash: { ...shelter, id: 'smash', target: 'all-allies' } },
    } as GameContent;
    const party = [hero(world, 'rowan', 3, { hp: 20 }), hero(world, 'wren')];
    const { model, wait, go, pick } = start({ content: world, party, bag: { 'minor-potion': 1 } });
    wait();
    expect(model.heroes[0]?.isShielded).toBe(false);
    pick('Skills');
    go('ok');
    pick('Defend');
    wait();
    expect(model.heroes[0]).toMatchObject({ ailments: [], isShielded: true });
    expect(model.words).toContain('Shielded');
    // The cursor stands where the little shield was, so the message says it.
    pick('Items');
    go('ok');
    expect(model.lines).toEqual(['For Rowan?', 'Shielded.']);
  });

  it('spends magic, and brings the fallen back', () => {
    const content = calm();
    const party = [hero(content, 'rowan'), hero(content, 'wren', 1, { hp: 0 })];
    const { model, listen, go, session } = start({ content, party, bag: { emberwake: 1, tonic: 1 } });
    listen();
    go('down', 'ok', 'ok', 'ok');
    listen();
    expect(model.heroes[0]?.mp).toBe(7);
    go('down', 'down', 'ok', 'ok', 'ok');
    listen();
    expect(model.heroes[0]?.mp).toBe(10);
    go('down', 'down', 'ok', 'ok', 'down', 'ok');
    const told = listen().join('\n');
    expect(told).toContain('Wren gets up again!');
    expect(session.state.party[1]?.hp).toBeGreaterThan(0);
  });
});

describe('an enemy that can fly', () => {
  const base = makeContent();
  const phase = { background: 'cellar', steel: 1, magic: 1, moves: [{ skillId: 'rear-up', weight: 1 }] };
  const list = [
    { ...phase, nears: 'It comes lower.', begins: 'It lands.' },
    { ...phase, background: 'sky', high: 2, nears: 'It spreads its wings.', begins: 'It takes off!' },
  ];
  const attack = base.skills['attack'] as Skill;
  const flying = (skills: readonly string[] = ['smash', 'bolt', 'mend'], ...others: string[]) => {
    const content = makeContent({
      enemies: { ...base.enemies, Bird: { ...base.enemies['Rat'], id: 'Bird', name: 'Bird', hp: 900, agility: 0, phases: { rounds: 2, list } } as Enemy },
      skills: {
        ...base.skills,
        bolt: { ...attack, id: 'bolt', name: 'Bolt', description: 'Lightning.', effects: [{ type: 'blast', amount: 9, perWisdom: 0, element: 'storm' }] },
      },
      heroes: {
        rowan: { ...base.heroes['rowan'], skills: skills.map((skillId) => ({ level: 1, skillId })) } as never,
        wren: { ...base.heroes['wren'], skills: [] } as never,
      },
    });
    const party = ['rowan', 'wren'].map((id) => hero(content, id, 9, { hp: 90, mp: 20 }));
    const wren = party[1] as Hero;
    const archer = { ...wren, gear: { ...wren.gear, weapon: newPiece('bow') } };
    const game = start({ foes: ['Bird', ...others], content, party: [party[0] as Hero, archer], bag: { 'minor-potion': 1 } });
    /** Lets everybody stand guard for a round. */
    const wait = (): string[] => {
      const told: string[] = [];
      for (const _hero of party) {
        game.pick('Defend');
        told.push(...game.listen());
      }
      return told;
    };
    game.listen();
    return { ...game, wait };
  };
  const reasons = (model: BattleModel) =>
    (model.menu?.items ?? []).flatMap(({ label, reason }) => (reason === undefined ? [] : [`${label}: ${reason}`]));

  it('takes off when the story gets there, and looks like it', () => {
    const { model, wait } = flying();
    expect(model.foes[0]).toMatchObject({ picture: 'Bird', isHigh: false, ailments: [] });
    wait();
    expect(model.foes[0]?.isHigh).toBe(false);
    wait();
    expect(model.foes[0]).toMatchObject({ picture: 'Bird-high', isHigh: true });
    expect(model.foes[0]?.ailments).toContain('In the air');
    expect(model.background).toBe('sky');
  });

  it('is out of reach for some, who are told so before they try', () => {
    const { model, go, wait } = flying();
    expect(reasons(model)).toEqual([]);
    wait();
    wait();
    expect(reasons(model)).toEqual(['Attack: Rowan cannot reach that high.']);
    expect(model.lines).toEqual(['Rowan cannot reach that high.']);
    go('down');
    expect(model.lines).toEqual(['Whoever can reach the first enemy strikes. The others defend.']);
    go('down', 'ok');
    expect(reasons(model)).toEqual(['smash:  It does not get up there.']);
    go('down', 'ok');
    expect(model.lines[0]).toBe('Aim at Bird?');
    expect(model.lines[1]?.toLowerCase()).toContain('in the air');
    expect(model.words).toContain('in the air');
  });

  it('can be struck by those who reach it while the others defend', () => {
    const { session, go, wait } = flying();
    wait();
    wait();
    const orders = vi.spyOn(session, 'do');
    go('down', 'ok');
    expect(orders).toHaveBeenCalledWith({
      type: 'fight',
      orders: [{ type: 'guard' }, { type: 'skill', skillId: 'attack', target: 0 }],
      difficulty: 'normal',
    });
  });

  it('cannot be struck by anybody without a bow', () => {
    const { model, session, wait } = flying();
    Object.assign(session.state.party[1]?.gear as object, { weapon: newPiece('sword') });
    wait();
    wait();
    expect(reasons(model)).toContain('All attack: Nobody can reach that high.');
  });

  it('does not keep anybody from striking those who stay on the ground', () => {
    const { model, wait } = flying(['smash'], 'Rat');
    wait();
    wait();
    expect(reasons(model)).toEqual([]);
  });

  it('stands in the way of everybody at once when nobody reaches it, whoever is behind it', () => {
    const { model, session, wait } = flying(['smash'], 'Rat');
    Object.assign(session.state.party[1]?.gear as object, { weapon: newPiece('sword') });
    wait();
    wait();
    expect(reasons(model)).toEqual(['All attack: Nobody can reach that high.']);
  });

  it('is on the ground again when it is beaten up there', () => {
    const { model, session, go, listen, wait, pick } = flying();
    wait();
    wait();
    Object.assign(session.state.battle?.foes[0] as object, { hp: 1 });
    go('down', 'down', 'ok', 'down', 'ok', 'ok');
    listen();
    pick('Defend');
    listen();
    expect(model.foes[0]).toMatchObject({ picture: 'Bird', isHigh: false, isStanding: false, ailments: [] });
  });

  it('comes down early when it is hit often enough, and the light changes with it', () => {
    const { model, go, listen, wait, pick } = flying();
    wait();
    wait();
    // A bolt counts twice, which is all it takes.
    go('down', 'down', 'ok', 'down', 'ok', 'ok');
    listen();
    pick('Defend');
    expect(listen().join()).toContain('Bird is brought down');
    expect(model.foes[0]).toMatchObject({ picture: 'Bird', isHigh: false, isPreparing: false });
    expect(model.background).toBe('cellar');
  });
});

describe('the line "Same again"', () => {
  const content = calm();
  const both = (changes: Setup = {}) => {
    const party = [hero(content, 'rowan', 3), hero(content, 'wren', 3)];
    return start({ content, foes: ['Rat', 'Rat'], party, ...changes });
  };
  const HIT = { type: 'skill', skillId: 'attack', target: 0 };
  const GUARD = { type: 'guard' };

  it('comes with the second round, on top, and says what it means', () => {
    const { model, session, go, wait, pick } = both();
    wait();
    expect(labels(model)[0]).toBe('Attack');
    pick('Attack');
    go('ok');
    expect(labels(model)[0]).toBe('Attack');
    pick('Defend');
    wait();
    expect(labels(model)).toEqual(['Same again', 'Attack', 'All attack', 'Skills', 'Items', 'Defend', 'Flee']);
    expect(model.lines).toEqual(['Rowan: Attack. Wren: Defend.']);
    expect(model.words).toMatch(/^Wren, .* MP\. Rowan, .* MP\. Same again\. Rowan: Attack\. Wren: Defend\.$/);
    go('down', 'up');
    // Whoever hears it knows what it is about.
    expect(model.words).toBe('Same again. Rowan: Attack. Wren: Defend.');
    expect(model.about).toBe('');
    const orders = vi.spyOn(session, 'do');
    expect(sounds(go('ok'))).toContain('confirm');
    expect(orders).toHaveBeenCalledExactlyOnceWith({ type: 'fight', orders: [HIT, GUARD], difficulty: 'normal' });
    // It can be done again and again.
    wait();
    go('ok');
    expect(orders).toHaveBeenCalledTimes(2);
  });

  it('asks whoever cannot do it again, and only them', () => {
    const { model, session, go, wait, pick } = both({ bag: { 'minor-potion': 1 } });
    wait();
    pick('Items');
    go('ok', 'ok');
    pick('Defend');
    wait();
    expect(model.lines).toEqual(['Wren: Defend. Rowan will be asked.']);
    go('ok');
    expect(model.activeHero).toBe(0);
    expect(model.words).toMatch(/^Rowan, .* MP\. Attack$/);
    // Everybody else knows what to do already.
    expect(labels(model)).toEqual(['Attack', 'Skills', 'Items', 'Defend', 'Flee']);
    // Whoever thinks better of it begins anew.
    expect(model.canGoBack).toBe(true);
    expect(sounds(go('back'))).toEqual(['cancel']);
    expect(labels(model)[0]).toBe('Same again');
    expect(model.canGoBack).toBe(false);
    go('ok');
    const orders = vi.spyOn(session, 'do');
    go('ok', 'ok');
    expect(orders).toHaveBeenCalledExactlyOnceWith({ type: 'fight', orders: [HIT, GUARD], difficulty: 'normal' });
  });

  it('names skills and things by their names', () => {
    const { model, go, wait, pick } = both({
      bag: { 'minor-potion': 2 },
      party: [hero(content, 'rowan', 3), hero(content, 'wren', 3, { hp: 1 })],
    });
    wait();
    pick('Skills');
    go('ok', 'ok');
    pick('Items');
    go('ok', 'ok');
    wait();
    expect(model.lines).toEqual(['Rowan: smash. Wren: Minor Potion.']);
  });

  it('remembers what somebody did before falling asleep', () => {
    const { model, session, go, wait, pick } = both();
    wait();
    pick('Attack');
    go('ok');
    pick('Defend');
    const { battle } = session.state;
    Object.assign(battle?.conditions[1] as object, { sleep: 1 });
    wait();
    expect(model.lines).toEqual(['Rowan: Attack.']);
    go('ok');
    Object.assign(session.state.battle as object, { conditions: [{}, {}] });
    wait();
    expect(model.lines).toEqual(['Rowan: Attack. Wren: Defend.']);
  });

  it('is not there when there is nothing to do again', () => {
    const { model, go, wait, pick } = both({ party: [hero(content, 'rowan', 3)], bag: { 'minor-potion': 1 } });
    wait();
    pick('Items');
    go('ok', 'ok');
    wait();
    expect(labels(model)).not.toContain('Same again');
  });
});

describe('taking aim', () => {
  const aim = (beaten: Readonly<Record<string, number>>) => {
    const { model, go, wait } = start({ foes: ['Moth', 'Rat'], beaten });
    wait();
    go('ok');
    return model;
  };

  it('says what the journal knows about a creature', () => {
    const model = aim({ Moth: 3, Rat: 1 });
    expect(model.lines).toEqual(['Aim at Moth?', 'Weak to fire, resists frost.']);
    expect(model.words).toBe('Moth, weak to fire, resists frost');
    model.point('foe', 1);
    expect(model.lines).toEqual(['Aim at Rat?']);
  });

  it('gives nothing away about somebody new', () => {
    const model = aim({ Rat: 1 });
    expect(model.lines).toEqual(['Aim at Moth?']);
    expect(model.words).toBe('Moth');
  });
});

describe('holding the button down', () => {
  it('lets a battle go by quicker, but reads nothing in passing', () => {
    const count = (isHurrying: boolean): number => {
      const { model, run } = start();
      let frames = 0;
      for (; model.menu === null; frames += 1) {
        run(10, { ...IDLE, isHurrying });
      }
      return frames;
    };
    expect(count(true)).toBeLessThan(count(false) / 2);
    const content = calm({ hp: 1, defence: 0 });
    const { model, run, wait, go } = start({ content, party: [hero(content, 'rowan', 9)] });
    wait();
    go('ok', 'ok');
    wait();
    expect(model.isWaiting).toBe(true);
    run(60_000, { ...IDLE, isHurrying: true });
    expect(model.isWaiting).toBe(true);
  });
});

describe('a frozen hero', () => {
  it('is shown in the cold, and not asked for orders', () => {
    const base = makeContent();
    const content = calm({ moves: [{ skillId: 'freeze', weight: 1 }] });
    const freeze = { ...(base.skills['attack'] as Skill), id: 'freeze', effects: [{ type: 'afflict', status: 'frozen', chance: 1 }] };
    const { model, go, listen } = start({ content: { ...content, skills: { ...content.skills, freeze } as never } });
    listen();
    expect(model.heroes[0]).toMatchObject({ ailments: [], isFrozen: false });
    go('ok', 'ok');
    listen();
    expect(model.heroes[0]).toMatchObject({ ailments: ['Frozen'], isFrozen: true });
  });
});

describe('a riddle', () => {
  const asking = calm({
    riddles: {
      every: 2,
      list: [{ question: 'What has teeth?', answers: ['A comb', 'A saw', 'A king'], right: 1 }],
      right: { says: 'So it has.', gives: ['stun', 'exposed'] },
      wrong: { says: 'Closer than you think.', gives: ['roused'] },
    },
  });
  const asked = () => {
    const battle = start({ content: asking });
    battle.listen();
    expect(battle.model.isAsking).toBe(false);
    battle.go('down', 'down', 'down', 'ok');
    battle.listen();
    return battle;
  };

  it('comes between two rounds, and has to be answered', () => {
    const { model, go, session } = asked();
    expect(labels(model)).toEqual(['A comb', 'A saw', 'A king']);
    expect(model).toMatchObject({
      isAsking: true,
      lines: ['What has teeth?'],
      canGoBack: false,
      activeHero: null,
    });
    // There is no way around it, and no sound that says there was one.
    expect(go('back')).toEqual([]);
    expect(labels(model)).toHaveLength(3);
    expect(session.state.battle?.riddle).not.toBeNull();
  });

  it('is read out before its answers', () => {
    const { model, go } = asked();
    expect(model.words).toBe('What has teeth? A comb');
    expect(model.about).toBe('');
    go('down');
    expect(model.words).toBe('A saw');
    expect(model.about).toBe('What has teeth?');
  });

  it('opens an enemy to blows when the answer is right', () => {
    const { model, go, listen, session } = asked();
    expect(sounds(go('down', 'ok'))).toEqual(['cursor', 'confirm', 'secret']);
    expect(listen()).toEqual(expect.arrayContaining(['So it has. / Rat is wide open!']));
    expect(session.state.battle?.riddle).toBeNull();
    expect(model).toMatchObject({ isAsking: false, activeHero: 0 });
    expect(model.foes[0]?.ailments).toEqual(['Stunned', 'Exposed']);
    // Whoever takes aim reads the same as somebody who listens.
    go('ok');
    expect(model.lines).toEqual(['Aim at Rat?', 'Stunned and exposed.']);
    expect(model.words).toBe('Rat, Stunned, Exposed');
    go('back');
    expect(labels(model)).toContain('Attack');
  });

  it('makes an enemy stronger when it is wrong', () => {
    const { model, go, listen } = asked();
    go('ok');
    expect(listen()).toContain('Closer than you think. / Rat grows stronger!');
    expect(model.foes[0]?.ailments).toEqual(['Stronger']);
  });
});

describe('the end', () => {
  it('of a victory waits for the player, shows levels and hands on the rest', () => {
    const content = makeContent();
    const rat = { ...(content.enemies['Rat'] as GameContent['enemies'][string]), hp: 1, xp: 999 };
    const { model, listen, go, run, signals } = start({
      content: makeContent({
        enemies: { Rat: { ...rat, drop: { itemId: 'minor-potion', chance: 1 } } },
      }),
    });
    listen();
    go('ok', 'ok');
    expect(listen().at(-1)).toMatch(/Victory! \/ 999 XP and \d gold\./);
    expect(model.foes[0]?.isStanding).toBe(false);
    expect(model.isWaiting).toBe(true);
    expect(run(BEAT * 100)).toEqual([]);
    expect(model.isWaiting).toBe(true);
    expect(signals).toContainEqual({ type: 'decided' });
    go('ok');
    expect(model.lines[0]).toBe('Rowan reaches level 2!');
    // The same words as on the page for equipment.
    expect(model.lines[1]).toMatch(/^Max HP \+\d+, .*Attack \+\d+, Defence \+\d+/);
    expect(model.heroes[0]?.level).toBeGreaterThan(1);
    while (model.isWaiting) {
      go('ok');
    }
    expect(model.lines).toEqual(['Found: Minor Potion.']);
    expect(signals.at(-1)).toEqual({ type: 'over', events: [] });
    // It is over only once.
    expect(go('ok')).toEqual([]);
  });

  it('does not sound like a gift when the bag is full', () => {
    const beat = (type: 'itemGained' | 'bagFull') =>
      beatOf(makeContent(), { type, itemId: 'minor-potion', count: 1 }, () => '');
    expect(beat('itemGained').soundId).toBe('item');
    expect(beat('bagFull')).toMatchObject({
      soundId: 'no-effect',
      lines: ['You cannot carry another Minor Potion.'],
    });
  });

  it('of a defeat says what was lost', () => {
    const content = calm({ attack: 999 });
    const { listen, go, model, signals } = start({ content, gold: 40 });
    listen();
    go('down', 'down', 'down', 'ok');
    listen();
    expect(model.lines).toEqual([
      'Everything goes dark...',
      'Someone carries you back to where you last rested. 10 gold is missing.',
    ]);
    expect(model.heroes[0]?.hp).toBe(0);
    go('ok');
    const over = signals.at(-1);
    expect(over?.type === 'over' ? over.events.map(({ type }) => type) : []).toEqual(['mapChanged']);
  });

  it('can be a narrow escape', () => {
    const { listen, go, signals } = start({ party: [hero(makeContent(), 'rowan', 40)] });
    let told = listen();
    for (let round = 0; round < 20 && !told.includes('You get away!'); round += 1) {
      go('up', 'ok');
      told = listen();
    }
    expect(told).toContain('You get away!');
    expect(signals.at(-1)?.type).toBe('over');
  });
});
