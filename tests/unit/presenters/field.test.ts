import { describe, expect, it } from 'vitest';

import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import type { GameContent } from '../../../src/content/types';
import { DialogueModel } from '../../../src/game/presenters/dialogue';
import {
  FieldModel,
  messageOf,
  STEP_MS,
  type FieldInput,
  type FieldSignal,
} from '../../../src/game/presenters/field';
import { makeContent, makeState } from '../../helpers/world';

const IDLE: FieldInput = { direction: null, pressed: null, confirm: false, cancel: false };
const OK: FieldInput = { ...IDLE, confirm: true };
const BACK: FieldInput = { ...IDLE, cancel: true };
const go = (direction: NonNullable<FieldInput['direction']>): FieldInput => ({
  ...IDLE,
  direction,
  pressed: direction,
});

const start = (
  changes: Partial<GameState> = {},
  events: readonly GameEvent[] = [],
  content: GameContent = makeContent(),
) => {
  const model = new FieldModel(
    content,
    { state: makeState(content, changes), events },
    'rowan',
    new DialogueModel({}, 100),
  );
  const run = (ms: number, input: FieldInput = IDLE): readonly FieldSignal[] =>
    model.update(ms, input, Infinity);
  return { model, run };
};

const run16 = (changes: Partial<GameState>, input: FieldInput): readonly FieldSignal[] =>
  start(changes).run(16, input);

const at = (x: number, y: number, facing: 'up' | 'down' | 'left' | 'right') => ({
  position: { mapId: 'field', x, y, facing },
});

const sounds = (signals: readonly FieldSignal[]): string[] =>
  signals.flatMap((signal) => (signal.type === 'sound' ? [signal.soundId] : []));

describe('walking', () => {
  it('moves smoothly from square to square', () => {
    const { model, run } = start(at(2, 1, 'down'));
    expect(model.isFree).toBe(true);
    run(16, go('down'));
    expect(model.isFree).toBe(false);
    expect(model.hero).toMatchObject({ x: 32, y: 16, facing: 'down', frame: 2 });
    run(STEP_MS / 2, IDLE);
    expect(model.hero).toMatchObject({ x: 32, y: 24, frame: 0 });
    run(STEP_MS / 2, IDLE);
    expect(model.hero).toMatchObject({ x: 32, y: 32, frame: 0 });
    expect(model.isFree).toBe(true);
  });

  it('carries spare time into the next step', () => {
    const { model, run } = start(at(2, 0, 'down'));
    run(16, go('down'));
    run(STEP_MS + 40, go('down'));
    expect(model.hero.y).toBe(16 + (40 / STEP_MS) * 16);
    expect(model.hero.frame).toBe(1);
  });

  it('bumps once, however long the key is held', () => {
    const { run } = start(at(2, 1, 'down'));
    expect(sounds(run(16, go('left')))).toEqual(['bump']);
    expect(sounds(run(16, go('left')))).toEqual([]);
    run(16);
    expect(sounds(run(16, go('left')))).toEqual(['bump']);
  });

  it('waits for the screen before arriving on another map', () => {
    const { model, run } = start(at(0, 2, 'down'));
    run(16, go('down'));
    expect(model.map.id).toBe('field');
    const signals = run(STEP_MS);
    expect(signals).toEqual([{ type: 'sound', soundId: 'door' }, { type: 'mapChanged' }]);
    expect(model.map.id).toBe('shed');
    expect(model.isTravelling).toBe(true);
    expect(run(1000, go('right'))).toEqual([]);
    model.arrive();
    expect(model.isFree).toBe(true);
    expect(model.hero).toMatchObject({ x: 16, y: 16, facing: 'up' });
  });
});

describe('buttons', () => {
  const opensMenu = (signals: readonly FieldSignal[]): boolean =>
    signals.some(({ type }) => type === 'menuOpened');

  it('open the menu when the hero stands still', () => {
    expect(run16(at(2, 1, 'down'), BACK)).toEqual([{ type: 'menuOpened' }]);
  });

  it('pressed during a step open the menu after it, even while a direction is held', () => {
    const { model, run } = start(at(2, 0, 'down'));
    run(16, go('down'));
    expect(opensMenu(run(16, { ...go('down'), cancel: true }))).toBe(false);
    expect(opensMenu(run(STEP_MS, go('down')))).toBe(true);
    expect(model.isFree).toBe(true);
    expect(opensMenu(run(16, go('down')))).toBe(false);
    expect(model.isFree).toBe(false);
  });

  it('pressed during a step talk after it', () => {
    const { model, run } = start(at(2, 0, 'right'));
    run(16, go('right'));
    run(16, { ...go('right'), confirm: true });
    run(STEP_MS, go('right'));
    expect(model.dialogue.isOpen).toBe(true);
  });

  it('are forgotten when the step leads somewhere else', () => {
    const { model, run } = start(at(0, 2, 'down'));
    run(16, go('down'));
    run(16, BACK);
    run(STEP_MS);
    model.arrive();
    expect(opensMenu(run(16))).toBe(false);
  });

  it('for going back read on, but leave a question open', () => {
    const { model, run } = start(at(2, 1, 'down'), [
      { type: 'said', speaker: null, text: 'Hi.' },
      { type: 'asked', speaker: null, text: 'Well?', options: ['Yes', 'No'] },
    ]);
    run(16);
    run(16);
    run(16, BACK);
    expect(model.dialogue.pageText).toBe('Well?');
    run(16);
    run(16, BACK);
    expect(model.dialogue.menu?.selected.label).toBe('Yes');
  });
});

