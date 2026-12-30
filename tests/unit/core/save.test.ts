import { describe, expect, it } from 'vitest';

import { newPiece } from '../../../src/core/party/hero';
import { startScript } from '../../../src/core/script/run';
import {
  canSave,
  checksum,
  readSave,
  SAVE_VERSION,
  summarise,
  writeSave,
  type Save,
} from '../../../src/core/save/save';
import type { GameState } from '../../../src/core/state/state';
import { hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();

const saveWith = (changes: Partial<GameState> = {}): Save => ({
  state: makeState(content, changes),
  seconds: 90,
  savedAt: 1_700_000_000_000,
});

const reread = (save: Save): GameState => {
  const reading = readSave(content, writeSave(save));
  if (!reading.isOk) throw new Error(reading.why);
  return reading.save.state;
};

/** A save as another version of the game would have written it. */
const written = (data: unknown, version: number): string => {
  const text = JSON.stringify(data);
  return JSON.stringify({ game: 'dragon-curse', version, checksum: checksum(text), data: text });
};

describe('a save', () => {
  it('comes back as it was', () => {
    const save = saveWith({ gold: 12, bag: { tonic: 1 }, armoury: [newPiece('sword')] });
    expect(readSave(content, writeSave(save))).toEqual({ isOk: true, save });
  });

  it('cannot be made in the middle of a talk', () => {
    const { state } = startScript(content, makeState(content), 'opening');
    expect(canSave(state)).toBe(false);
    expect(() => writeSave({ ...saveWith(), state })).toThrow('in the middle');
  });

  it('shows what tells it from another', () => {
    const party = [hero(content, 'rowan', 4)];
    expect(summarise(content, saveWith({ party }))).toEqual({
      chapter: 1,
      level: 4,
      place: 'Field',
      seconds: 90,
    });
  });
});

describe('a save that is not right', () => {
  it.each([
    ['', 'nothing'],
    ['null', 'null'],
    ['[1, 2]', 'something else'],
    ['{"game":"chess"}', 'another game'],
    ['{"game":"dragon-curse"}', 'no version'],
    ['{"game":"dragon-curse","version":1}', 'no data'],
    [writeSave(saveWith()).slice(0, -20), 'cut short'],
    [writeSave(saveWith({ gold: 5 })).replace('\\"gold\\":5', '\\"gold\\":9'), 'changed by hand'],
    [written({ state: {} }, SAVE_VERSION), 'the wrong shape'],
    [written(saveWith({ party: [] }), SAVE_VERSION), 'without heroes'],
  ])('is found out: %#', (text) => {
    expect(readSave(content, text)).toEqual({ isOk: false, why: 'damaged' });
  });

  it('may only be too new', () => {
    const text = written(saveWith(), SAVE_VERSION + 1);
    expect(readSave(content, text)).toEqual({ isOk: false, why: 'newer' });
  });
});

describe('an old save', () => {
  it('is brought up to date one version at a time', () => {
    const { gold: _gold, ...old } = makeState(content);
    const reading = readSave(content, written({ ...saveWith(), state: old }, 1), 3, {
      1: (save) => ({ ...(save as Save), state: { ...(save as Save).state, gold: 10 } }),
      2: (save) => ({
        ...(save as Save),
        state: { ...(save as Save).state, gold: (save as Save).state.gold * 2 },
      }),
    });
    expect(reading.isOk && reading.save.state.gold).toBe(20);
  });

  it('from before the forge has plain gear, and no beaten creatures', () => {
    const { beaten: _beaten, ...state } = makeState(content, { gold: 7 });
    const [rowan] = state.party;
    const old = {
      ...state,
      party: [{ ...rowan, gear: { ...rowan?.gear, weapon: { itemId: 'hammer' } } }],
      armoury: [{ itemId: 'sword' }],
    };
    const reading = readSave(content, written({ ...saveWith(), state: old }, 1));
    expect(reading).toEqual({
      isOk: true,
      save: saveWith({ gold: 7, armoury: [newPiece('sword')] }),
    });
  });

  it('from before the map is of a first game, and has only seen what is there to see now', () => {
    const { journey: _journey, seen: _seen, ...state } = makeState(content, { gold: 7 });
    const reading = readSave(content, written({ ...saveWith(), state }, 2));
    expect(reading).toEqual({ isOk: true, save: saveWith({ gold: 7 }) });
    expect(reading.isOk && reading.save.state).toMatchObject({ journey: 1, seen: { field: '6x4:_' } });
  });

  it('from before the map knows the shrines that the story has led to', () => {
    const { journey: _journey, seen: _seen, ...state } = makeState(content, { flags: { found: true } });
    const reading = readSave(content, written({ ...saveWith(), state }, 2));
    expect(reading.isOk && reading.save.state.seen).toEqual({ field: '6x4:_', shed: '3x3:A' });
  });

  it('forgets what was seen of places that are gone, or that have another size now', () => {
    const seen = { gone: '5x4:_', shed: '9x9:AAAAA', field: '6x4:A' };
    expect(reread(saveWith({ seen })).seen).toEqual({ field: '6x4:_' });
    expect(reread(saveWith({ seen: { shed: '3x3:B' } })).seen).toEqual({ shed: '3x3:B', field: '6x4:_' });
  });

  it('forgets items, gear and heroes that no longer exist', () => {
    const party = [
      hero(content, 'rowan', 1, {
        hp: 999,
        mp: 999,
        gear: { weapon: newPiece('gone'), armour: null, shield: null, charm: newPiece('gone') },
      }),
      { ...hero(content, 'wren'), id: 'nobody' },
    ];
    const state = reread(
      saveWith({ party, bag: { gone: 1, tonic: 1 }, armoury: [newPiece('gone'), newPiece('sword')] }),
    );
    expect(state.party).toHaveLength(1);
    expect(state.party[0]).toMatchObject({ hp: 40, mp: 10, gear: { weapon: null, charm: null } });
    expect(state.bag).toEqual({ tonic: 1 });
    expect(state.armoury).toEqual([newPiece('sword')]);
  });

  it('moves the party out of walls and lost places', () => {
    const inTree = { mapId: 'field', x: 1, y: 1, facing: 'down' } as const;
    const nowhere = { ...inTree, mapId: 'gone' };
    const shrine = { mapId: 'shed', x: 1, y: 1, facing: 'up' } as const;
    expect(reread(saveWith({ position: inTree, shrine })).position).toEqual(shrine);
    expect(reread(saveWith({ position: nowhere, shrine: inTree })).position).toEqual(content.start);
  });
});

describe('the checksum', () => {
  it('never changes, because old saves carry it', () => {
    // Changing how it is made would turn every save there is into a damaged one.
    expect(checksum('Dawnbrand')).toBe('764d0c38681fd716');
    expect(checksum('{"gold":60}')).toBe('98c6447cdd457ac6');
  });

  it('changes with every letter and is always as long', () => {
    const seen = new Set(['', 'a', 'b', 'ab', 'ba', 'aa', 'é'].map(checksum));
    expect(seen.size).toBe(7);
    expect([...seen].every((text) => /^[0-9a-f]{16}$/.test(text))).toBe(true);
  });
});
