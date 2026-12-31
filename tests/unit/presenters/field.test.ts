import { describe, expect, it } from 'vitest';

import type { Gear } from '../../../src/core/items/bag';
import { newHero, newPiece, type Hero } from '../../../src/core/party/hero';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import type { WorldMap } from '../../../src/core/world/map';
import type { GameContent } from '../../../src/content/types';
import { DialogueModel } from '../../../src/game/presenters/dialogue';
import {
  FieldModel,
  messageOf,
  REST_MS,
  SLIDE_MS,
  STEP_MS,
  type FieldInput,
  type FieldSignal,
} from '../../../src/game/presenters/field';
import { Session } from '../../../src/game/presenters/session';
import { parseScripts } from '../../../tools/content/scripts';
import { FIELD, makeContent, makeState, map } from '../../helpers/world';

const IDLE: FieldInput = { direction: null, pressed: null, confirm: false, cancel: false, map: false };
const OK: FieldInput = { ...IDLE, confirm: true };
const BACK: FieldInput = { ...IDLE, cancel: true };
const MAP: FieldInput = { ...IDLE, map: true };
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
  const session = new Session(content, makeState(content, changes));
  const model = new FieldModel(session, events, new DialogueModel({}, 100));
  const run = (ms: number, input: FieldInput = IDLE): readonly FieldSignal[] =>
    model.update(ms, input, { lettersPerSecond: Infinity, encounterRate: 1 });
  return { model, run, session };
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
    expect(model.isQuiet).toBe(true);
    expect(model.hero).toMatchObject({ x: 32, y: 16, facing: 'down', frame: 2 });
    run(STEP_MS / 2, IDLE);
    expect(model.hero).toMatchObject({ x: 32, y: 24, frame: 0 });
    run(STEP_MS / 2, IDLE);
    expect(model.hero).toMatchObject({ x: 32, y: 32, frame: 0 });
    expect(model.isFree).toBe(true);
  });

  it('has no time for signs while the story comes to its end', () => {
    const ending = { id: 'one', name: 'One', about: '', clue: '', seen: 'seen-one', now: 'now-one' };
    const content = makeContent({ endings: [ending] });
    expect(start({ flags: { 'seen-one': true } }, [], content).model.hasTimeForSigns).toBe(true);
    const { model } = start({ flags: { 'seen-one': true, 'now-one': true } }, [], content);
    expect(model.isQuiet).toBe(true);
    expect(model.hasTimeForSigns).toBe(false);
  });

  it('lets a sign make way for somebody at the top', () => {
    // A small map lies in the middle of the screen, and this one goes on for longer than that.
    expect(start(at(2, 1, 'down')).model.isSignBelow).toBe(false);
    const { maps } = makeContent();
    const { field } = maps as { readonly field: WorldMap };
    const high = makeContent({ maps: { ...maps, field: { ...field, height: 40 } } });
    expect(start(at(2, 1, 'down'), [], high).model.isSignBelow).toBe(true);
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

describe('ice', () => {
  const pond = map(`
id: pond
name: Pond
music: calm
ground: |2
  ,----,
  ,,,,,,
`);
  const world = makeContent({ maps: { ...makeContent().maps, pond } });
  const onPond = (x: number, facing: 'left' | 'right' = 'right') => ({
    position: { mapId: 'pond', x, y: 0, facing },
    party: ['rowan', 'wren'].map((id) => newHero(world, id)),
  });

  it('is slid over in one go, faster than on foot and without moving the feet', () => {
    const { model, run } = start(onPond(0), [], world);
    run(16, go('right'));
    // The first step is a step like any other.
    run(STEP_MS / 4);
    expect(model.hero.frame).not.toBe(0);
    expect(sounds(run((STEP_MS * 3) / 4))).toEqual(['slide']);
    run(SLIDE_MS / 4);
    expect(model.hero).toMatchObject({ x: 20, frame: 0 });
    // The first companion still comes over the snow.
    expect(model.followers[0]?.frame).not.toBe(0);
    expect(model.isFree).toBe(false);
    expect(sounds(run(SLIDE_MS))).toEqual([]);
    expect(model.hero).toMatchObject({ x: 36, frame: 0 });
    expect(model.followers[0]).toMatchObject({ x: 20, frame: 0 });
    run(SLIDE_MS);
    run(SLIDE_MS);
    run(SLIDE_MS);
    expect(model.hero.x).toBe(80);
    expect(model.isFree).toBe(true);
  });

  it('makes its sound again with the next slide', () => {
    const { run } = start(onPond(5, 'left'), [], world);
    run(16, go('left'));
    expect(sounds(run(STEP_MS))).toEqual(['slide']);
    for (let square = 0; square < 4; square += 1) {
      run(SLIDE_MS);
    }
    run(16, go('right'));
    expect(sounds(run(STEP_MS))).toEqual(['slide']);
  });
});

describe('buttons', () => {
  const opensMenu = (signals: readonly FieldSignal[], page = 'menu'): boolean =>
    signals.some((signal) => signal.type === 'menuOpened' && signal.page === page);

  it('open the menu when the hero stands still', () => {
    expect(run16(at(2, 1, 'down'), BACK)).toEqual([{ type: 'menuOpened', page: 'menu' }]);
    expect(run16(at(2, 1, 'down'), MAP)).toEqual([{ type: 'menuOpened', page: 'map' }]);
  });

  it('pressed during a step open the menu after it, even while a direction is held', () => {
    const { model, run } = start(at(2, 0, 'down'));
    run(16, go('down'));
    expect(opensMenu(run(16, { ...go('down'), cancel: true }))).toBe(false);
    expect(opensMenu(run(STEP_MS, go('down')))).toBe(true);
    run(16, go('up'));
    expect(opensMenu(run(16, { ...go('up'), map: true }), 'map')).toBe(false);
    expect(opensMenu(run(STEP_MS, go('up')), 'map')).toBe(true);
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
    const pace = { lettersPerSecond: 20, encounterRate: 1 };
    model.update(16, IDLE, pace);
    model.update(16, OK, pace);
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

/** Steps onto a square that starts a script. */
const scripted = (script: string, changes: Partial<GameState> = {}) => {
  const base = makeContent();
  const field = map(FIELD.replace('on: touch, script: leave', `on: touch, script: ${script}`));
  const content = makeContent({ maps: { ...base.maps, field } });
  const game = start({ ...at(2, 3, 'down'), ...changes }, [], content);
  game.run(16, go('right'));
  return { ...game, signals: game.run(STEP_MS) };
};

describe('going somewhere else', () => {
  const types = (signals: readonly FieldSignal[]): string[] => signals.map(({ type }) => type);

  it('waits while a shop is open, and then reads on', () => {
    const { model, run, signals } = scripted('trade');
    expect(signals).toEqual([{ type: 'pageOpened', page: 'shop' }]);
    expect(run(1000, OK)).toEqual([]);
    model.comeBack();
    run(16);
    expect(model.dialogue.pageText).toBe('Come again.');
    run(16, OK);
    expect(types(run(16))).toEqual(['saveDue']);
    expect(types(run(16))).toEqual([]);
  });

  it('waits at a forge', () => {
    const { model, run, signals } = scripted('anvil');
    expect(signals).toEqual([{ type: 'pageOpened', page: 'forge' }]);
    model.comeBack();
    run(16);
    expect(model.dialogue.pageText).toBe('Come back soon.');
  });

  it('waits at a shrine that leads to others, and goes on where the party is then', () => {
    const { model, run, session, signals } = scripted('journey', { flags: { found: true } });
    expect(signals).toEqual([{ type: 'pageOpened', page: 'travel' }]);
    session.do({ type: 'travel', placeId: 'shed' });
    expect(model.map.id).toBe('field');
    model.comeBack();
    expect(model.map.id).toBe('shed');
    expect(model.followers).toEqual([]);
    expect(types(run(16))).toEqual(['saveDue']);
    expect(model.isFree).toBe(true);
  });

  it('waits for a name, and then shows what the name has done', () => {
    const { model, run, session, signals } = scripted('riddle-me');
    expect(signals).toEqual([{ type: 'pageOpened', page: 'spell' }]);
    model.comeBack(session.do({ type: 'spell', word: 'REX' }));
    run(16);
    expect(model.dialogue.pageText).toBe('It looks up.');
    run(16, OK);
    run(16);
    expect(model.isFree).toBe(true);
  });

  it('waits while the credits roll', () => {
    const { model, run, signals } = scripted('the-end');
    expect(signals).toEqual([{ type: 'pageOpened', page: 'credits' }]);
    model.comeBack();
    run(16);
    expect(model.dialogue.pageText).toBe('Once more.');
  });

  it('reads on when nobody wants to go anywhere', () => {
    const { model, run } = scripted('journey');
    model.comeBack();
    run(16);
    expect(model.dialogue.pageText).toBe('You stay.');
  });

  it('waits while a battle is fought, and shows what is left of it', () => {
    const { model, run, session, signals } = scripted('duel');
    expect(signals).toMatchObject([{ type: 'battleOpened', start: { type: 'battleStarted' } }]);
    expect(run(1000, OK)).toEqual([]);
    while (session.state.battle !== null) {
      session.do({ type: 'fight', orders: [{ type: 'skill', skillId: 'attack', target: 0 }] });
    }
    model.comeBack([{ type: 'said', speaker: null, text: 'Phew.' }]);
    run(16);
    expect(model.dialogue.pageText).toBe('Phew.');
    run(16, OK);
    expect(model.dialogue.pageText).toBe('You won.');
  });

  it('comes back to another map after a defeat', () => {
    const shrine = { mapId: 'shed', x: 1, y: 1, facing: 'down' } as const;
    const { model, run, session } = scripted('duel', { shrine });
    session.do({ type: 'fight', orders: [{ type: 'guard' }] });
    const state = { ...session.state, party: session.state.party.map((hero) => ({ ...hero, hp: 1 })) };
    const doomed = new Session(session.content, state);
    const field = new FieldModel(doomed, [], new DialogueModel({}, 100));
    let events: readonly GameEvent[] = [];
    while (doomed.state.battle !== null) {
      events = doomed.do({ type: 'fight', orders: [{ type: 'guard' }] });
    }
    field.comeBack(events.slice(events.findIndex(({ type }) => type === 'battleEnded') + 1));
    expect(field.map.id).toBe('shed');
    expect(field.isTravelling).toBe(false);
    expect(run(16)).toEqual([]);
    expect(model.map.id).toBe('field');
  });

  it('sleeps for a while and wakes up rested', () => {
    const { model, run, signals } = scripted('bed', { gold: 7 });
    expect(signals).toEqual([{ type: 'sound', soundId: 'coin' }, { type: 'rested' }]);
    expect(run(REST_MS - 1, OK)).toEqual([]);
    expect(model.isFree).toBe(false);
    run(2);
    expect(types(run(16))).toEqual(['saveDue']);
    expect(model.state.gold).toBe(2);
  });

  it('says how much gold was found, and when the bitterroot wears off', () => {
    const { model } = scripted('purse');
    expect(model.dialogue.pageText).toBe('You get 30 gold.');
    const wild = map(FIELD.replace('name: Field', 'name: Field\nzones: { grass: wilds }'));
    const content = makeContent({ maps: { ...makeContent().maps, field: wild } });
    const smelly = start({ ...at(2, 1, 'down'), repellent: 1 }, [], content);
    smelly.run(16, go('down'));
    smelly.run(STEP_MS);
    expect(smelly.model.dialogue.pageText).toBe('The smell of bitterroot has worn off.');
  });

  it('makes no sound of a door when it only sets the scene again', () => {
    expect(scripted('reset').signals).toEqual([{ type: 'mapChanged' }]);
  });

  it('says what a smith has made of an old piece', () => {
    const { model } = scripted('mending', { bag: { relic: 1 } });
    expect(model.dialogue.pageText).toBe('Forged: sword.');
    const hammer = { itemId: 'hammer', level: 2, temper: null };
    const party = makeState(makeContent()).party.map((one) => ({ ...one, gear: { ...one.gear, weapon: hammer } }));
    const { model: kept } = scripted('mending', { bag: { relic: 1 }, party });
    expect(kept.dialogue.pageText).toBe('Forged: sword +2.');
  });

  it('is worth a save', () => {
    const { model, run } = start(at(0, 2, 'down'));
    run(16, go('down'));
    run(STEP_MS);
    model.arrive();
    expect(types(run(16))).toEqual(['saveDue']);
  });
});

describe('a scene', () => {
  const smith = (model: FieldModel) => model.actors.find(({ id }) => id === 'smith');

  it('leads people where it needs them, and puts them back in the end', () => {
    const { model, run, signals } = scripted('drama');
    expect(signals).toEqual([{ type: 'musicChanged' }]);
    expect(model.music).toBeNull();
    expect(smith(model)).toMatchObject({ x: 64, y: 0, facing: 'left', frame: 1 });
    expect(run(STEP_MS * 0.75, OK)).toEqual([]);
    expect(smith(model)).toMatchObject({ x: 52, frame: 0 });
    run(STEP_MS / 2);
    expect(smith(model)).toMatchObject({ x: 44, facing: 'left', frame: 2 });
    expect(model.isFree).toBe(false);
    run(STEP_MS);
    expect(smith(model)).toMatchObject({ facing: 'up' });
    expect(run(STEP_MS)).toEqual([
      { type: 'shook', ms: 300 },
      { type: 'flashed', ms: 200 },
      { type: 'musicChanged' },
      { type: 'pageOpened', page: 'chapter' },
    ]);
    expect(smith(model)).toMatchObject({ x: 32, y: -16, facing: 'up', frame: 0 });
    expect(model.music).toBe('calm');
    model.comeBack();
    expect(run(16)).toEqual([{ type: 'musicChanged' }, { type: 'saveDue' }]);
    expect(smith(model)).toMatchObject({ x: 64, y: 0, facing: 'up' });
    expect(model.music).toBe('calm');
  });

  it('looks at what matters, and leaves the box where it does not hide it', () => {
    const base = makeContent();
    const rows = (row: string): string => `$1${`  ${row}\n`.repeat(40)}`;
    const field = map(
      FIELD.replace(/(ground: [|]2\n)[^]*?(?=props)/, rows(',,,,,,'))
        .replace(/(props: [|]2\n)[^]*?(?=people)/, rows('......'))
        .replace(/spots:[^]*/, 'spots:\n  - { id: trap, at: [3, 20], on: touch, script: view }\n'),
    );
    const scripts = parseScripts('view.yaml', 'view:\n  - look: up 3\n  - A dragon!\n  - look: hero\n  - Phew.\n');
    const content = makeContent({ maps: { ...base.maps, field }, scripts: { ...base.scripts, ...scripts } });
    const { model, run } = start(at(2, 20, 'right'), [], content);
    const { y } = model.scroll;
    run(16, go('right'));
    run(STEP_MS);
    expect(model.dialogue.pageText).toBe('A dragon!');
    run(STEP_MS / 2);
    expect(model.scroll.y).toBe(y - 8);
    run(STEP_MS * 5);
    expect(model.scroll.y).toBe(y - 48);
    expect(model.isBoxOnTop).toBe(false);
    run(16, OK);
    run(STEP_MS * 5);
    expect(model.scroll.y).toBe(y);
  });

  it('is over when a defeat leads somewhere else', () => {
    const shrine = { mapId: 'shed', x: 1, y: 1, facing: 'down' } as const;
    const party = makeState(makeContent()).party.map((hero) => ({ ...hero, hp: 1 }));
    const { model, run, session } = scripted('last-stand', { shrine, party });
    expect(run(STEP_MS)).toMatchObject([{ type: 'battleOpened' }]);
    expect(model.music).toBeNull();
    while (session.state.battle !== null) {
      session.do({ type: 'fight', orders: [{ type: 'guard' }] });
    }
    model.comeBack();
    expect(model.map.id).toBe('shed');
    expect(model.music).toBe('calm');
  });
});

describe('companions', () => {
  const content = makeContent();
  const party = ['rowan', 'wren', 'rowan'].map((id) => newHero(content, id));
  const squares = (model: FieldModel) =>
    model.followers.map(({ x, y, facing }) => [x / 16, y / 16, facing]);

  it('step out from behind the hero, one after the other', () => {
    const { model, run } = start({ ...at(2, 0, 'down'), party });
    expect(model.followers).toEqual([]);
    run(16, go('down'));
    // The first one waits where the hero was and looks after them.
    expect(squares(model)).toEqual([[2, 0, 'down']]);
    expect(model.followers[0]).toMatchObject({ id: 'follower-wren', sprite: 'pip', frame: 0 });
    run(STEP_MS, IDLE);
    run(16, go('down'));
    run(STEP_MS / 2, IDLE);
    expect(squares(model)).toEqual([
      [2, 0.5, 'down'],
      [2, 0, 'down'],
    ]);
    expect(model.followers.map(({ frame }) => frame)).toEqual([model.hero.frame, 0]);
    run(STEP_MS / 2, IDLE);
    expect(squares(model)).toEqual([
      [2, 1, 'down'],
      [2, 0, 'down'],
    ]);
  });

  it('look different in clothes that can be seen from far away', () => {
    const robe = { ...content.items['vest'], id: 'robe', look: 'king' } as Gear;
    const dressed = { ...content, items: { ...content.items, robe } };
    const wear = (id: string, armour: string) => ({
      ...newHero(content, id),
      gear: { ...newHero(content, id).gear, armour: newPiece(armour) },
    });
    const sprites = (...heroes: readonly Hero[]): readonly string[] => {
      const { model, run } = start({ ...at(2, 0, 'down'), party: heroes }, [], dressed);
      run(16, go('down'));
      return [model.hero.sprite, model.followers[0]?.sprite ?? ''];
    };
    expect(sprites(wear('rowan', 'vest'), wear('wren', 'robe'))).toEqual(['rowan', 'king']);
    expect(sprites(wear('rowan', 'robe'), wear('wren', 'vest'))).toEqual(['king', 'pip']);
  });

  it('go around corners in the footsteps of the one in front, and stand still with the hero', () => {
    const { model, run } = start({ ...at(2, 0, 'down'), party });
    for (const direction of ['down', 'down', 'left'] as const) {
      run(16, go(direction));
      run(STEP_MS, IDLE);
    }
    expect([model.hero.x / 16, model.hero.y / 16]).toEqual([1, 2]);
    expect(squares(model)).toEqual([
      [2, 2, 'down'],
      [2, 1, 'down'],
    ]);
    // Bumping into the tree moves nobody.
    run(16, go('up'));
    expect(squares(model)).toEqual([
      [2, 2, 'down'],
      [2, 1, 'down'],
    ]);
    expect(model.followers.map(({ frame }) => frame)).toEqual([0, 0]);
  });

  it('never stand in the way', () => {
    const { model, run } = start({ ...at(2, 0, 'down'), party });
    run(16, go('down'));
    run(STEP_MS, IDLE);
    run(16, go('up'));
    run(STEP_MS, IDLE);
    expect([model.hero.x / 16, model.hero.y / 16]).toEqual([2, 0]);
    expect(squares(model)[0]).toEqual([2, 1, 'down']);
  });

  it('gather behind the hero again after a door, and after a lost battle', () => {
    const { model, run } = start({ ...at(1, 3, 'left'), party });
    run(16, go('left'));
    run(STEP_MS, IDLE);
    expect(model.map.id).toBe('shed');
    expect(model.followers).toEqual([]);
    model.arrive();
    run(16, go('up'));
    run(STEP_MS, IDLE);
    expect(model.followers).toHaveLength(1);

    const base = makeContent();
    const scripts = { ...base.scripts, leave: base.scripts['last-stand'] ?? [] };
    const lost = start(
      {
        ...at(2, 2, 'down'),
        party: party.map((one) => ({ ...one, hp: 1 })),
        shrine: { mapId: 'shed', x: 1, y: 1, facing: 'down' },
      },
      [],
      makeContent({ scripts }),
    );
    lost.run(16, go('down'));
    lost.run(STEP_MS, IDLE);
    lost.run(16, go('right'));
    lost.run(STEP_MS * 3, IDLE);
    lost.run(STEP_MS, IDLE);
    expect(lost.model.followers).toHaveLength(2);
    while (lost.session.state.battle !== null) {
      lost.session.do({ type: 'fight', orders: party.map(() => ({ type: 'guard' })) });
    }
    lost.model.comeBack();
    expect(lost.model.map.id).toBe('shed');
    expect(lost.model.followers).toEqual([]);
  });

  it('gather behind the hero also when the last shrine is on the same map', () => {
    const base = makeContent();
    const scripts = { ...base.scripts, leave: base.scripts['last-stand'] ?? [] };
    const { model, session, run } = start(
      {
        ...at(2, 2, 'down'),
        party: party.map((one) => ({ ...one, hp: 1 })),
        shrine: { ...at(2, 0, 'down').position },
      },
      [],
      makeContent({ scripts }),
    );
    run(16, go('down'));
    run(STEP_MS, IDLE);
    run(16, go('right'));
    run(STEP_MS * 3, IDLE);
    run(STEP_MS, IDLE);
    expect(model.followers).toHaveLength(2);
    let events: readonly GameEvent[] = [];
    while (session.state.battle !== null) {
      events = session.do({ type: 'fight', orders: party.map(() => ({ type: 'guard' })) });
    }
    model.comeBack(events.slice(events.findIndex(({ type }) => type === 'battleEnded') + 1));
    expect(session.state.position).toMatchObject({ x: 2, y: 0 });
    expect(model.followers).toEqual([]);
  });

  it('are out of sight aboard a ship', () => {
    const sea = map('id: sea\nname: Sea\nmusic: calm\ntravel: ship\nground: |2\n  ~~~\n  ~~~\n  ~~~\n');
    const world = makeContent({ maps: { ...content.maps, sea } });
    const { model, run } = start({ position: { mapId: 'sea', x: 2, y: 0, facing: 'down' }, party }, [], world);
    run(16, go('down'));
    expect(model.hero).toMatchObject({ sprite: 'ship', isAfloat: true });
    expect(model.followers).toEqual([]);
  });

  it('are welcomed with a few notes', () => {
    const { model, run } = start({}, [{ type: 'joined', heroId: 'wren' }]);
    expect(sounds(run(16))).toContain('level-up');
    expect(model.dialogue.pageText).toBe('Wren joins you!');
  });
});

describe('messageOf', () => {
  const content = makeContent();

  it('counts what was found', () => {
    expect(messageOf({ type: 'itemGained', itemId: 'minor-potion', count: 2 }, content)?.text).toBe(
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
    expect(messageOf(event, content)).toBeNull();
  });
});
