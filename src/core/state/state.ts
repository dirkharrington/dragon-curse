import type { Battle, Enemy, Zone } from '../battle/battle';
import type { Skill } from '../battle/effects';
import type { ForgeBook } from '../forge/forge';
import type { Bag, Item } from '../items/bag';
import { newHero, type GearPiece, type Hero, type HeroPlan } from '../party/hero';
import { createRng, type RngState } from '../rng/rng';
import type { Script, ScriptRun } from '../script/instructions';
import type { Shop } from '../shop/shop';
import type { Region } from '../world/chart';
import type { Position, Prop, Terrain, WorldMap } from '../world/map';
import { withSight, type Seen } from '../world/sight';
import type { TravelPlace } from '../world/travel';
import type { Flags } from './conditions';

/** Everything that changes while playing. Plain data, so that it can be saved. */
export interface GameState {
  /** Which game this is: 1 for the first one, and one more for every one that carries on with its heroes. */
  readonly journey: number;
  readonly chapter: number;
  readonly rng: RngState;
  readonly position: Position;
  /** Where the party wakes up after a defeat. */
  readonly shrine: Position;
  /** What the party has seen of every place it has been to. */
  readonly seen: Seen;
  readonly flags: Flags;
  /** Up to four heroes. The first one leads. */
  readonly party: readonly Hero[];
  readonly bag: Bag;
  /** Gear that nobody wears. */
  readonly armoury: readonly GearPiece[];
  readonly gold: number;
  readonly steps: number;
  /** How many of each enemy have been beaten. */
  readonly beaten: Readonly<Record<string, number>>;
  /** Steps until wild creatures attack, or null when that is still to be rolled. */
  readonly untilBattle: number | null;
  /** Steps for which wild creatures keep away. */
  readonly repellent: number;
  /** The battle that is being fought, if any. Everything else waits until it ends. */
  readonly battle: Battle | null;
  /** The script that is running, if any. Walking waits until it ends. */
  readonly script: ScriptRun | null;
}

/** Everything that was written in advance: maps, scripts, items and so on. */
export interface Content {
  readonly start: Position;
  /** The script that opens a new game. */
  readonly opening: string;
  /** The heroes who are there from the start. */
  readonly startingParty: readonly string[];
  readonly terrains: Readonly<Record<string, Terrain>>;
  readonly props: Readonly<Record<string, Prop>>;
  readonly items: Readonly<Record<string, Item>>;
  readonly heroes: Readonly<Record<string, HeroPlan>>;
  readonly skills: Readonly<Record<string, Skill>>;
  readonly enemies: Readonly<Record<string, Enemy>>;
  readonly zones: Readonly<Record<string, Zone>>;
  readonly shops: Readonly<Record<string, Shop>>;
  readonly forge: ForgeBook;
  /** The shrines that lead to each other, in the order of the story. */
  readonly travel: readonly TravelPlace[];
  /** All parts of the world, in the order of the story. */
  readonly regions: readonly Region[];
  /** What to say about places that nobody can draw a map of, by the ID of the map. */
  readonly unmapped: Readonly<Record<string, string>>;
  readonly maps: Readonly<Record<string, WorldMap>>;
  readonly scripts: Readonly<Record<string, Script>>;
}

/** The most gold the party can carry. */
export const MOST_GOLD = 999_999;

/** The hero who walks in front. */
export function leaderOf({ party }: GameState): Hero {
  return party[0] as Hero;
}

/** The whole party, also while only one of them takes a lesson. */
export function everybody({ battle, party }: GameState): readonly Hero[] {
  return battle?.kept?.party ?? party;
}

/** Whether nothing is going on, so that the party may walk, use things or save. */
export function isFree({ battle, script }: GameState): boolean {
  return battle === null && script === null;
}

/** The state at the start of a new game. */
export function newGame(content: Content, seed: number): GameState {
  return {
    journey: 1,
    chapter: 1,
    rng: createRng(seed),
    position: content.start,
    shrine: content.start,
    seen: withSight(content, {}, content.start.mapId, content.start),
    flags: {},
    party: content.startingParty.map((id) => newHero(content, id)),
    bag: {},
    armoury: [],
    gold: 0,
    steps: 0,
    beaten: {},
    untilBattle: null,
    repellent: 0,
    battle: null,
    script: null,
  };
}
