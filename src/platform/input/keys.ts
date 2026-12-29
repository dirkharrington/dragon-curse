import { ACTIONS, type Action } from './actions';

/** What a player can hold in their hands, with keys or buttons to choose from. */
export const DEVICES = ['keyboard', 'gamepad'] as const;

/** One of the two. */
export type Device = (typeof DEVICES)[number];

/**
 * Which keys or buttons do what. A key goes by its place on the keyboard rather
 * than its letter (`KeyboardEvent.code`), and a button by its number.
 */
export type Jobs = Readonly<Partial<Record<Action, readonly string[]>>>;

/** What every device does. */
export type Chosen = Readonly<Record<Device, Jobs>>;

/** The letter that a keyboard writes at a place, for keyboards where that is not the American one. */
export type Letters = ReadonlyMap<string, string>;

/** What the devices do until somebody chooses something else. */
export const USUAL: Chosen = {
  keyboard: {
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    confirm: ['Enter', 'Space', 'KeyZ', 'KeyE'],
    cancel: ['Escape', 'Backspace', 'KeyX'],
  },
  // Walking stays with the stick and the directional pad.
  gamepad: { confirm: ['0'], cancel: ['1', '9'] },
};

const each = (before: string, ends: string): readonly string[] =>
  Array.from(ends, (end) => `${before}${end}`);

/** The keys that write something else on other keyboards. */
export const LETTER_KEYS: readonly string[] = [
  ...each('Key', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
  ...['Backquote', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon'],
  ...['Quote', 'Comma', 'Period', 'Slash', 'IntlBackslash'],
];

/**
 * The keys that can be chosen. The others belong to the browser, the system or
 * screen readers, or they move large text.
 */
export const CHOOSABLE_KEYS: readonly string[] = [
  ...LETTER_KEYS,
  ...each('Digit', '0123456789'),
  ...each('Numpad', '0123456789'),
  ...['Add', 'Subtract', 'Multiply', 'Divide', 'Decimal', 'Enter'].map((name) => `Numpad${name}`),
  ...['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
  ...['Enter', 'Space', 'Escape', 'Backspace', 'Delete', 'Home', 'End', 'ShiftLeft', 'ShiftRight'],
];

/** The directional pad, which always walks, and the button that opens the menu of the system. */
const TAKEN_BUTTONS = [12, 13, 14, 15, 16];
const MOST_BUTTONS = 32;

/** Whether a key or a button can be given something to do. */
export function canChoose(device: Device, part: string): boolean {
  if (device === 'keyboard') {
    return CHOOSABLE_KEYS.includes(part);
  }
  return /^\d+$/.test(part) && Number(part) < MOST_BUTTONS && !TAKEN_BUTTONS.includes(Number(part));
}

/** What a key or a button does, if anything. */
export function jobOf(jobs: Jobs, part: string): Action | undefined {
  return ACTIONS.find((action) => jobs[action]?.includes(part) === true);
}

/**
 * Gives a key something to do, in place of the keys that did it before. If it did
 * something else, and nothing would be left for that, the two swap.
 */
export function assign(jobs: Jobs, action: Action, part: string): Jobs {
  const before = jobOf(jobs, part);
  const changed = { ...jobs, [action]: [part] };
  if (before === undefined || before === action) {
    return changed;
  }
  const left = (jobs[before] as readonly string[]).filter((other) => other !== part);
  return { ...changed, [before]: left.length === 0 ? jobs[action] : left };
}

/** Whether nobody has chosen anything else for a device. */
export function isUsual(device: Device, jobs: Jobs): boolean {
  return ACTIONS.every((action) => String(jobs[action]) === String(USUAL[device][action]));
}

type Unknown = Readonly<Record<string, unknown>>;

const asObject = (value: unknown): Unknown =>
  typeof value === 'object' && value !== null ? (value as Unknown) : {};

/** The jobs in something that was stored, or the usual ones if a key is missing, unknown or there twice. */
const readJobs = (device: Device, value: unknown): Jobs => {
  const usual = USUAL[device];
  const stored = asObject(value);
  const lines = ACTIONS.filter((action) => usual[action] !== undefined).map((action) => {
    const parts: readonly unknown[] = Array.isArray(stored[action]) ? stored[action] : [];
    return [action, parts.filter((part) => typeof part === 'string'), parts.length] as const;
  });
  const all = lines.flatMap(([, parts]) => parts);
  const isSound =
    lines.every(([, parts, count]) => count > 0 && parts.length === count) &&
    all.every((part) => canChoose(device, part)) &&
    new Set(all).size === all.length;
  return isSound ? Object.fromEntries(lines.map(([action, parts]): [Action, string[]] => [action, parts])) : usual;
};

/** What a player has chosen, with the letters of their keyboard. */
export interface OwnControls {
  readonly chosen: Chosen;
  readonly letters: Letters;
}

/** Writes down what was chosen. */
export function writeControls(chosen: Chosen, letters: Letters): string {
  return JSON.stringify({ ...chosen, letters: Object.fromEntries(letters) });
}

/** Reads what was chosen. A device whose keys are missing or damaged gets its usual ones back. */
export function readControls(text: string | null): OwnControls {
  let stored: unknown = null;
  try {
    stored = JSON.parse(text ?? 'null');
  } catch {
    // Damaged keys are not worth stopping the game for.
  }
  const { keyboard, gamepad, letters } = asObject(stored);
  return {
    chosen: { keyboard: readJobs('keyboard', keyboard), gamepad: readJobs('gamepad', gamepad) },
    letters: new Map(
      Object.entries(asObject(letters)).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    ),
  };
}
