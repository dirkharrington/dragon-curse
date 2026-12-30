import { DIFFICULTIES, type Difficulty } from '../../core/battle/difficulty';
import {
  SEE_THROUGH,
  SIDEWAYS,
  TOUCH_SIDES,
  TOUCH_SIZES,
  type SeeThrough,
  type Sideways,
  type TouchLook,
  type TouchSide,
  type TouchSize,
} from '../../platform/input/touchLayout';

/** How quickly text appears. */
export const TEXT_SPEEDS = ['slow', 'normal', 'fast', 'instant'] as const;

/** One of the text speeds. */
export type TextSpeed = (typeof TEXT_SPEEDS)[number];

/** How quickly battles go by. */
export const BATTLE_SPEEDS = ['slow', 'normal', 'fast', 'very fast'] as const;

/** One of the battle speeds. */
export type BattleSpeed = (typeof BATTLE_SPEEDS)[number];

/** Whether everything that is said also appears in large letters. */
export const LARGE_TEXT = ['off', 'on'] as const;

/** One of the two. */
export type LargeText = (typeof LARGE_TEXT)[number];

/** How often wild creatures turn up. */
export const ENCOUNTERS = ['fewer', 'normal', 'more'] as const;

/** One of the encounter settings. */
export type Encounters = (typeof ENCOUNTERS)[number];

/** Whether the screen may shake and flash. */
export const EFFECTS = ['full', 'gentle'] as const;

/** One of the effect settings. */
export type Effects = (typeof EFFECTS)[number];

/** What the player can adjust. Volumes go from 0 to 10. */
export interface Settings {
  readonly textSpeed: TextSpeed;
  readonly battleSpeed: BattleSpeed;
  readonly largeText: LargeText;
  readonly encounters: Encounters;
  readonly difficulty: Difficulty;
  readonly effects: Effects;
  readonly music: number;
  readonly sound: number;
  readonly touchSize: TouchSize;
  readonly touchArrows: TouchSide;
  readonly touchSeeThrough: SeeThrough;
  readonly touchSideways: Sideways;
}

/** What the buttons on a touch screen look like before anyone has changed them. */
export const USUAL_TOUCH = {
  touchSize: 'normal',
  touchArrows: 'left',
  touchSeeThrough: 'off',
  touchSideways: 'beside',
} as const satisfies Partial<Settings>;

/** The settings before anyone has changed them. */
export const DEFAULT_SETTINGS: Settings = {
  textSpeed: 'normal',
  battleSpeed: 'normal',
  largeText: 'off',
  encounters: 'normal',
  difficulty: 'normal',
  effects: 'full',
  music: 6,
  sound: 7,
  ...USUAL_TOUCH,
};

/** The settings with a few words to choose from, in order. */
const CHOICES = {
  textSpeed: TEXT_SPEEDS,
  battleSpeed: BATTLE_SPEEDS,
  largeText: LARGE_TEXT,
  encounters: ENCOUNTERS,
  difficulty: DIFFICULTIES,
  effects: EFFECTS,
  touchSize: TOUCH_SIZES,
  touchArrows: TOUCH_SIDES,
  touchSeeThrough: SEE_THROUGH,
  touchSideways: SIDEWAYS,
} as const;

const MAX_VOLUME = 10;

const LETTERS_PER_SECOND: Readonly<Record<TextSpeed, number>> = {
  slow: 24,
  normal: 48,
  fast: 96,
  instant: Infinity,
};

/** How many letters appear every second at a text speed. */
export function lettersPerSecond(speed: TextSpeed): number {
  return LETTERS_PER_SECOND[speed];
}

const BEAT_MS: Readonly<Record<BattleSpeed, number>> = {
  slow: 1300,
  normal: 850,
  fast: 550,
  'very fast': 260,
};

/** How long an ordinary moment of a battle lasts at a battle speed. */
export function beatMs(speed: BattleSpeed): number {
  return BEAT_MS[speed];
}

