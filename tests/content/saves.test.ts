import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { provenBy } from '../../src/core/awards/awards';
import { GEAR_SLOTS, newPiece, type GearPiece } from '../../src/core/party/hero';
import { readSave, summarise, type Save } from '../../src/core/save/save';
import type { GameState } from '../../src/core/state/state';
import { unseen } from '../../src/core/world/sight';
import { toTransfer } from '../../src/game/presenters/saves';
import { LIMITS } from '../../service/reports';
import { buildContent } from '../../tools/content/build';
import { Robot } from '../../tools/play/robot';
import { errandFor } from '../../tools/play/way';

const content = buildContent();
const folder = join(import.meta.dirname, '../saves');
const kept = readdirSync(folder).filter((name) => name.endsWith('.json'));

/** Gear is listed with a level and a temper since version 2. */
const plain = (piece: GearPiece | null): GearPiece | null =>
  piece === null ? null : { ...newPiece(piece.itemId), ...piece };

/** What nobody would forgive the game for losing. */
const belongings = ({ state }: Save): unknown => ({
  gold: state.gold,
  bag: state.bag,
  armoury: state.armoury.map(plain),
  flags: state.flags,
  heroes: state.party.map(({ id, xp, gear }) => ({
    id,
    xp,
    gear: GEAR_SLOTS.map((slot) => plain(gear[slot])),
  })),
});

/** Whom, or what, one can simply walk to at the end of a chapter in the north. */
const NEIGHBOURS = {
  'chapter-5': 'olaf',
  'chapter-6': 'hadda',
  'chapter-7': 'drawer-six',
  'release-1': 'drawer-six',
  'version-1-5': 'drawer-six',
};

const chapters = (last: number): readonly string[] => Array.from({ length: last }, (_none, index) => `chapter-${index + 1}`);
const MOST_SECRETS = ['secrets-10', 'secrets-25'];
const EVERY_LETTER = ['by-ear', 'by-name', ...MOST_SECRETS, 'secrets-all', 'letters', 'quests-10', 'quests-all', 'creatures-half'];
const TO_THE_END = [...chapters(7), 'by-ear', 'creatures-half', 'finished-one', 'steps', 'beaten'];
const EVERYWHERE = [...chapters(7), ...EVERY_LETTER, 'creatures-all', 'finished-one', 'recipes', 'level', 'uninvited', 'steps', 'beaten', 'wished', 'cabbages'];

/** What each of them proves, although nobody has counted awards yet when it was saved. */
const PROVES: Readonly<Record<string, readonly string[]>> = {
  'milestone-2-story': [],
  'milestone-2-secrets': ['wished'],
  'milestone-3-story': chapters(1),
  'milestone-3-secrets': [...chapters(1), 'wished'],
  'chapter-2-story': chapters(2),
  'chapter-2-secrets': [...chapters(2), 'secrets-10', 'wished'],
  'chapter-3-story': chapters(2),
  'chapter-3-secrets': [...chapters(2), 'secrets-10', 'quests-10', 'wished'],
  'dunmarrow-story': chapters(3),
  'dunmarrow-secrets': [...chapters(3), ...MOST_SECRETS, 'quests-10', 'wished'],
  'chapter-4-story': [...chapters(3), 'creatures-half'],
  'chapter-4-secrets': [...chapters(3), ...MOST_SECRETS, 'quests-10', 'creatures-half', 'finished-one', 'steps', 'wished'],
  'chapter-5-story': [...chapters(4), 'creatures-half', 'finished-one'],
  'chapter-5-secrets': [...chapters(4), ...MOST_SECRETS, 'quests-10', 'creatures-half', 'finished-one', 'steps', 'wished'],
  'chapter-6-story': [...chapters(5), 'creatures-half', 'finished-one', 'steps'],
  'chapter-6-secrets': [...chapters(5), ...MOST_SECRETS, 'quests-10', 'creatures-half', 'finished-one', 'steps', 'beaten', 'wished', 'cabbages'],
  'chapter-7-story': TO_THE_END,
  'chapter-7-secrets': EVERYWHERE,
  'release-1-story': TO_THE_END,
  'release-1-secrets': EVERYWHERE,
  'version-1-5-story': [...chapters(7), 'by-ear', 'creatures-half', 'places', 'finished-one', 'steps'],
  'version-1-5-secrets': [...chapters(7), ...EVERY_LETTER, 'places', 'finished-one', 'recipes', 'level', 'uninvited', 'gold', 'steps', 'beaten', 'wished', 'cabbages'],
};

