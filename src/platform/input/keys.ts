import { ACTIONS, type Action } from './actions';

/** What a player can hold in their hands, with keys or buttons to choose from. */
export const DEVICES = ['keyboard', 'gamepad'] as const;

/** One of the two. */
export type Device = (typeof DEVICES)[number];

/**
 * Which keys or buttons do what. A key goes by its place on the keyboard rather
 * than its letter (`KeyboardEvent.code`), and a button by its number.
 */
export type Jobs = Readonly<Record<Action, readonly string[]>>;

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
    map: ['KeyM'],
    textUp: ['PageUp'],
    textDown: ['PageDown'],
  },
  // The sticks always walk as well.
  gamepad: {
    up: ['12'],
    down: ['13'],
    left: ['14'],
    right: ['15'],
    confirm: ['0'],
    cancel: ['1', '9'],
    map: ['8'],
    textUp: ['4'],
    textDown: ['5'],
  },
};

const each = (before: string, ends: string): readonly string[] =>
  Array.from(ends, (end) => `${before}${end}`);

/** The keys that write something else on other keyboards. */
export const LETTER_KEYS: readonly string[] = [
  ...each('Key', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
  ...['Backquote', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon'],
  ...['Quote', 'Comma', 'Period', 'Slash', 'IntlBackslash'],
];

/** The keys that can be chosen. The others belong to the browser, the system or screen readers. */
export const CHOOSABLE_KEYS: readonly string[] = [
  ...LETTER_KEYS,
  ...each('Digit', '0123456789'),
  ...each('Numpad', '0123456789'),
  ...['Add', 'Subtract', 'Multiply', 'Divide', 'Decimal', 'Enter'].map((name) => `Numpad${name}`),
  ...['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
  ...['Enter', 'Space', 'Escape', 'Backspace', 'Delete', 'Home', 'End', 'PageUp', 'PageDown'],
  ...['ShiftLeft', 'ShiftRight'],
];

/** The button that opens the menu of the system. */
const SYSTEM_BUTTON = 16;
const MOST_BUTTONS = 32;

/** The buttons that can be chosen, by their number. */
export const CHOOSABLE_BUTTONS: readonly string[] = Array.from({ length: MOST_BUTTONS }, (_button, index) => index)
  .filter((button) => button !== SYSTEM_BUTTON)
  .map(String);

const CHOOSABLE: Readonly<Record<Device, readonly string[]>> = {
  keyboard: CHOOSABLE_KEYS,
  gamepad: CHOOSABLE_BUTTONS,
};

/** How many keys or buttons can do the same thing. More do not fit on a line. */
export const MOST_PARTS = 4;

/** Whether a key or a button can be given something to do. */
export function canChoose(device: Device, part: string): boolean {
  return CHOOSABLE[device].includes(part);
}

/** What a key or a button does, if anything. */
export function jobOf(jobs: Jobs, part: string): Action | undefined {
  return ACTIONS.find((action) => jobs[action].includes(part));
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
  const left = jobs[before].filter((other) => other !== part);
  return { ...changed, [before]: left.length === 0 ? jobs[action] : left };
}

/**
 * Gives a key something to do, besides the keys that do it already. If nothing
 * would be left for what it did before, the two swap all the same.
 */
export function add(jobs: Jobs, action: Action, part: string): Jobs {
  const before = jobOf(jobs, part);
  if (before === action) {
    return jobs;
  }
  const changed = assign(jobs, action, part);
  const isSwapped = before !== undefined && jobs[before].length === 1;
  return isSwapped ? changed : { ...changed, [action]: [...jobs[action], part] };
}

/** Whether nobody has chosen anything else for a device. */
export function isUsual(device: Device, jobs: Jobs): boolean {
  return ACTIONS.every((action) => String(jobs[action]) === String(USUAL[device][action]));
}

type Unknown = Readonly<Record<string, unknown>>;

const asObject = (value: unknown): Unknown =>
  typeof value === 'object' && value !== null ? (value as Unknown) : {};

/**
 * The jobs in something that was stored, or the usual ones if a key is unknown or there twice.
 * What is not there at all came with a later version. It gets what is still free.
 */
const readJobs = (device: Device, value: unknown): Jobs => {
  const usual = USUAL[device];
  const stored = asObject(value);
  const taken = new Set<unknown>(ACTIONS.flatMap((action) => stored[action] ?? []));
  const lines = ACTIONS.map((action): readonly [Action, unknown] => {
    if (stored[action] !== undefined) {
      return [action, stored[action]];
    }
    const own = usual[action].filter((part) => !taken.has(part));
    const parts = own.length > 0 ? own : CHOOSABLE[device].filter((part) => !taken.has(part)).slice(0, 1);
    parts.forEach((part) => taken.add(part));
    return [action, parts];
  });
  const all = lines.flatMap(([, parts]) => parts);
  const isSound =
    lines.every(([, parts]) => Array.isArray(parts) && parts.length > 0) &&
    all.every((part) => typeof part === 'string' && canChoose(device, part)) &&
    new Set(all).size === all.length;
  return isSound ? (Object.fromEntries(lines) as Jobs) : usual;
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
