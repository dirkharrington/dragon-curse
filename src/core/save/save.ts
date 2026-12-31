import { levelAt, newPiece, powerOf, type GearPiece, type Hero, type Outfit } from '../party/hero';
import { lookup } from '../state/lookup';
import { isFree, leaderOf, type Content, type GameState } from '../state/state';
import type { Position } from '../world/map';
import { canEnter, currentMap } from '../world/explore';
import { fitsSight, unseen, withSight } from '../world/sight';
import { travelPlaces } from '../world/travel';

/**
 * The version of the save format. Raise it whenever `GameState` changes in a way
 * that an old save does not fit, and add the step that upgrades old saves to
 * `UPGRADES`. See docs/save-format.md.
 */
export const SAVE_VERSION = 3;

const GAME = 'dragon-curse';

/** A saved game, with what the list of saves shows about it. */
export interface Save {
  readonly state: GameState;
  /** How long the game has been played. */
  readonly seconds: number;
  /** When it was saved, in milliseconds since 1970. */
  readonly savedAt: number;
  /**
   * The awards of the player, by ID, so that they come along to another device. They are no
   * part of the game. Saves from before 1.8 have none.
   */
  readonly awards?: readonly string[];
}

/** A save that was read, or the reason why it could not be. */
export type SaveReading =
  | { readonly isOk: true; readonly save: Save }
  /** `newer` was written by a later version of the game. */
  | { readonly isOk: false; readonly why: 'damaged' | 'newer' };

/** Turns what one version saved into what the next one expects. */
export type Upgrade = (save: unknown, content: Content) => unknown;

/** Gear as it was before it could be forged. */
type OldPiece = Pick<GearPiece, 'itemId'> | null;

/** Version 2 brought the forge and the count of beaten enemies. */
const addForge: Upgrade = (save) => {
  const { state, ...rest } = save as Save;
  const plain = (piece: OldPiece): GearPiece | null => (piece === null ? null : newPiece(piece.itemId));
  return {
    ...rest,
    state: {
      ...state,
      beaten: {},
      armoury: state.armoury.map(plain),
      party: state.party.map((hero) => ({
        ...hero,
        gear: Object.fromEntries(Object.entries(hero.gear).map(([slot, piece]) => [slot, plain(piece)])),
      })),
    },
  };
};

/** Version 3 brought the map, and the number of the game for those who play it again with the same heroes. */
const addSight: Upgrade = (save, content) => {
  const { state, ...rest } = save as Save;
  // Nobody has kept what they saw, but the story tells which shrines they know.
  const known = travelPlaces(content, state).map(({ to: { mapId } }) => mapId);
  const seen = Object.fromEntries(known.map((id) => [id, unseen(lookup(content.maps, id, 'map'))]));
  return { ...rest, state: { ...state, journey: 1, seen } };
};

/** The step from each old version to the one after it. */
export const UPGRADES: Readonly<Record<number, Upgrade>> = { 1: addForge, 2: addSight };

/** A short number that changes when the text does. */
export function checksum(text: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (const letter of text) {
    const code = letter.codePointAt(0) as number;
    a = Math.imul(a ^ code, 0x9e3779b1);
    b = Math.imul(b ^ code, 0x5f356495);
  }
  a = Math.imul(a ^ (a >>> 16), 0x85ebca6b) ^ (b >>> 13);
  b = Math.imul(b ^ (b >>> 16), 0xc2b2ae35) ^ (a >>> 13);
  return [a, b].map((half) => (half >>> 0).toString(16).padStart(8, '0')).join('');
}

/** Whether the game can be saved now: not in the middle of a battle or a talk. */
export function canSave(state: GameState): boolean {
  return isFree(state);
}

/** Writes a save as text. */
export function writeSave(save: Save): string {
  if (!canSave(save.state)) {
    throw new Error('A game cannot be saved in the middle of a battle or a script');
  }
  const data = JSON.stringify(save);
  return JSON.stringify({ game: GAME, version: SAVE_VERSION, checksum: checksum(data), data });
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

/** Makes a save fit the content of today, in case a map or an item has changed since. */
const fitToContent = (content: Content, save: Save): Save => {
  const { state } = save;
  const isKnown = (id: string): boolean => Object.hasOwn(content.items, id);
  const isWorn = (piece: GearPiece | null): GearPiece | null =>
    piece !== null && isKnown(piece.itemId) ? piece : null;
  const dress = ({ weapon, armour, shield, charm }: Outfit): Outfit => ({
    weapon: isWorn(weapon),
    armour: isWorn(armour),
    shield: isWorn(shield),
    charm: isWorn(charm),
  });
  const canStand = (position: Position): boolean => {
    const map = content.maps[position.mapId];
    return map !== undefined && canEnter(content, map, state.flags, position);
  };
  const shrine = canStand(state.shrine) ? state.shrine : content.start;
  const party = state.party
    .filter(({ id }) => Object.hasOwn(content.heroes, id))
    .map((hero): Hero => {
      const dressed = { ...hero, gear: dress(hero.gear) };
      const { maxHp, maxMp } = powerOf(content, dressed);
      return { ...dressed, hp: Math.min(hero.hp, maxHp), mp: Math.min(hero.mp, maxMp) };
    });
  if (party.length === 0) {
    throw new Error('Nobody is left in the party');
  }
  const position = canStand(state.position) ? state.position : shrine;
  const seen = Object.fromEntries(
    Object.entries(state.seen).filter(([id, sight]) => {
      const map = Object.hasOwn(content.maps, id) ? content.maps[id] : undefined;
      return map !== undefined && fitsSight(map, sight);
    }),
  );
  return {
    ...save,
    state: {
      ...state,
      party,
      shrine,
      position,
      // Nobody opens their eyes without seeing where they are.
      seen: withSight(content, seen, position.mapId, position),
      bag: Object.fromEntries(Object.entries(state.bag).filter(([id]) => isKnown(id))),
      armoury: state.armoury.filter(({ itemId }) => isKnown(itemId)),
    },
  };
};

/** Reads a save, upgrades it if it is old, and never throws. */
export function readSave(
  content: Content,
  text: string,
  version = SAVE_VERSION,
  upgrades: Readonly<Record<number, Upgrade>> = UPGRADES,
): SaveReading {
  try {
    const file: unknown = JSON.parse(text);
    if (
      !isRecord(file) ||
      file['game'] !== GAME ||
      typeof file['version'] !== 'number' ||
      typeof file['data'] !== 'string' ||
      file['checksum'] !== checksum(file['data'])
    ) {
      return { isOk: false, why: 'damaged' };
    }
    if (file['version'] > version) {
      return { isOk: false, why: 'newer' };
    }
    let save: unknown = JSON.parse(file['data']);
    for (let from = file['version']; from < version; from += 1) {
      save = (upgrades[from] as Upgrade)(save, content);
    }
    return { isOk: true, save: fitToContent(content, save as Save) };
  } catch {
    return { isOk: false, why: 'damaged' };
  }
}

/** What a list of saves shows about one of them. */
export interface SaveSummary {
  readonly chapter: number;
  readonly level: number;
  readonly place: string;
  readonly seconds: number;
}

/** The facts that tell one save from another. */
export function summarise(content: Content, { state, seconds }: Save): SaveSummary {
  return {
    chapter: state.chapter,
    level: levelAt(leaderOf(state).xp),
    place: currentMap(content, state).name,
    seconds,
  };
}
