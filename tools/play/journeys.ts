import type { GameContent } from '../../src/content/types';
import { Robot, type ChapterNote } from './robot';
import { follow, ROUTES } from './routes';

/** How many games are played on every route, each with luck of its own. The docs make do with fewer. */
export const GAMES = { all: 12, docs: 3 } as const;

/** How a whole game went, chapter by chapter. */
export interface Journey {
  readonly route: string;
  readonly seed: number;
  readonly chapters: readonly ChapterNote[];
}

/** Lets a robot play a route to its end, with luck of its own. */
export function play(content: GameContent, routeId: string, seed: number): Robot {
  const route = ROUTES.find(({ id }) => id === routeId);
  if (route === undefined) {
    throw new Error(`There is no route "${routeId}"`);
  }
  const robot = new Robot(content, seed);
  follow(robot, route);
  return robot;
}

const middle = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] as number;

/** What is in the middle of several games on the same route, count by count. */
const middleOf = (journeys: readonly Journey[]): readonly ChapterNote[] =>
  (journeys[0]?.chapters ?? []).map((first, index) => {
    const counts = Object.keys(first) as readonly (keyof ChapterNote)[];
    return Object.fromEntries(
      counts.map((count) => [
        count,
        middle(journeys.map(({ chapters }) => (chapters[index] as ChapterNote)[count])),
      ]),
    ) as unknown as ChapterNote;
  });

/** What the chapters of every route are like, by the name of the route: whatever was in the middle of all games. */
export const middles = (journeys: readonly Journey[]): readonly Omit<Journey, 'seed'>[] =>
  ROUTES.map(({ id, name }) => ({
    route: name,
    chapters: middleOf(journeys.filter(({ route }) => route === id)),
  }));
