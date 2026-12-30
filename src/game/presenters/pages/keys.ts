import { ACTIONS, type Action } from '../../../platform/input/actions';
import {
  add,
  assign,
  canChoose,
  DEVICES,
  isUsual,
  jobOf,
  MOST_PARTS,
  USUAL,
  type Chosen,
  type Device,
} from '../../../platform/input/keys';
import { DEVICE_NAMES, JOB_NAMES, partName, partNames, type ControlsInfo } from '../keyNames';
import { capitalised, listed, shortened } from '../text';
import { Page, sound, type PageRow, type PageSignal } from './page';

/** What the lines are called, where that is more than in a sentence. */
const LABELS: Readonly<Partial<Record<Action, string>>> = { cancel: 'Menu, back' };

/** What there is to choose on each device. */
const PARTS: Readonly<Record<Device, string>> = { keyboard: 'key', gamepad: 'button' };

/** How many letters fit on a line, beside the longest of the names on the left. */
const MOST_LETTERS = 44;
const fits = (text: string): boolean => text.length <= MOST_LETTERS;

const LEAVE = 'Leave it';
const ONLY = 'Only the new one';

/** Lets the player choose which keys and buttons do what. */
export class KeysPage extends Page {
  protected readonly title = 'Keys';
  /** What the next key is for, while the page waits for one. */
  #awaited: Action | null = null;

  constructor(
    private readonly controls: ControlsInfo,
    private readonly choose: (chosen: Chosen) => void,
  ) {
    super();
  }

  get #device(): Device {
    return DEVICES[this.tab] as Device;
  }

  /** What a single one is called: a key or a button. */
  get #part(): string {
    return PARTS[this.#device];
  }

  protected override tabs(): readonly string[] {
    return DEVICES.map((device) => DEVICE_NAMES[device]);
  }

  protected rows(): readonly PageRow[] {
    const part = this.#part;
    const jobs = this.controls.chosen[this.#device];
    return [
      ...ACTIONS.map((action) => {
        const names = partNames(this.#device, action, this.controls);
        const value = capitalised(shortened(names, fits));
        // What does not fit on the line stands below it.
        const all = fits(names.join(', ')) ? '' : `${capitalised(listed(names))}. `;
        const isFull = names.length === MOST_PARTS;
        return {
          id: action,
          label: LABELS[action] ?? JOB_NAMES[action],
          value,
          detail: `${all}Press OK, then the new ${part}. ${isFull ? 'It takes the place of these four.' : 'Up to four can do the same.'}`,
        };
      }),
      {
        id: 'usual',
        label: `Usual ${part}s`,
        detail: `Bring back the ${part}s that the game began with.`,
        ...(isUsual(this.#device, jobs) ? { reason: `These are the usual ${part}s.` } : {}),
      },
      { id: 'back', label: 'Back', detail: `${capitalised(part)}s are kept as soon as you change them.` },
    ];
  }

  protected side(): null {
    return null;
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (id === 'back') {
      return this.back();
    }
    if (id === 'usual') {
      this.ask(`Bring back the usual ${this.#part}s?`, 'Bring back', LEAVE, () => {
        this.#use(this.#device, USUAL[this.#device]);
        return [];
      });
      return [sound('confirm')];
    }
    const action = id as Action;
    return [sound('confirm'), this.#wait(action, `Press the new ${this.#part} for ${JOB_NAMES[action]}.`)];
  }

  /** The key or the button that the player has pressed. */
  override receive(part: string): readonly PageSignal[] {
    const action = this.#awaited;
    if (action === null) {
      return [];
    }
    const name = JOB_NAMES[action];
    if (!canChoose(this.#device, part)) {
      const text = `This ${this.#part} cannot be chosen. Press another one for ${name}.`;
      return [sound('bump'), this.#wait(action, text)];
    }
    this.#awaited = null;
    const jobs = this.controls.chosen[this.#device];
    const before = jobOf(jobs, part);
    if (before === undefined) {
      this.stopAsking();
      this.#add(action, part);
      return [sound('confirm')];
    }
    const own = capitalised(partName(this.#device, part, this.controls));
    const other = JOB_NAMES[before];
    const isOnly = jobs[before].length === 1;
    const only = this.#only(action, part);
    if (before !== action) {
      const [text, yes] = isOnly
        ? [`${own} is the only ${this.#part} for ${other}. Swap the ${this.#part}s for ${other} and ${name}?`, 'Swap']
        : [`${own} is for ${other}. Use it for ${name} instead?`, 'Use it'];
      this.ask(text, yes, LEAVE, () => {
        if (isOnly) {
          this.#give(action, part, before);
        } else {
          this.#add(action, part);
        }
        return [];
      });
    } else if (isOnly) {
      this.stopAsking();
      this.#give(action, part);
    } else {
      // Most likely somebody who wants to leave, and would lose the others.
      this.ask(`${own} is for ${name} already. Use nothing else for it?`, 'Only this', LEAVE, only);
    }
    return [sound('confirm')];
  }

  /** Gives a line one more key, and asks what becomes of the others. */
  #add(action: Action, part: string): void {
    const device = this.#device;
    const name = JOB_NAMES[action];
    const jobs = this.controls.chosen[device];
    const old = partNames(device, action, this.controls);
    const only = this.#only(action, part);
    if (old.length === MOST_PARTS) {
      const own = partName(device, part, this.controls);
      this.ask(`${name} has four ${this.#part}s already. Use only ${own} from now on?`, ONLY, LEAVE, only);
      return;
    }
    this.#use(device, add(jobs, action, part));
    const news = this.#newsOf(action, part);
    this.say(news);
    this.ask(`${news} Keep ${listed(old)} as well?`, ONLY, old.length === 1 ? 'Keep it' : 'Keep them', only);
  }

  /** What happens if a key shall be the only one of its line. */
  #only(action: Action, part: string): () => readonly PageSignal[] {
    return () => {
      this.#give(action, part);
      return [];
    };
  }

  #newsOf(action: Action, part: string): string {
    return `${capitalised(partName(this.#device, part, this.controls))} is for ${JOB_NAMES[action]} now.`;
  }

  /** Asks for a key, with a way out for a mouse, a finger and the other device. */
  #wait(action: Action, text: string): PageSignal {
    this.#awaited = action;
    this.askOutside(text, LEAVE, () => {
      this.#awaited = null;
      return [{ type: 'listening', to: null }];
    });
    return { type: 'listening', to: this.#device };
  }

  /**
   * Makes a key the only one of its line, and says so.
   *
   * @param swapped What gets the keys that were there before.
   */
  #give(action: Action, part: string, swapped: Action | null = null): void {
    const device = this.#device;
    this.#use(device, assign(this.controls.chosen[device], action, part));
    const others =
      swapped === null
        ? ''
        : ` ${JOB_NAMES[swapped]} has ${listed(partNames(device, swapped, this.controls))}.`;
    this.say(`${this.#newsOf(action, part)}${others}`);
  }

  #use(device: Device, jobs: Chosen[Device]): void {
    this.choose({ ...this.controls.chosen, [device]: jobs });
  }
}
