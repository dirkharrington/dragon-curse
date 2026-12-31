import { parse } from 'yaml';
import { z } from 'zod';

import { DIRECTIONS } from '../../src/core/world/direction';
import type { PlacedProp, WorldMap } from '../../src/core/world/map';
import { conditions, position, problemsOf } from './shapes';

/** Which letter stands for which terrain or prop in the text grids. */
export interface Legend {
  readonly terrains: Readonly<Record<string, string>>;
  readonly props: Readonly<Record<string, string>>;
}

const id = z.string().regex(/^[a-z0-9-]+$/, 'must be lower case with dashes');
const at = z.tuple([z.int().min(0), z.int().min(0)]);
/** How many squares something takes up, across and down. */
const size = z.tuple([z.int().min(1), z.int().min(1)]);
const when = conditions.default([]);

const mapShape = z.strictObject({
  id,
  name: z.string().min(1),
  music: id,
  travel: z.enum(['foot', 'ship']).default('foot'),
  weather: z.enum(['snow', 'ash']).nullable().default(null),
  later: z.array(z.strictObject({ music: id, when: conditions })).default([]),
  ground: z.string().min(1),
  props: z.string().optional(),
  place: z.array(z.strictObject({ prop: id, at, when })).default([]),
  people: z
    .array(
      z.strictObject({
        id,
        sprite: id,
        at,
        facing: z.enum(DIRECTIONS).default('down'),
        script: id,
        when,
      }),
    )
    .default([]),
  exits: z.array(z.strictObject({ at, to: position })).default([]),
  spots: z
    .array(z.strictObject({ id, at, size: size.default([1, 1]), on: z.enum(['touch', 'search']), script: id, when }))
    .default([]),
  zones: z.record(id, id).default({}),
});

const EMPTY = '.';

const rowsOf = (grid: string): string[] => grid.replace(/\n+$/, '').split('\n');

/** Reads a map. Throws with the file name and the place of each mistake. */
export function parseMap(file: string, text: string, legend: Legend): WorldMap {
  const result = mapShape.safeParse(parse(text));
  if (!result.success) {
    throw new Error(problemsOf(file, result.error));
  }
  const source = result.data;

  const ground = rowsOf(source.ground);
  const width = (ground[0] as string).length;
  const read = (
    rows: readonly string[],
    grid: string,
    letters: Readonly<Record<string, string>>,
  ): (string | null)[] => {
    if (rows.length !== ground.length || rows.some((row) => row.length !== width)) {
      throw new Error(`${file}: every row of ${grid} must be ${width} wide and ${ground.length} high`);
    }
    return rows.flatMap((row, y) =>
      Array.from(row, (letter, x) => {
        if (grid === 'props' && letter === EMPTY) {
          return null;
        }
        const found = letters[letter];
        if (found === undefined) {
          throw new Error(`${file}: ${grid} has an unknown letter "${letter}" at ${x}, ${y}`);
        }
        return found;
      }),
    );
  };

  const terrain = read(ground, 'ground', legend.terrains) as string[];
  const fromGrid =
    source.props === undefined
      ? []
      : read(rowsOf(source.props), 'props', legend.props).flatMap((prop, index): PlacedProp[] =>
          prop === null
            ? []
            : [{ prop, x: index % width, y: Math.floor(index / width), when: [] }],
        );

  return {
    id: source.id,
    name: source.name,
    music: source.music,
    later: source.later,
    travel: source.travel,
    weather: source.weather,
    width,
    height: ground.length,
    terrain,
    props: [
      ...fromGrid,
      ...source.place.map((placed) => ({
        prop: placed.prop,
        x: placed.at[0],
        y: placed.at[1],
        when: placed.when,
      })),
    ],
    actors: source.people.map(({ at: [x, y], ...person }) => ({ ...person, x, y })),
    exits: source.exits.map(({ at: [x, y], to }) => ({ x, y, to })),
    // Something large is a spot for each square at its edge, as nobody gets to those in the middle.
    spots: source.spots.flatMap(({ at: [left, top], size: [wide, tall], ...spot }) =>
      Array.from({ length: wide * tall }, (_square, index) => [index % wide, Math.floor(index / wide)] as const)
        .filter(([x, y]) => x === 0 || y === 0 || x === wide - 1 || y === tall - 1)
        .map(([x, y], index) => ({
          ...spot,
          id: index === 0 ? spot.id : `${spot.id}-${index}`,
          x: left + x,
          y: top + y,
        })),
    ),
    zones: source.zones,
  };
}
