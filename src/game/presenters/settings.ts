import type { MenuItem } from './menu';

/** How quickly text appears. */
export const TEXT_SPEEDS = ['slow', 'normal', 'fast', 'instant'] as const;

/** One of the text speeds. */
export type TextSpeed = (typeof TEXT_SPEEDS)[number];

/** What the player can adjust. Volumes go from 0 to 10. */
export interface Settings {
  readonly textSpeed: TextSpeed;
  readonly music: number;
  readonly sound: number;
}

/** The settings before anyone has changed them. */
export const DEFAULT_SETTINGS: Settings = { textSpeed: 'normal', music: 6, sound: 7 };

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
  return {
    textSpeed: TEXT_SPEEDS.find((speed) => speed === found.textSpeed) ?? DEFAULT_SETTINGS.textSpeed,
    music: volume(found.music, DEFAULT_SETTINGS.music),
    sound: volume(found.sound, DEFAULT_SETTINGS.sound),
  };
}

/** The name of a setting. */
export type SettingName = keyof Settings;

const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, value));

/** The settings after moving one of them a step up or down. The same object if nothing changes. */
export function adjust(settings: Settings, name: SettingName, by: 1 | -1): Settings {
  if (name === 'textSpeed') {
    const next = clamp(TEXT_SPEEDS.indexOf(settings.textSpeed) + by, TEXT_SPEEDS.length - 1);
    const textSpeed = TEXT_SPEEDS[next] as TextSpeed;
    return textSpeed === settings.textSpeed ? settings : { ...settings, textSpeed };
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
  return { ...settings, [name]: name === 'textSpeed' ? TEXT_SPEEDS[0] : 0 };
}

/** Whether a line of the settings menu is a setting. */
export function isSettingName(id: string): id is SettingName {
  return Object.hasOwn(DEFAULT_SETTINGS, id);
}

const capitalised = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

const volumeLabel = (value: number): string => (value === 0 ? 'Off' : String(value));

/** The lines of the settings menu. */
export function settingsMenu(settings: Settings): readonly MenuItem[] {
  return [
    { id: 'textSpeed', label: 'Text speed', value: capitalised(settings.textSpeed) },
    { id: 'music', label: 'Music', value: volumeLabel(settings.music) },
    { id: 'sound', label: 'Sounds', value: volumeLabel(settings.sound) },
    { id: 'back', label: 'Back' },
  ];
}
