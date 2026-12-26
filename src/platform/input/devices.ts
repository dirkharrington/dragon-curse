import { ACTIONS, KEYS, padActions, type Action, type ActionState, type PadLike } from './actions';

/** Connects the keyboard. Returns a function that disconnects it again. */
export function connectKeyboard(target: Window, actions: ActionState): () => void {
  const stop = new AbortController();
  const options = { signal: stop.signal };
  target.addEventListener(
    'keydown',
    (event) => {
      const action = KEYS[event.code];
      if (action === undefined || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      // Keeps the arrow keys and the space bar from scrolling the page.
      event.preventDefault();
      if (!event.repeat) {
        actions.press(event.code, action);
      }
    },
    options,
  );
  target.addEventListener(
    'keyup',
    (event) => {
      const action = KEYS[event.code];
      if (action !== undefined) {
        actions.release(event.code, action);
      }
    },
    options,
  );
  target.addEventListener(
    'blur',
    () => {
      actions.releaseAll();
    },
    options,
  );
  return () => {
    stop.abort();
  };
}

/** Reads the gamepads. Call once every frame, since browsers send no events for them. */
export function pollGamepads(pads: readonly (PadLike | null)[], actions: ActionState): void {
  pads.forEach((pad, index) => {
    if (pad === null) {
      return;
    }
    const held = padActions(pad);
    for (const action of ACTIONS) {
      if (held.has(action)) {
        actions.press(`pad${index}`, action);
      } else {
        actions.release(`pad${index}`, action);
      }
    }
  });
}

const isAction = (name: string | undefined): name is Action =>
  ACTIONS.some((action) => action === name);

/**
 * Connects the buttons for touch screens: every element with `data-action`. A
 * thumb can slide from one arrow to the next without lifting.
 */
export function connectTouchPad(pad: HTMLElement, actions: ActionState): () => void {
  const stop = new AbortController();
  const options = { signal: stop.signal };
  const holding = new Map<number, Action>();

  const letGo = (event: PointerEvent): void => {
    const action = holding.get(event.pointerId);
    if (action !== undefined) {
      actions.release(`touch${event.pointerId}`, action);
      holding.delete(event.pointerId);
    }
  };
  const feel = (event: PointerEvent): void => {
    const under = pad.ownerDocument.elementFromPoint(event.clientX, event.clientY);
    const name = under?.closest<HTMLElement>('[data-action]')?.dataset['action'];
    if (!isAction(name) || holding.get(event.pointerId) === name) {
      return;
    }
    letGo(event);
    holding.set(event.pointerId, name);
    actions.press(`touch${event.pointerId}`, name);
  };

  pad.addEventListener(
    'pointerdown',
    (event) => {
      event.preventDefault();
      feel(event);
    },
    options,
  );
  pad.addEventListener(
    'pointermove',
    (event) => {
      if (holding.has(event.pointerId)) {
        feel(event);
      }
    },
    options,
  );
  for (const name of ['pointerup', 'pointercancel'] as const) {
    pad.ownerDocument.addEventListener(name, letGo, options);
  }
  pad.addEventListener(
    'contextmenu',
    (event) => {
      event.preventDefault();
    },
    options,
  );
  return () => {
    stop.abort();
  };
}
