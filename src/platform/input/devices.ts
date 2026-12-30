import type { Action, ActionState } from './actions';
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
