/** A box of the page itself, in front of the game, with a title. */
export interface Box {
  readonly dialog: HTMLDialogElement;
  readonly title: HTMLElement;
  /** Is done as soon as the box is closed, in whatever way. */
  closed(): Promise<void>;
}

/** Makes an element with a text in it. */
export function make<Name extends keyof HTMLElementTagNameMap>(
  document: Document,
  name: Name,
  text = '',
): HTMLElementTagNameMap[Name] {
  const element = document.createElement(name);
  element.textContent = text;
  return element;
}

/** Adds a box to the page. The name goes into the names of its parts, so it must be the only one. */
export function makeBox(parent: HTMLElement, name: string): Box {
  const { ownerDocument } = parent;
  const dialog = make(ownerDocument, 'dialog');
  dialog.className = 'box';
  dialog.id = name;
  const title = make(ownerDocument, 'h2');
  title.id = `${name}-title`;
  dialog.setAttribute('aria-labelledby', title.id);
  dialog.append(title);
  // What is typed while the box is open is not meant for the game, wherever the cursor is.
  // The game does hear when a key is let go, or it would think that the one that opened the
  // box is still held down.
  ownerDocument.defaultView?.addEventListener(
    'keydown',
    (event) => {
      if (dialog.open) {
        event.stopPropagation();
      }
    },
    { capture: true },
  );
  // The game reacts as soon as a finger goes down, so the box can open below it. When that finger
  // is lifted, it would press whatever the box has put there. Keys and screen readers count 0 clicks.
  let isTouched = false;
  dialog.addEventListener('pointerdown', () => {
    isTouched = true;
  });
  dialog.addEventListener('close', () => {
    isTouched = false;
  });
  dialog.addEventListener(
    'click',
    (event) => {
      if (event.detail > 0 && !isTouched) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { capture: true },
  );
  // Phaser listens to the whole page, and would press what is behind the box.
  for (const type of ['pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchcancel'] as const) {
    dialog.addEventListener(type, (event) => {
      event.stopPropagation();
    });
  }
  parent.append(dialog);
  const closed = (): Promise<void> =>
    new Promise((resolve) => {
      dialog.addEventListener(
        'close',
        () => {
          resolve();
        },
        { once: true },
      );
    });
  return { dialog, title, closed };
}