describe('the screen', () => {
  it('follows the middle of the hero', () => {
    // The whole field fits on the screen, so it stands in the middle.
    expect(start(at(2, 1, 'down')).model.scroll).toEqual({ x: -144, y: -76 });
  });

  it('names the place once it can be seen and nobody is about to speak', () => {
    const talking = start({ ...at(2, 1, 'down'), script: { scriptId: 'opening', line: 0 } }, [
      { type: 'said', speaker: null, text: 'Hi.' },
    ]);
    expect(talking.model.place).toBeNull();
    talking.run(16);
    expect(talking.model.place?.id).toBe('field');

    const leaving = start(at(0, 2, 'down'));
    leaving.run(16, go('down'));
    expect(leaving.model.place?.id).toBe('field');
    leaving.run(STEP_MS);
    expect(leaving.model.place).toBeNull();
    leaving.model.arrive();
    expect(leaving.model.place?.id).toBe('shed');
  });
});

describe('talking', () => {
  it('plays the opening', () => {
    const { model, run } = start(at(2, 1, 'down'), [{ type: 'said', speaker: 'Pip', text: 'Hi.' }]);
    expect(model.isFree).toBe(false);
    run(16);
    expect(model.dialogue.pageText).toBe('Hi.');
    expect(sounds(run(16))).toEqual([]);
  });

  it('shows who can be spoken to, turns them and turns them back', () => {
    const { model, run } = start(at(3, 0, 'right'));
    expect(model.listener?.id).toBe('smith');
    expect(sounds(run(16, OK))).toEqual([]);
    expect(model.listener).toBeNull();
    expect(model.actors[0]).toMatchObject({ id: 'smith', facing: 'left' });
    expect(sounds(run(16))).toEqual(['speak']);
    expect(sounds(run(16, go('down')))).toEqual(['cursor']);
    expect(sounds(run(16, go('left')))).toEqual([]);
    expect(sounds(run(16, OK))).toEqual(['confirm']);
    expect(model.dialogue.pageText).toBe('Bad.');
    run(16);
    run(16, OK);
    expect(model.dialogue.isOpen).toBe(false);
    expect(model.actors[0]?.facing).toBe('up');
    expect(model.isFree).toBe(true);
  });

  it('shows the rest of a text at the first press', () => {
    const { model } = start(at(2, 1, 'down'), [{ type: 'said', speaker: null, text: 'A long text.' }]);
    model.update(16, IDLE, 20);
    model.update(16, OK, 20);
    expect(model.dialogue.lines).toEqual(['A long text.']);
    expect(model.dialogue.isOpen).toBe(true);
  });

  it('moves the cursor up as well', () => {
    const { model, run } = start(at(3, 0, 'right'));
    run(16, OK);
    run(16);
    run(16, go('up'));
    expect(model.dialogue.menu?.index).toBe(1);
  });

  it('shows who can be spoken to across a counter', () => {
    expect(start(at(4, 2, 'up')).model.listener?.id).toBe('smith');
  });

  it('has nobody to talk to in an empty field', () => {
    const { model, run } = start(at(2, 1, 'down'));
    expect(model.listener).toBeNull();
    expect(run(16, OK)).toEqual([]);
    expect(model.isFree).toBe(true);
  });
});

describe('finding things', () => {
  it('says what was found, and lets the map change', () => {
    const { model, run } = start(at(3, 2, 'up'));
    expect(run(16, OK)).toEqual([{ type: 'propsChanged' }]);
    expect(model.dialogue.pageText).toBe('Found: Minor Potion.');
    expect(model.state.bag).toEqual({ 'minor-potion': 1 });
  });

  it('says when the bag is full', () => {
    const { model, run } = start({ ...at(3, 2, 'up'), bag: { 'minor-potion': 2 } });
    run(16, OK);
    expect(model.dialogue.pageText).toBe('You cannot carry another Minor Potion.');
  });

  it('takes a break when the script does', () => {
    const { model, run } = start(at(2, 3, 'down'));
    run(16, go('right'));
    expect(run(STEP_MS)).toEqual([{ type: 'propsChanged' }, { type: 'sound', soundId: 'door' }]);
    expect(model.isFree).toBe(false);
    run(300);
    expect(model.isFree).toBe(false);
    run(200);
    expect(model.isFree).toBe(true);
    // The child is gone now.
    expect(model.actors.map(({ id }) => id)).toEqual(['smith']);
  });
});

describe('messageOf', () => {
  const { items } = makeContent();

  it('counts what was found', () => {
    expect(messageOf({ type: 'itemGained', itemId: 'minor-potion', count: 2 }, items)?.text).toBe(
      'Found: Minor Potion (2).',
    );
  });

  it.each<GameEvent>([
    { type: 'moved', from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, direction: 'right' },
    { type: 'blocked', direction: 'up' },
    { type: 'mapChanged', to: { mapId: 'shed', x: 0, y: 0, facing: 'up' } },
    { type: 'actorTurned', actorId: 'smith', direction: 'up' },
    { type: 'scriptStarted', scriptId: 'talk' },
    { type: 'flagChanged', flag: 'found', isSet: true },
    { type: 'soundPlayed', soundId: 'door' },
    { type: 'waited', ms: 1 },
    { type: 'scriptEnded', scriptId: 'talk' },
  ])('has no words for $type', (event) => {
    expect(messageOf(event, items)).toBeNull();
  });
});
