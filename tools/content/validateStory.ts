import type { GameContent } from '../../src/content/types';
import type { Condition } from '../../src/core/state/conditions';
import { placeOf } from '../../src/core/world/chart';
import { stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import type { WorldMap } from '../../src/core/world/map';

/** How the rest of the checks look at things. */
export interface Checks {
  readonly report: (where: string, what: string) => void;
  readonly checkText: (where: string, text: string) => void;
  readonly checkConditions: (where: string, conditions: readonly Condition[]) => void;
  readonly isEverOpen: (map: WorldMap, point: Point) => boolean;
}

/** Checks that every map belongs to one part of the world, and that quests and shrines agree with that. */
function checkRegions(content: GameContent, { report, checkText }: Checks): void {
  const { regions, unmapped, maps, quests, travel } = content;
  const homes = new Map<string, string>();
  for (const { name, about, places, inside, secret } of regions) {
    const where = `region ${name}`;
    checkText(where, name + about);
    for (const id of [...places, ...inside, ...secret]) {
      const other = homes.get(id);
      if (!Object.hasOwn(maps, id)) {
        report(where, `has a map "${id}", which does not exist`);
      } else if (other !== undefined) {
        report(where, `has the map "${id}", which is in ${other} as well`);
      }
      homes.set(id, name);
    }
  }
  for (const id of Object.keys(maps)) {
    if (!homes.has(id)) {
      report(`map ${id}`, 'is in no region');
    }
  }
  for (const { inside } of regions) {
    for (const id of inside.filter((inner) => Object.hasOwn(maps, inner) && placeOf(content, inner) === undefined)) {
      report(`map ${id}`, 'is a house, but has no exit to a place in the list of its region');
    }
  }
  for (const [id, why] of Object.entries(unmapped)) {
    checkText(`unmapped ${id}`, why);
    if (!Object.hasOwn(maps, id)) {
      report(`unmapped ${id}`, 'is a map that does not exist');
    }
  }
  for (const { id, notes } of quests) {
    for (const { region } of notes) {
      if (!regions.some(({ name }) => name === region)) {
        report(`quest ${id}`, `goes on in "${region}", which is no region`);
      }
    }
  }
  for (const { id, region, to } of travel) {
    const home = homes.get(to.mapId);
    if (home !== undefined && home !== region) {
      report(`travel ${id}`, `is in ${home}, and not in ${region}`);
    }
  }
}

/**
 * Checks what the journal and the forge say, and the people who walk in scenes.
 *
 * @param pictures The awards that somebody has drawn.
 */
export function checkStory(content: GameContent, pictures: ReadonlySet<string>, checks: Checks): void {
  checkRegions(content, checks);
  const { report, checkText, checkConditions, isEverOpen } = checks;
  const { quests, secrets, chapters, endings, rematches, awards, credits, forge, maps, scripts, songs } = content;

  for (const { id, name, from, notes, done } of quests) {
    const where = `quest ${id}`;
    checkText(where, [name, from, ...notes.map(({ text }) => text)].join(' '));
    checkConditions(where, [...notes.flatMap(({ when }) => when), ...done]);
  }
  for (const { id, name, place, about, found, clues } of secrets) {
    const where = `secret ${id}`;
    checkText(where, [name, place, about, ...clues.map(({ text }) => text)].join(' '));
    checkConditions(where, [{ flag: found, isSet: true }, ...clues.flatMap(({ when }) => when)]);
    if (clues.length === 0) {
      report(where, 'has no clue');
    }
  }
  for (const [number, name] of Object.entries(chapters)) {
    checkText(`chapter ${number}`, name);
  }
  for (const { id, name, about, clue, seen, now } of endings) {
    checkText(`ending ${id}`, [name, about, clue].join(' '));
    checkConditions(`ending ${id}`, [seen, now].map((flag) => ({ flag, isSet: true })));
  }
  for (const { id, name, about, clues, enemyId, open, won } of rematches) {
    const where = `rematch ${id}`;
    checkText(where, [name, about, ...clues.map(({ text }) => text)].join(' '));
    checkConditions(where, [...clues.flatMap(({ when }) => when), ...open, { flag: won, isSet: true }]);
    if (!clues.some(({ when }) => when.length === 0)) {
      report(where, 'has no clue');
    }
    if (enemyId !== null && content.enemies[enemyId] === undefined) {
      report(where, `is about "${enemyId}", which does not exist`);
    }
  }
  for (const { id, name, task, about, hint = '', proof } of awards) {
    const where = `award ${id}`;
    checkText(where, [name, task, about, hint].join(' '));
    if (proof.type === 'flags') {
      checkConditions(where, proof.flags.map((flag) => ({ flag, isSet: true })));
    }
    if (proof.type === 'chapter' && !Object.hasOwn(chapters, proof.chapter + 1)) {
      report(where, `is for chapter ${proof.chapter}, after which no other begins`);
    }
    if (!pictures.has(id)) {
      report(where, 'has no picture');
    }
  }
  for (const { title, lines } of credits) {
    checkText('credits', [title, ...lines.flatMap(({ label, value = '' }) => [label, value])].join(' '));
  }
  for (const { id, name, description, recipe } of forge.tempers) {
    checkText(`temper ${id}`, name + description);
    if (recipe !== null) {
      checkConditions(`temper ${id}`, [{ flag: recipe, isSet: true }]);
    }
  }

  for (const [slot, { name, description }] of Object.entries(forge.marks)) {
    checkText(`mark ${slot}`, name + description);
  }

  /** Whether somebody of this name can go this way on one of the maps. */
  const canWalk = (actorId: string, way: readonly Direction[]): boolean =>
    Object.values(maps).some((map) =>
      map.actors.some((actor) => {
        let here: Point = actor;
        return (
          actor.id === actorId &&
          way.every((direction) => {
            here = stepFrom(here, direction);
            return isEverOpen(map, here);
          })
        );
      }),
    );
  for (const [id, script] of Object.entries(scripts)) {
    const where = `script ${id}`;
    for (const line of script) {
      if (line.op === 'music' && line.songId !== null && !Object.hasOwn(songs, line.songId)) {
        report(where, `plays "${line.songId}", which does not exist`);
      }
      if (line.op === 'battle' && line.music !== undefined && !Object.hasOwn(songs, line.music)) {
        report(where, `is fought to "${line.music}", which does not exist`);
      }
      if (line.op === 'chapter' && !Object.hasOwn(chapters, line.chapter)) {
        report(where, `begins chapter ${line.chapter}, which has no name`);
      }
      if (line.op === 'face' && !canWalk(line.actorId, [])) {
        report(where, `turns "${line.actorId}", who is on no map`);
      }
      if (line.op === 'walk' && !canWalk(line.actorId, line.way)) {
        report(where, `sends "${line.actorId}" where nobody can walk`);
      }
    }
  }
}
