import { ACTIONS, type Action, type ActionState, type DirectionAction } from './actions';
import type { Controls } from './controls';

/** The parts of a gamepad that matter here. */
export interface PadLike {
  readonly buttons: readonly { readonly pressed: boolean }[];
  readonly axes: readonly number[];
  /** The browser says `standard` when it knows where every button is. */
  readonly mapping: string;
}

const STANDARD = 'standard';
const PAD_SLOTS = 4;
const UNPLUGGED: PadLike = { buttons: [], axes: [], mapping: STANDARD };
/** The directional pad. */
const WALKING: Readonly<Record<number, DirectionAction>> = { 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const DEAD_ZONE = 0.5;

/** Where a stick points, if anywhere. */
const directionOf = (x = 0, y = 0): DirectionAction | null => {
  if (Math.abs(x) > DEAD_ZONE && Math.abs(x) >= Math.abs(y)) {
    return x < 0 ? 'left' : 'right';
  }
  return Math.abs(y) > DEAD_ZONE ? (y < 0 ? 'up' : 'down') : null;
};

/** Where the sticks point. Both can be used, so that one hand is enough. */
const sticks = ({ axes, mapping }: PadLike): DirectionAction | null => {
  const left = directionOf(axes[0], axes[1]);
  // On an unknown gamepad, these may be triggers instead.
  return left ?? (mapping === STANDARD ? directionOf(axes[2], axes[3]) : null);
};

/** Reads the gamepads, since browsers send no events for them. */
export class Gamepads {
  /** What every button that is held has begun. It ends that, whatever it would do by then. */
  readonly #held = Array.from({ length: PAD_SLOTS }, () => new Map<number, Action | null>());
  /** Which gamepads were there last time. */
  readonly #wasThere = this.#held.map(() => false);

  /** Turns buttons and sticks into actions. */
  constructor(
    private readonly actions: ActionState,
    private readonly controls: Controls,
  ) {}

  /** Call this once every frame. */
  poll(pads: readonly (PadLike | null)[]): void {
    this.controls.hasUnknownPad = pads.some((pad) => pad !== null && pad.mapping !== STANDARD);
    this.#held.forEach((held, slot) => {
      const isThere = Boolean(pads[slot]);
      if (!isThere && this.#wasThere[slot] === false) {
        // Hardly anybody has four of them.
        return;
      }
      this.#wasThere[slot] = isThere;
      // A gamepad that has gone lets go of everything it held.
      const pad = pads[slot] ?? UNPLUGGED;
      this.#feel(held, pad);
      const now = new Set([...held.values(), sticks(pad)]);
      for (const action of ACTIONS) {
        if (now.has(action)) {
          this.actions.press(`pad${slot}`, action);
        } else {
          this.actions.release(`pad${slot}`, action);
        }
      }
    });
  }

  #feel(held: Map<number, Action | null>, { buttons }: PadLike): void {
    for (const button of held.keys()) {
      if (buttons[button]?.pressed !== true) {
        held.delete(button);
      }
    }
    buttons.forEach(({ pressed }, button) => {
      if (pressed && !held.has(button)) {
        held.set(button, this.#begin(button));
      }
    });
  }

  /** What a button does that has just been pressed. It does nothing if somebody waited for it. */
  #begin(button: number): Action | null {
    const part = String(button);
    return this.controls.hear('gamepad', part)
      ? null
      : (WALKING[button] ?? this.controls.jobOf('gamepad', part) ?? null);
  }
}
