import { ACTIONS, type Action, type ActionState } from './actions';
import {
  boxAt,
  drop,
  measure,
  placeOf,
  settle,
  TOUCH_GROUPS,
  USUAL_PLACES,
  type Box,
  type TouchBoxes,
  type TouchGroup,
  type TouchLook,
  type TouchPlaces,
  type TouchScreen,
} from './touchLayout';

/** The buttons on a touch screen, as the game sees them. */
export interface TouchButtons {
  /** Whether there are any. Devices with a keyboard and a mouse have none. */
  readonly isThere: boolean;
  /** Shows them as somebody has chosen. */
  show(look: TouchLook, places: TouchPlaces): void;
  /**
   * Lets them be dragged instead of pressed, until it is called with null.
   *
   * @param onDrop Gets the new places after every drop, or null when the buttons had to go back.
   */
  move(onDrop: ((places: TouchPlaces | null) => void) | null): void;
}

/** The parts of the page that the buttons have to do with. */
export interface TouchParts {
  /** Has everything in it, and is as large as the screen. */
  readonly stage: HTMLElement;
  /** Has the two groups in it, and in them every button with its `data-action`. */
  readonly pad: HTMLElement;
  /** Where large text stands. */
  readonly words: HTMLElement;
}

/** Tells whether a device is used with fingers. That can change, for example when a tablet gets a mouse. */
export type Fingers = Pick<MediaQueryList, 'matches' | 'addEventListener'>;

const PARTS: Readonly<Record<TouchGroup, string>> = { arrows: '.arrows', round: '.buttons' };

/** How far a finger goes before it drags, in pixels. Until then it is a tap that did not stay quite still. */
const SHAKY = 8;

/** A group that a finger holds, and where on it. */
interface Drag {
  readonly pointerId: number;
  readonly group: TouchGroup;
  readonly grip: { readonly x: number; readonly y: number };
  /** Where the finger came down, and what the button there does, if there is one. */
  readonly from: { readonly x: number; readonly y: number; readonly action: Action | undefined };
  /** Where it is now, or null as long as nobody has moved it. */
  box: Box | null;
}

/** What the button at or around an element does, if anything. */
const actionOf = (element: Element | null): Action | undefined => {
  const button = element?.closest<HTMLElement>('[data-action]');
  return ACTIONS.find((action) => action === button?.dataset['action']);
};

/** Where a part of the page is. Whatever has been moved counts as if it had not. */
const boxOf = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement): Box => ({
  x: offsetLeft,
  y: offsetTop,
  width: offsetWidth,
  height: offsetHeight,
});

/**
 * The buttons for touch screens. A thumb can slide from one arrow to the next
 * without lifting. The style sheet says where they are and how large, and this
 * only changes what somebody has chosen.
 */
export class TouchPad implements TouchButtons {
  readonly #stage: HTMLElement;
  readonly #groups: Readonly<Record<TouchGroup, HTMLElement>>;
  /** What every finger presses. */
  readonly #holding = new Map<number, Action>();
  /** The fingers that go on pressing the same, whatever lies under them by now. */
  readonly #settled = new Set<number>();
  readonly #stop = new AbortController();
  #look: TouchLook = { size: 'normal', arrows: 'left', seeThrough: 'off', sideways: 'beside' };
  #places = USUAL_PLACES;
  #onDrop: ((places: TouchPlaces | null) => void) | null = null;
  #drag: Drag | null = null;