describe('saves from earlier versions', () => {
  it('prove something about everybody who comes back with one of them', () => {
    const proven = kept.map((name) => {
      const reading = readSave(content, readFileSync(join(folder, name), 'utf8'));
      return [
        name.replace('.json', ''),
        reading.isOk ? provenBy(content, reading.save.state, content.awards).map(({ id }) => id) : null,
      ] as const;
    });
    expect(Object.fromEntries(proven)).toEqual(PROVES);
  });

  it.each(['milestone-2', 'milestone-3', 'chapter-2', 'chapter-3', 'dunmarrow', 'chapter-4', 'chapter-5', 'chapter-6', 'chapter-7', 'release-1', 'version-1-5'])('are kept for %s', (part) => {
    expect(kept).toContain(`${part}-story.json`);
    expect(kept).toContain(`${part}-secrets.json`);
  });

  it.each(kept)('%s still opens, with everything in it', (name) => {
    const text = readFileSync(join(folder, name), 'utf8');
    const written = JSON.parse((JSON.parse(text) as { data: string }).data) as Save;
    const reading = readSave(content, text);
    if (!reading.isOk) {
      throw new Error(`${name} is ${reading.why}`);
    }
    expect(belongings(reading.save)).toEqual(belongings(written));
    expect(summarise(content, reading.save).seconds).toBe(written.seconds);
    // The game goes on from there: people can still be reached. From the north nobody walks home.
    const neighbour = Object.entries(NEIGHBOURS).find(([part]) => name.startsWith(part))?.[1] ?? 'brannoc';
    expect(errandFor(content, reading.save.state, neighbour).facing).not.toBeNull();
  });

  it.each(kept)('%s still fits into a report, with everything that there is to see', (name) => {
    const reading = readSave(content, readFileSync(join(folder, name), 'utf8'));
    if (!reading.isOk) {
      throw new Error(reading.why);
    }
    const { save } = reading;
    // A map is as long to write down whether little of it has been seen or everything.
    const seen = Object.fromEntries(Object.values(content.maps).map((map) => [map.id, unseen(map)]));
    expect(toTransfer({ ...save, state: { ...save.state, seen } }).length).toBeLessThan(LIMITS.save);
  });

  /** Goes on from the end of a chapter, as somebody would who comes back after an update. */
  const goOn = (name: string, ids: readonly string[]): GameState => {
    const reading = readSave(content, readFileSync(join(folder, `${name}.json`), 'utf8'));
    if (!reading.isOk) {
      throw new Error(reading.why);
    }
    const robot = new Robot(content, reading.save.state);
    for (const id of ids) {
      robot.visit(id);
    }
    return robot.state;
  };

  it.each(['story', 'secrets'])('from the end of chapter 1 go on into the forest, %s', (route) => {
    const { party, flags } = goOn(`milestone-3-${route}`, ['wood-loop', 'wren', 'sorrel']);
    expect(party.map(({ id }) => id)).toEqual(['rowan', 'wren']);
    expect(flags).toMatchObject({ 'heard-of-oak': true });
  });

  it.each(['story', 'secrets'])('from the end of chapter 2 go on to the coast, %s', (route) => {
    const { party, chapter } = goOn(`chapter-2-${route}`, ['osric']);
    expect(party.map(({ id }) => id)).toEqual(['rowan', 'wren', 'osric']);
    expect(chapter).toBe(3);
  });

  it.each(['story', 'secrets'])('from the end of chapter 3 go on through the gate, %s', (route) => {
    const { party, chapter } = goOn(`chapter-3-${route}`, ['dunmarrow-gate', 'halla', 'tamsin']);
    expect(party.map(({ id }) => id)).toEqual(['rowan', 'wren', 'osric', 'tamsin']);
    expect(chapter).toBe(4);
  });

  it.each(['story', 'secrets'])('from the mines go on into the desert, %s', (route) => {
    const { flags, position } = goOn(`dunmarrow-${route}`, ['sand-gate', 'first-sand-34', 'samira']);
    expect(flags).toMatchObject({ 'sand-open': true });
    expect(position.mapId).toBe('oasis');
  });

  it.each(['story', 'secrets'])('from the end of chapter 4 sail north, %s', (route) => {
    const { chapter, flags, position } = goOn(`chapter-4-${route}`, ['tarn-aboard', 'frostgate-shrine']);
    expect(chapter).toBe(5);
    expect(flags).toMatchObject({ 'ice-broken': true, 'saw-frostgate': true });
    expect(position.mapId).toBe('frostgate');
  });

  it.each(['story', 'secrets'])('from the end of chapter 5 cross the pass, %s', (route) => {
    const { chapter, flags, position } = goOn(`chapter-5-${route}`, ['pass-1', 'camp-shrine']);
    expect(chapter).toBe(6);
    expect(flags).toMatchObject({ 'crossed-pass': true, 'saw-camp': true });
    expect(position.mapId).toBe('last-camp');
  });

  it.each(['story', 'secrets'])('from the end of chapter 6 go down to the moor and into the Spire, %s', (route) => {
    const { chapter, flags, position } = goOn(`chapter-6-${route}`, ['scree-left', 'moor-shrine', 'perpetua']);
    expect(chapter).toBe(7);
    expect(flags).toMatchObject({ 'saw-moor': true, 'saw-spire': true, 'met-perpetua': true });
    expect(position.mapId).toBe('spire-one');
  });

  it.each(['story', 'secrets'])('from the end of chapter 7 find the way out of the Spire, %s', (route) => {
    expect(goOn(`chapter-7-${route}`, ['pettibone']).position.mapId).toBe('spire-moor');
  });

  it.each(['story', 'secrets'])('from the end of chapter 7 go through the last door once more, %s', (route) => {
    const { flags, position } = goOn(`chapter-7-${route}`, ['last-door-in-0']);
    expect(position.mapId).toBe('spire-top');
    expect(flags).toMatchObject({ 'saw-an-ending': true });
    // Up there it is as it was before.
    expect(flags['vezarin-beaten']).toBeUndefined();
  });
});
