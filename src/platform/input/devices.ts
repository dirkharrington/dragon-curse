import { ACTIONS, type Action, type ActionState } from './actions';
import type { Controls } from './controls';
import { canChoose } from './keys';

/** The keys that make a shortcut out of another one. On their own they are keys like any other. */
const SHORTCUT_KEYS = /^(Control|Alt|Meta)/;
const LETTER = /^\p{L}$/u;

/** Connects the keyboard. Returns a function that disconnects it again. */
export function connectKeyboard(target: Window, actions: ActionState, controls: Controls): () => void {
  const stop = new AbortController();
  const options = { signal: stop.signal };
  /** What every key that is held has begun. It ends that, whatever it would do by then. */
  const held = new Map<string, Action>();
  target.addEventListener(
    'keydown',
    (event) => {
      const { code, key } = event;
      const isShortcut = event.ctrlKey || event.metaKey || event.altKey;
      if (isShortcut && !SHORTCUT_KEYS.test(code)) {
        return;
      }
      // Together with Shift, a key only tells its letter, and not another sign that is on it.
      if (!event.shiftKey || LETTER.test(key)) {
        controls.learn(code, key);
      }
      const isAwaited = controls.isListeningTo('keyboard');
      const action = controls.jobOf('keyboard', code);
      if (isAwaited ? canChoose('keyboard', code) : action !== undefined) {
        // Keeps the arrow keys and the space bar from scrolling the page, for example.
        event.preventDefault();
      }
      if (event.repeat || controls.hear('keyboard', code) || action === undefined) {
        return;
      }
      held.set(code, action);
      actions.press(code, action);
    },
    options,
  );
  target.addEventListener(
    'keyup',
    ({ code }) => {
      const action = held.get(code);
      if (action !== undefined) {
        held.delete(code);
        actions.release(code, action);
      }
    },
    options,
  );
  target.addEventListener(
    'blur',
    () => {
      held.clear();
      actions.releaseAll();
    },
    options,
  );
  return () => {
    stop.abort();
  };
}

/** What the button at or around an element does, if anything. */
const actionOf = (element: Element | null): Action | undefined => {
  const button = element?.closest<HTMLElement>('[data-action]');
  return ACTIONS.find((action) => action === button?.dataset['action']);
};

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
    const name = actionOf(under);
    if (name === undefined || holding.get(event.pointerId) === name) {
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
    'click',
    (event) => {
      // Screen readers click without touching. After a touch, the count is 1 or more.
      const action = actionOf(event.target as Element);
      if (event.detail === 0 && action !== undefined) {
        actions.press('click', action);
        actions.release('click', action);
      }
    },
    options,
  );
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