const STEP_COUNTS: Readonly<Record<Encounters, number>> = { fewer: 0.5, normal: 1, more: 1.5 };

/** How much a step counts towards the next battle. */
export function encounterRate(encounters: Encounters): number {
  return STEP_COUNTS[encounters];
}

const choice = <Choice extends string>(
  choices: readonly Choice[],
  value: unknown,
  fallback: Choice,
): Choice => choices.find((one) => one === value) ?? fallback;

const volume = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_VOLUME
    ? value
    : fallback;

/** Reads stored settings. Anything missing or damaged falls back to its default. */
export function parseSettings(text: string | null): Settings {
  let stored: unknown = null;
  try {
    stored = JSON.parse(text ?? 'null');
  } catch {
    // Damaged settings are not worth stopping the game for.
  }
  const found = (typeof stored === 'object' && stored !== null ? stored : {}) as Partial<
    Record<keyof Settings, unknown>
  >;
  const textSpeed = choice(TEXT_SPEEDS, found.textSpeed, DEFAULT_SETTINGS.textSpeed);
  // Before version 1.4, battles went by as quickly as people spoke.
  const asBefore = BATTLE_SPEEDS[TEXT_SPEEDS.indexOf(textSpeed)] as BattleSpeed;
  return {
    textSpeed,
    battleSpeed: choice(BATTLE_SPEEDS, found.battleSpeed, asBefore),
    largeText: choice(LARGE_TEXT, found.largeText, DEFAULT_SETTINGS.largeText),
    encounters: choice(ENCOUNTERS, found.encounters, DEFAULT_SETTINGS.encounters),
    difficulty: choice(DIFFICULTIES, found.difficulty, DEFAULT_SETTINGS.difficulty),
    effects: choice(EFFECTS, found.effects, DEFAULT_SETTINGS.effects),
    music: volume(found.music, DEFAULT_SETTINGS.music),
    sound: volume(found.sound, DEFAULT_SETTINGS.sound),
    touchSize: choice(TOUCH_SIZES, found.touchSize, DEFAULT_SETTINGS.touchSize),
    touchArrows: choice(TOUCH_SIDES, found.touchArrows, DEFAULT_SETTINGS.touchArrows),
    touchSeeThrough: choice(SEE_THROUGH, found.touchSeeThrough, DEFAULT_SETTINGS.touchSeeThrough),
    touchSideways: choice(SIDEWAYS, found.touchSideways, DEFAULT_SETTINGS.touchSideways),
  };
}

/** What the settings say about the buttons on a touch screen. */
export const touchLook = ({ touchSize, touchArrows, touchSeeThrough, touchSideways }: Settings): TouchLook => ({
  size: touchSize,
  arrows: touchArrows,
  seeThrough: touchSeeThrough,
  sideways: touchSideways,
});

/** The name of a setting. */
export type SettingName = keyof Settings;

const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, value));

/** The settings after moving one of them a step up or down. The same object if nothing changes. */
export function adjust(settings: Settings, name: SettingName, by: 1 | -1): Settings {
  if (name !== 'music' && name !== 'sound') {
    const choices: readonly string[] = CHOICES[name];
    const chosen = choices[clamp(choices.indexOf(settings[name]) + by, choices.length - 1)];
    return chosen === settings[name] ? settings : { ...settings, [name]: chosen };
  }
  const level = clamp(settings[name] + by, MAX_VOLUME);
  return level === settings[name] ? settings : { ...settings, [name]: level };
}

/** The settings after pressing the button on one of them: up a step, and round again. */
export function cycle(settings: Settings, name: SettingName): Settings {
  const next = adjust(settings, name, 1);
  if (next !== settings) {
    return next;
  }
  return { ...settings, [name]: name === 'music' || name === 'sound' ? 0 : CHOICES[name][0] };
}
