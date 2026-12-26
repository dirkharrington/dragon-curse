import { describe, expect, it } from 'vitest';

import { perform } from '../../../src/core/engine';
import { newPiece } from '../../../src/core/party/hero';
import { chooseOption, continueScript, startScript } from '../../../src/core/script/run';
import { compileSteps } from '../../../src/core/script/steps';
import type { GameEvent } from '../../../src/core/state/events';
import { MOST_GOLD } from '../../../src/core/state/state';
import { parseScripts } from '../../../tools/content/scripts';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const state = makeState(content);

const said = (events: readonly GameEvent[]): string[] =>
  events.flatMap((event) => (event.type === 'said' ? [event.text] : []));

describe('scripts', () => {
  it('speaks one line at a time and ends', () => {
    const first = startScript(content, state, 'opening');
    expect(first.events).toEqual([
      { type: 'scriptStarted', scriptId: 'opening' },
      { type: 'said', speaker: null, text: 'Good morning.' },
    ]);
    const second = continueScript(content, first.state);
    expect(second.events).toEqual([{ type: 'said', speaker: 'Brannoc', text: 'Up, Rowan!' }]);
    const third = continueScript(content, second.state);
    expect(third.events).toEqual([{ type: 'scriptEnded', scriptId: 'opening' }]);
    expect(third.state.script).toBeNull();
  });

  it('waits for an answer and follows it', () => {
    const asked = startScript(content, state, 'talk');
    expect(asked.events[1]).toEqual({
      type: 'asked',
      speaker: 'Brannoc',
      text: 'Well?',
      options: ['Yes', 'No'],
    });
    // Going on, or an answer that does not exist, changes nothing.
    expect(continueScript(content, asked.state)).toEqual({ state: asked.state, events: [] });
    expect(chooseOption(content, asked.state, 2)).toEqual({ state: asked.state, events: [] });

    const no = chooseOption(content, asked.state, 1);
    expect(said(no.events)).toEqual(['Bad.']);
    expect(continueScript(content, no.state).events).toEqual([
      { type: 'scriptEnded', scriptId: 'talk' },
    ]);
  });

  it('ignores answers when nothing was asked', () => {
    expect(chooseOption(content, state, 0)).toEqual({ state, events: [] });
    expect(continueScript(content, state)).toEqual({ state, events: [] });
    const speaking = startScript(content, state, 'opening');
    expect(chooseOption(content, speaking.state, 0).events).toEqual([]);
  });

  it('sets flags, plays sounds and waits', () => {
    const { state: after, events } = startScript(content, state, 'leave');
    expect(after.flags).toEqual({ 'child-left': true });
    expect(events.slice(1)).toEqual([
      { type: 'flagChanged', flag: 'child-left', isSet: true },
      { type: 'soundPlayed', soundId: 'door' },
      { type: 'waited', ms: 500 },
    ]);
  });

  it('clears flags, turns people and travels', () => {
    const { state: after, events } = startScript(
      content,
      { ...state, flags: { 'child-left': true } },
      'leave',
    );
    expect(after.flags).toEqual({});
    expect(after.position).toEqual({ mapId: 'shed', x: 1, y: 1, facing: 'down' });
    expect(events.slice(1).map(({ type }) => type)).toEqual([
      'flagChanged',
      'actorTurned',
      'mapChanged',
      'scriptEnded',
    ]);
  });

  it('gives an item and remembers that it did', () => {
    const { state: after, events } = startScript(content, state, 'look');
    expect(after.bag).toEqual({ 'minor-potion': 1 });
    expect(after.flags).toEqual({ found: true });
    expect(events.slice(1)).toEqual([
      { type: 'flagChanged', flag: 'found', isSet: true },
      { type: 'itemGained', itemId: 'minor-potion', count: 1 },
    ]);
  });

  it('leaves an item where it is when the bag is full', () => {
    const full = { ...state, bag: { 'minor-potion': 2 } };
    const { state: after, events } = startScript(content, full, 'look');
    expect(events.at(-1)).toEqual({ type: 'bagFull', itemId: 'minor-potion' });
    expect(after.flags).toEqual({});
    // Nothing after the gift is said.
    expect(continueScript(content, after).events).toEqual([
      { type: 'scriptEnded', scriptId: 'look' },
    ]);
  });

  it('gives without remembering when no flag is named', () => {
    const plain = makeContent({ scripts: parseScripts('t', 'gift: [{ give: minor-potion, count: 2 }]') });
    const { state: after, events } = startScript(plain, state, 'gift');
    expect(after.bag).toEqual({ 'minor-potion': 2 });
    expect(after.flags).toEqual({});
    expect(events.at(-1)).toEqual({ type: 'itemGained', itemId: 'minor-potion', count: 2 });
  });

  it('skips a branch that does not apply', () => {
    expect(startScript(content, state, 'again').events.at(-1)?.type).toBe('scriptEnded');
    const found = startScript(content, { ...state, flags: { found: true } }, 'again');
    expect(said(found.events)).toEqual(['Found it.']);
  });

  it('survives being stored in the middle', () => {
    const asked = startScript(content, state, 'talk');
    const stored = JSON.parse(JSON.stringify(asked.state)) as typeof asked.state;
    expect(perform(content, stored, { type: 'choose', option: 0 })).toEqual(
      perform(content, asked.state, { type: 'choose', option: 0 }),
    );
  });
});