  constructor(
    private readonly parts: TouchParts,
    private readonly actions: ActionState,
    private readonly fingers: Fingers,
  ) {
    const { stage, pad } = parts;
    this.#stage = stage;
    this.#groups = {
      arrows: pad.querySelector(PARTS.arrows) as HTMLElement,
      round: pad.querySelector(PARTS.round) as HTMLElement,
    };
    this.#connect();
  }

  get isThere(): boolean {
    return this.fingers.matches;
  }

  show(look: TouchLook, places: TouchPlaces): void {
    if (places !== this.#places || String(Object.values(look)) !== String(Object.values(this.#look))) {
      this.#settle();
    }
    this.#look = look;
    this.#places = places;
    this.#stage.classList.toggle('is-swapped', look.arrows === 'right');
    this.#stage.classList.toggle('is-over', look.sideways === 'over');
    this.parts.pad.dataset['seeThrough'] = look.seeThrough;
    // The picture has more or less room now, and looks for its size when the window changes. So does this.
    this.#window.dispatchEvent(new Event('resize'));
  }

  move(onDrop: ((places: TouchPlaces | null) => void) | null): void {
    this.#settle();
    this.#onDrop = onDrop;
    this.#drag = null;
    this.#stage.classList.toggle('is-moving', onDrop !== null);
    this.#arrange();
  }

  /** Stops listening to fingers. */
  disconnect(): void {
    this.#stop.abort();
  }

  get #window(): Window {
    return this.#stage.ownerDocument.defaultView as Window;
  }

  get #isLarge(): boolean {
    return this.#stage.closest('.is-large') !== null;
  }

  get #screen(): TouchScreen {
    const { clientWidth, clientHeight } = this.#stage;
    return {
      width: clientWidth,
      height: clientHeight,
      usual: { arrows: boxOf(this.#groups.arrows), round: boxOf(this.#groups.round) },
      words: this.#isLarge ? boxOf(this.parts.words) : null,
    };
  }

  /** A finger that is down while the buttons change does not press what comes to lie under it. */
  #settle(): void {
    for (const pointerId of this.#holding.keys()) {
      this.#settled.add(pointerId);
    }
  }

  /** Gives the groups their size and their places on the screen as it is now. */
  #arrange(): void {
    if (!this.isThere) {
      return;
    }
    const { style, classList, clientWidth, clientHeight } = this.#stage;
    const measures = measure(this.#look.size, { width: clientWidth, height: clientHeight }, this.#isLarge);
    classList.toggle('is-stacked', measures?.isStacked === true);
    for (const group of TOUCH_GROUPS) {
      style.setProperty(`--${group}`, measures === null ? null : `${measures[group]}px`);
    }
    const screen = this.#screen;
    this.#put(settle(screen, this.#places, this.#look.arrows), screen.usual);
  }

  #put(boxes: Partial<TouchBoxes>, usual: TouchBoxes): void {
    for (const group of TOUCH_GROUPS) {
      const box = boxes[group];
      if (box !== undefined) {
        const [x, y] = [box.x - usual[group].x, box.y - usual[group].y];
        this.#groups[group].style.translate = x === 0 && y === 0 ? '' : `${x}px ${y}px`;
      }
    }
  }

  #connect(): void {
    const { pad } = this.parts;
    const options = { signal: this.#stop.signal };
    const page = pad.ownerDocument;
    pad.addEventListener(
      'pointerdown',
      (event) => {
        event.preventDefault();
        if (this.#onDrop === null) {
          this.#feel(event);
        } else {
          this.#grab(event);
        }
      },
      options,
    );
    page.addEventListener(
      'pointermove',
      (event) => {
        if (this.#holding.has(event.pointerId)) {
          if (!this.#settled.has(event.pointerId)) {
            this.#feel(event);
          }
        } else if (this.#drag?.pointerId === event.pointerId) {
          this.#pull(this.#drag, event);
        }
      },
      options,
    );
    for (const name of ['pointerup', 'pointercancel'] as const) {
      page.addEventListener(
        name,
        (event) => {
          this.#letGo(event);
          if (this.#drag?.pointerId === event.pointerId) {
            this.#release(this.#drag, name === 'pointerup');
          }
        },
        options,
      );
    }
    pad.addEventListener(
      'click',
      (event) => {
        // Screen readers click without touching. After a touch, the count is 1 or more.
        const action = actionOf(event.target as Element);
        if (event.detail === 0 && action !== undefined) {
          this.#tap(action);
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
    const arrange = (): void => {
      // Whoever turns the device while they drag something begins again.
      this.#drag = null;
      this.#arrange();
    };
    this.#window.addEventListener('resize', arrange, options);
    this.fingers.addEventListener('change', arrange, options);
  }

  /** Presses a button and lets it go at once. */
  #tap(action: Action): void {
    this.actions.press('tap', action);
    this.actions.release('tap', action);
  }

  #letGo({ pointerId }: PointerEvent): void {
    const action = this.#holding.get(pointerId);
    this.#settled.delete(pointerId);
    if (action !== undefined) {
      this.actions.release(`touch${pointerId}`, action);
      this.#holding.delete(pointerId);
    }
  }

  #feel(event: PointerEvent): void {
    const { pointerId, clientX, clientY } = event;
    const name = actionOf(this.#stage.ownerDocument.elementFromPoint(clientX, clientY));
    if (name === undefined || this.#holding.get(pointerId) === name) {
      return;
    }
    this.#letGo(event);
    this.#holding.set(pointerId, name);
    this.actions.press(`touch${pointerId}`, name);
  }

  /** Takes hold of a group. A second finger does not get another one. */
  #grab({ target, pointerId, clientX, clientY }: PointerEvent): void {
    const group = TOUCH_GROUPS.find((name) => this.#groups[name].contains(target as Element));
    if (group !== undefined && this.#drag === null) {
      const box = settle(this.#screen, this.#places, this.#look.arrows)[group];
      this.#drag = {
        pointerId,
        group,
        grip: { x: clientX - box.x, y: clientY - box.y },
        from: { x: clientX, y: clientY, action: actionOf(target as Element) },
        box: null,
      };
    }
  }

  #pull(drag: Drag, { clientX, clientY }: PointerEvent): void {
    const { from, box } = drag;
    if (box === null && Math.hypot(clientX - from.x, clientY - from.y) < SHAKY) {
      return;
    }
    const screen = this.#screen;
    const { arrows } = this.#look;
    const { width, height } = screen.usual[drag.group];
    const wanted = { x: clientX - drag.grip.x, y: clientY - drag.grip.y, width, height };
    drag.box = boxAt(placeOf(wanted, screen, arrows), wanted, screen, arrows);
    this.#put({ [drag.group]: drag.box }, screen.usual);
  }

  /** Lets go of a group. It stays there, or goes back to where it was. If it has not moved, that was a tap. */
  #release({ group, box, from }: Drag, isMeant: boolean): void {
    this.#drag = null;
    if (!isMeant) {
      this.#arrange();
    } else if (box !== null) {
      const places = drop(this.#screen, this.#places, this.#look.arrows, group, box);
      if (places === null) {
        this.#arrange();
      }
      this.#onDrop?.(places);
    } else if (from.action !== undefined) {
      this.#tap(from.action);
    }
  }
}
