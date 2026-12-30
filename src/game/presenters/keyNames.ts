import { ACTIONS, type Action } from '../../platform/input/actions';
import { DEVICES, isUsual, LETTER_KEYS, USUAL, type Chosen, type Device, type Letters } from '../../platform/input/keys';
import { capitalised, listed } from './text';

/** What has to be known about the controls to tell which key does what. */
export interface ControlsInfo {
  readonly chosen: Chosen;
  readonly letters: Letters;
  /** Whether nobody can tell where the buttons of a gamepad are. */
  readonly hasUnknownPad: boolean;
}

/** What the things that keys do are called in a sentence. */
export const JOB_NAMES: Readonly<Record<Action, string>> = {
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  confirm: 'OK',
  cancel: 'Menu',
  map: 'Map',
  textUp: 'Large text up',
  textDown: 'Large text down',
};

/** Keys that are called the same on every keyboard. */
const KEY_NAMES: Readonly<Record<string, string>> = {
  ArrowUp: 'Arrow up',
  ArrowDown: 'Arrow down',
  ArrowLeft: 'Arrow left',
  ArrowRight: 'Arrow right',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  ShiftLeft: 'Left Shift',
  ShiftRight: 'Right Shift',
  NumpadAdd: 'Numpad plus',
  NumpadSubtract: 'Numpad minus',
  NumpadMultiply: 'Numpad times',
  NumpadDivide: 'Numpad divide',
  NumpadDecimal: 'Numpad point',
  NumpadEnter: 'Numpad Enter',
};

/** What an American keyboard writes where others have a letter, and where that is. */
const SIGN_KEYS: Readonly<Record<string, readonly [sign: string, place: string]>> = {
  Backquote: ['`', 'the key left of 1'],
  Minus: ['-', 'the key right of 0'],
  Equal: ['=', 'the second key right of 0'],
  BracketLeft: ['[', 'the key right of P'],
  BracketRight: [']', 'the second key right of P'],
  Backslash: ['\\', 'the key near Enter'],
  Semicolon: [';', 'the key right of L'],
  Quote: ["'", 'the second key right of L'],
  Comma: [',', 'the key right of M'],
  Period: ['.', 'the second key right of M'],
  Slash: ['/', 'the third key right of M'],
  // Between the left Shift key and the letters. American keyboards do not have it.
  IntlBackslash: ['', 'the key near the left Shift'],
};

/** Signs are hard to see and to hear on their own. */
const SIGN_NAMES: Readonly<Record<string, string>> = {
  '`': 'Backquote',
  '-': 'Minus',
  '=': 'Equals',
  '[': 'Left bracket',
  ']': 'Right bracket',
  '\\': 'Backslash',
  ';': 'Semicolon',
  "'": 'Apostrophe',
  ',': 'Comma',
  '.': 'Full stop',
  '/': 'Slash',
  '<': 'Less than',
  '+': 'Plus',
  '#': 'Hash',
  '*': 'Star',
  ':': 'Colon',
  '!': 'Exclamation mark',
  $: 'Dollar',
};

const LATIN = /^[A-Z0-9]$/;

/**
 * What a key is called in a sentence: what the player's keyboard writes there, or
 * where it is when the letters of the game have nothing like that.
 */
export function keyName(code: string, letters: Letters): string {
  if (!LETTER_KEYS.includes(code)) {
    return KEY_NAMES[code] ?? code.replace('Digit', '').replace('Numpad', 'Numpad ');
  }
  const [sign, place] = SIGN_KEYS[code] ?? [code.replace('Key', ''), code.replace('Key', '')];
  const written = letters.get(code) ?? sign;
  const letter = written.toUpperCase();
  return LATIN.test(letter) ? letter : (SIGN_NAMES[written] ?? place);
}

/** The buttons of a gamepad that the browser knows, by their number. */
const BUTTON_NAMES: readonly string[] = [
  'Bottom button',
  'Right button',
  'Left button',
  'Top button',
  'Left shoulder',
  'Right shoulder',
  'Left trigger',
  'Right trigger',
  'Select',
  'Start',
  'Left stick click',
  'Right stick click',
  'D-pad up',
  'D-pad down',
  'D-pad left',
  'D-pad right',
];

/** What a button of a gamepad is called: where it is, or its number when nobody can tell. */
export function buttonName(button: string, isUnknown: boolean): string {
  const known = isUnknown ? undefined : BUTTON_NAMES[Number(button)];
  return known ?? `Button ${Number(button) + 1}`;
}

/** What a key or a button is called. */
export function partName(device: Device, part: string, { letters, hasUnknownPad }: ControlsInfo): string {
  return device === 'keyboard' ? keyName(part, letters) : buttonName(part, hasUnknownPad);
}

/** What every key or button for something is called. */
export function partNames(device: Device, action: Action, controls: ControlsInfo): readonly string[] {
  return controls.chosen[device][action].map((part) => partName(device, part, controls));
}

/** What the devices are called. */
export const DEVICE_NAMES: Readonly<Record<Device, string>> = { keyboard: 'Keyboard', gamepad: 'Gamepad' };

const changesOf = (device: Device, controls: ControlsInfo, most: number): string => {
  const jobs = controls.chosen[device];
  const changed = ACTIONS.filter((action) => String(jobs[action]) !== String(USUAL[device][action]));
  const changes = changed.map((action) => `${JOB_NAMES[action]} is ${listed(partNames(device, action, controls), 'or')}`);
  const everything = `${DEVICE_NAMES[device]}: ${changes.join('; ')}.`;
  return everything.length <= most
    ? everything
    : `${DEVICE_NAMES[device]}: You have chosen your own for ${listed(changed.map((action) => JOB_NAMES[action]))}.`;
};

/**
 * Tells which keys and buttons are not the usual ones, for those who have
 * forgotten it. One sentence for each device.
 *
 * @param most How many letters a sentence may have. A longer one only names what has been changed.
 */
export function reminder(controls: ControlsInfo, most = Infinity): readonly string[] {
  return DEVICES.filter((device) => !isUsual(device, controls.chosen[device])).map((device) =>
    changesOf(device, controls, most),
  );
}

const ARROWS = 'Arrow up,Arrow down,Arrow left,Arrow right';

/** Tells people who cannot see the game what it is and how it is played. */
export function describeGame(controls: ControlsInfo): string {
  const first = (action: Action): string => partNames('keyboard', action, controls)[0] as string;
  const directions = ['up', 'down', 'left', 'right'] as const;
  const ways = directions.map((direction) => `${direction} with ${first(direction)}`);
  const move =
    directions.map(first).join() === ARROWS ? 'Move with the arrow keys' : `Move ${listed(ways)},`;
  const menu = capitalised(first('cancel'));
  return `Dragon Curse. ${move} and confirm with ${first('confirm')}. ${menu} opens the menu and goes back. ${capitalised(first('map'))} opens the map.`;
}
