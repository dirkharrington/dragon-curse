import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { readSave, summarise, type Save } from '../../src/core/save/save';
import { buildContent } from '../../tools/content/build';
import { errandFor } from '../../tools/play/way';

const content = buildContent();
const folder = join(import.meta.dirname, '../saves');
const kept = readdirSync(folder).filter((name) => name.endsWith('.json'));

/** What nobody would forgive the game for losing. */
const belongings = ({ state }: Save): unknown => ({
  gold: state.gold,
  bag: state.bag,
  armoury: state.armoury,
  flags: state.flags,
  heroes: state.party.map(({ id, xp, gear }) => ({ id, xp, gear })),
});

describe('saves from earlier versions', () => {
  it('are kept for every milestone since the game can be saved', () => {
    expect(kept).toContain('milestone-2-story.json');
    expect(kept).toContain('milestone-2-secrets.json');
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
});
