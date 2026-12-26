import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { GEAR_SLOTS, newPiece, type GearPiece } from '../../src/core/party/hero';
import { readSave, summarise, type Save } from '../../src/core/save/save';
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

describe('saves from earlier versions', () => {
  it.each([2, 3])('are kept for milestone %i', (milestone) => {
    expect(kept).toContain(`milestone-${milestone}-story.json`);
    expect(kept).toContain(`milestone-${milestone}-secrets.json`);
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
    // The game goes on from there: people can still be reached.
    expect(errandFor(content, reading.save.state, 'brannoc').facing).not.toBeNull();
  });

  it.each(['story', 'secrets'])('from the end of chapter 1 go on into the forest, %s', (route) => {
    const text = readFileSync(join(folder, `milestone-3-${route}.json`), 'utf8');
    const reading = readSave(content, text);
    if (!reading.isOk) {
      throw new Error(reading.why);
    }
    const robot = new Robot(content, reading.save.state);
    for (const id of ['wood-loop', 'wren', 'sorrel']) {
      robot.visit(id);
    }
    expect(robot.state.party.map(({ id }) => id)).toEqual(['rowan', 'wren']);
    expect(robot.state.flags).toMatchObject({ 'heard-of-oak': true });
  });
});
