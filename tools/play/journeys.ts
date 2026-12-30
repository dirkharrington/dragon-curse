import type { Difficulty } from '../../src/core/battle/difficulty';
import type { GameState } from '../../src/core/state/state';
import type { GameContent } from '../../src/content/types';
import { Robot, type ChapterNote } from './robot';
import { follow, ROUTES } from './routes';

/** How many games are played on every route on Easy and on Hard. */
export const FEWER_GAMES = 4;

/** How many games are played on every route, each with luck of its own. */
export const GAMES: Readonly<Record<Difficulty, number>> = {
  easy: FEWER_GAMES,
  normal: 12,
  hard: FEWER_GAMES,
};

/** How a whole game went, chapter by chapter. */
export interface Journey {
  readonly route: string;
  readonly difficulty: Difficulty;
  readonly seed: number;
  readonly chapters: readonly ChapterNote[];
}

/** Lets a robot play a route to its end, with luck of its own. */
export function play(
  content: GameContent,
  routeId: string,
  seed: number,
  difficulty: Difficulty = 'normal',
  onArrival?: (state: GameState) => void,
): Robot {
  const route = ROUTES.find(({ id }) => id === routeId);
  if (route === undefined) {
    throw new Error(`There is no route "${routeId}"`);
  }
  const robot = new Robot(content, seed, undefined, difficulty, onArrival);
  follow(robot, route);
  return robot;
}

/** The one in the middle, or the upper one of two. */
export const middle = (values: readonly number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] as number;

/** Boils several games on the same route down to one, count by count. */
const boilDown = (
  journeys: readonly Journey[],
  pick: (values: readonly number[]) => number,
): readonly ChapterNote[] =>
  (journeys[0]?.chapters ?? []).map((first, index) => {
    const counts = Object.keys(first) as readonly (keyof ChapterNote)[];
    return Object.fromEntries(
      counts.map((count) => [
        count,
        pick(journeys.map(({ chapters }) => (chapters[index] as ChapterNote)[count])),
      ]),
    ) as unknown as ChapterNote;
  });

/** What the chapters of every route are like, by the name of the route: whatever was in the middle of all games. */
export const middles = (
  journeys: readonly Journey[],
): readonly Pick<Journey, 'route' | 'chapters'>[] =>
  ROUTES.map(({ id, name }) => ({
    route: name,
    chapters: boilDown(
      journeys.filter(({ route }) => route === id),
      middle,
    ),
  }));

/** The least and the most of every count, for the same routes and chapters. */
export const ranges = (
  journeys: readonly Journey[],
): readonly (readonly { readonly least: ChapterNote; readonly most: ChapterNote }[])[] =>
  ROUTES.map(({ id }) => {
    const games = journeys.filter(({ route }) => route === id);
    const most = boilDown(games, (values) => Math.max(...values));
    return boilDown(games, (values) => Math.min(...values)).map((least, index) => ({
      least,
      most: most[index] as ChapterNote,
    }));
  });
