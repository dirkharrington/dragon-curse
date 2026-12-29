import type { Action } from '../../../platform/input/actions';
import {
  assign,
  canChoose,
  DEVICES,
  isUsual,
  jobOf,
  USUAL,
  type Chosen,
  type Device,
} from '../../../platform/input/keys';
import { DEVICE_NAMES, JOB_NAMES, partName, partNames, type ControlsInfo } from '../keyNames';
import { capitalised, listed } from '../text';
import { Page, sound, type PageRow, type PageSignal } from './page';

/** What the lines are called, where that is more than in a sentence. */
const LABELS: Readonly<Partial<Record<Action, string>>> = { cancel: 'Menu, back' };

/** What there is to choose on each device. */
const PARTS: Readonly<Record<Device, string>> = { keyboard: 'key', gamepad: 'button' };

const LEAVE = 'Leave it';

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
      ...(Object.keys(USUAL[this.#device]) as Action[]).map((action) => {
        const names = partNames(this.#device, action, this.controls);
        const old = names.length === 1 ? 'the old one' : 'the old ones';
        return {
          id: action,
          label: LABELS[action] ?? JOB_NAMES[action],
          value: capitalised(names.join(', ')),
          detail: `Press OK, then the new ${part}. It takes the place of ${old}.`,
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
    const isOnly = before !== undefined && jobs[before]?.length === 1;
    if (before === undefined || (before === action && isOnly)) {
      this.stopAsking();
      this.#give(action, part);
      return [sound('confirm')];
    }
    const own = capitalised(partName(this.#device, part, this.controls));
    const other = JOB_NAMES[before];
    const swapped = isOnly ? before : null;
    let question: readonly [text: string, yes: string] = [
      `${own} is for ${other}. Use it for ${name} instead?`,
      'Use it',
    ];
    if (before === action) {
      // Most likely somebody who wants to leave, and would lose the others.
      question = [`${own} is for ${name} already. Use nothing else for it?`, 'Only this'];
    } else if (isOnly) {
      question = [
        `${own} is the only ${this.#part} for ${other}. Swap the ${this.#part}s for ${other} and ${name}?`,
        'Swap',
      ];
    }
    this.ask(...question, LEAVE, () => {
      this.#give(action, part, swapped);
      return [];
    });
    return [sound('confirm')];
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
   * Gives the player what they chose, and says so.
   *
   * @param swapped What gets the keys that were there before.
   */
  #give(action: Action, part: string, swapped: Action | null = null): void {
    const device = this.#device;
    this.#use(device, assign(this.controls.chosen[device], action, part));
    const news = `${capitalised(partName(device, part, this.controls))} is for ${JOB_NAMES[action]} now.`;
    const others =
      swapped === null
        ? ''
        : ` ${JOB_NAMES[swapped]} has ${listed(partNames(device, swapped, this.controls))}.`;
    this.say(`${news}${others}`);
  }

  #use(device: Device, jobs: Chosen[Device]): void {
    this.choose({ ...this.controls.chosen, [device]: jobs });
  }
}