describe('compileSteps', () => {
  it('jumps over the other answers', () => {
    const say = (text: string) => ({ kind: 'say', speaker: null, text }) as const;
    const script = compileSteps([
      {
        kind: 'ask',
        speaker: null,
        text: '?',
        options: [
          { label: 'a', steps: [say('A')] },
          { label: 'b', steps: [say('B')] },
        ],
      },
      say('end'),
    ]);
    expect(script).toEqual([
      {
        op: 'ask',
        speaker: null,
        text: '?',
        options: [
          { label: 'a', target: 1 },
          { label: 'b', target: 3 },
        ],
      },
      { op: 'say', speaker: null, text: 'A' },
      { op: 'jump', target: 5 },
      { op: 'say', speaker: null, text: 'B' },
      { op: 'jump', target: 5 },
      { op: 'say', speaker: null, text: 'end' },
    ]);
  });
});

describe('scripts that change the party', () => {
  it('open a shop and go on when it is left', () => {
    const open = startScript(content, state, 'trade');
    expect(open.events.at(-1)).toEqual({ type: 'shopOpened', shopId: 'stall' });
    expect(said(continueScript(content, open.state).events)).toEqual(['Come again.']);
  });

  it('go on after a battle that was won', () => {
    const duel = startScript(content, state, 'duel');
    expect(duel.events.at(-1)).toEqual({
      type: 'battleStarted',
      formation: { foes: ['Rat'], background: 'cellar', canFlee: false },
      names: ['Rat'],
    });
    expect(continueScript(content, duel.state)).toEqual({ state: duel.state, events: [] });
    expect(said(continueScript(content, { ...duel.state, battle: null }).events)).toEqual(['You won.']);
  });

  it('sell a night of rest to those who can pay', () => {
    const tired = { ...state, gold: 7, party: state.party.map((hero) => ({ ...hero, hp: 1 })) };
    const { state: after, events } = startScript(content, tired, 'bed');
    expect(after.gold).toBe(2);
    expect(after.party).toEqual(state.party);
    expect(after.shrine).toEqual(tired.position);
    expect(events.slice(1).map(({ type }) => type)).toEqual(['goldPaid', 'rested', 'scriptEnded']);
    expect(said(startScript(content, { ...tired, gold: 4 }, 'bed').events)).toEqual(['Too poor.']);
  });

  it('take what was asked for, or say what happens without it', () => {
    const { state: after, events } = startScript(content, { ...state, bag: { relic: 1, tonic: 2 } }, 'mending');
    expect(after.bag).toEqual({ tonic: 2 });
    expect(after.party[0]?.gear.weapon?.itemId).toBe('sword');
    expect(events.slice(1)).toEqual([
      { type: 'itemTaken', itemId: 'relic', count: 1 },
      { type: 'reforged', piece: newPiece('sword') },
    ]);
    expect(said(continueScript(content, after).events)).toEqual(['Done.']);
    const without = startScript(content, state, 'mending');
    expect(said(without.events)).toEqual(['Where is it?']);
    expect(without.state.bag).toEqual({});
  });

  it('play a scene with music, shaking and people who walk', () => {
    const walk = startScript(content, state, 'drama');
    expect(walk.events.slice(1)).toEqual([
      { type: 'musicChanged', songId: null },
      { type: 'actorWalked', actorId: 'smith', way: ['left', 'left', 'up'] },
    ]);
    const card = continueScript(content, walk.state);
    expect(card.events).toEqual([
      { type: 'looked', way: ['down', 'down'] },
      { type: 'shook', ms: 300 },
      { type: 'flashed', ms: 200 },
      { type: 'musicChanged', songId: 'calm' },
      { type: 'chapterBegan', chapter: 2 },
    ]);
    expect(card.state.chapter).toBe(2);
    expect(continueScript(content, card.state).state.script).toBeNull();
  });

  it('let somebody join', () => {
    const { state: after, events } = startScript(content, state, 'welcome');
    expect(events.at(-1)).toEqual({ type: 'joined', heroId: 'wren' });
    expect(after.party.map(({ id }) => id)).toEqual(['rowan', 'wren']);
    expect(said(continueScript(content, after).events)).toEqual(['And so there were two.']);
  });

  it('give gold', () => {
    const { state: after, events } = startScript(content, { ...state, gold: MOST_GOLD - 10 }, 'purse');
    expect(after.gold).toBe(MOST_GOLD);
    expect(events.at(-1)).toEqual({ type: 'goldGained', amount: 30 });
  });
});
