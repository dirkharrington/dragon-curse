/** The sound of a picture that lands. */
export const LANDING = 'award-lands';

/** How much may move: everything, nothing that shakes or flashes, or nothing at all. */
export type Motion = 'full' | 'gentle' | 'none';

/** What the picture of one award looks like at a moment. */
export interface MedalLook {
  /** How far it still has to fall: 1 before it has begun, and 0 when it has landed. */
  height: number;
  /** How far it is beside its place while it trembles, in pixels. */
  aside: number;
  /** How much of its width can be seen while it turns round. */
  width: number;
  /** How much of its colours can be seen. With 0 it is only a shape. */
  colour: number;
  /** How bright the light on it is. */
  light: number;
}

/** What a show looks like at a moment. Where nothing else is said, everything goes from 0 to 1. */
export interface ShowLook {
  /** How dark the map behind a big show has become. */
  veil: number;
  /** How far the sign is from its place: 1 before it comes, and after it has gone. */
  away: number;
  readonly medals: readonly MedalLook[];
  /** How many of the letters of the name can be seen. */
  letters: number;
  /** How long the rays are, and how far they have turned, in radians. */
  rays: number;
  turn: number;
  /** How far the ring of light has come. With 0 there is none. */
  ring: number;
  /** How far the glint has come. With 0 there is none. */
  glint: number;
  /** How many seconds the sparks have been flying. With 0 there are none. */
  sparks: number;
}

/** When what happens, in milliseconds from the start. */
interface Times {
  /** When each picture has landed. */
  readonly landings: readonly number[];
  /** When the colours come out. */
  readonly burst: number;
  /** When the whole name can be read. */
  readonly standing: number;
  /** When nothing moves any more. */
  readonly rest: number;
  /** When the sign has gone. The big show stays until somebody closes it. */
  readonly over: number;
}

/** How long everything takes, in milliseconds. */
const MS = {
  /** The map behind a big show becomes dark. */
  veil: 180,
  /** The sign comes in and leaves. */
  arrive: 320,
  leave: 200,
  /** A picture falls. The next one lands so much later, but all of them take no longer than `row`. */
  fall: 280,
  next: 170,
  row: 1500,
  tremble: 340,
  /** Half of the time that a picture takes to turn round. */
  turn: 110,
  light: 260,
  ring: 480,
  rays: 260,
  glint: 420,
  sparks: 1600,
  /** Without turning round, the colours come slowly. */
  fade: 500,
} as const;

const SMALL: Times = { landings: [], burst: 700, standing: 1200, rest: 3400, over: 4000 };
/** From the burst until the name stands there, and until the rays come to rest. */
const [NAME_MS, REST_MS] = [900, 4200];
/** A press right after the show has opened was meant for something else. */
const EARLY_MS = 400;
/** How far the rays turn, in radians, and how far a picture trembles, in pixels. */
const TURN = 1.4;
const TREMBLE = [1, 0, -1, 0] as const;
const TREMBLE_MS = 32;
/** How long the first fall takes, and how high the sign bounces after it. More than this, and it would bounce out of the screen. */
const [FIRST_FALL, BOUNCE] = [0.6, 0.05];
const NOTHING: readonly string[] = [];

/** How much of something has passed at a moment, from 0 to 1. */
const passed = (ms: number, from: number, length: number): number => Math.max(0, Math.min(1, (ms - from) / length));

/** The same, but 0 again once it is over. */
const during = (ms: number, from: number, length: number): number => (ms < from + length ? passed(ms, from, length) : 0);

const slowingDown = (share: number): number => 1 - (1 - share) ** 2;

/** How high something is while it falls and bounces once. */
const dropped = (share: number): number => {
  if (share < FIRST_FALL) {
    return 1 - (share / FIRST_FALL) ** 2;
  }
  const again = (share - FIRST_FALL) / (1 - FIRST_FALL);
  return again * (1 - again) * 4 * BOUNCE;
};

const timesFor = (count: number): Times => {
  const step = Math.min(MS.next, MS.row / count);
  const landings = Array.from({ length: count }, (_none, index) => MS.fall * 2 + index * step);
  const burst = MS.fall * 2 + (count - 1) * step + MS.tremble;
  return { landings, burst, standing: burst + NAME_MS, rest: burst + REST_MS, over: Infinity };
};

/**
 * What happens when an award is won, from the first moment to the last. A small show takes
 * its time and leaves, and a big one stays until somebody closes it. It only says what
 * there is to see and to hear, so it can be tried out without a screen.
 */
export class AwardShow {
  readonly look: ShowLook;
  readonly #times: Times;
  #ms = 0;
  /** How long it has been open, however far it has jumped. */
  #open = 0;
  /** Up to when everything has been heard. */
  #heard = 0;

  /**
   * Opens a show.
   *
   * @param count How many pictures there are.
   * @param isBig Whether it fills the screen.
   */
  constructor(
    count: number,
    private readonly isBig: boolean,
    private readonly motion: Motion,
  ) {
    this.#times = isBig ? timesFor(count) : SMALL;
    this.look = {
      veil: 0,
      away: 1,
      medals: Array.from({ length: count }, () => ({ height: 0, aside: 0, width: 1, colour: 0, light: 0 })),
      letters: 0,
      rays: 0,
      turn: 0,
      ring: 0,
      glint: 0,
      sparks: 0,
    };
    if (motion === 'none') {
      this.#jump();
    }
    this.#see();
  }

  /** Whether the sign has gone. */
  get isOver(): boolean {
    return this.#ms >= this.#times.over;
  }

  /** Whether a picture shakes the screen when it lands. One after the other, they would shake it for a second and a half. */
  get isHeavy(): boolean {
    return this.motion === 'full' && this.isBig && this.look.medals.length === 1;
  }

  /** Whether everything there is to read is there. */
  get isStanding(): boolean {
    return this.#ms >= this.#times.standing;
  }

  /** How much of it somebody has seen, from 0 to 1. */
  get share(): number {
    return this.isBig ? Number(this.isStanding) : Math.min(1, this.#ms / this.#times.over);
  }

  /** As much of a name as has been written by now. */
  written(name: string): string {
    return name.slice(0, Math.ceil(name.length * this.look.letters));
  }

  /**
   * Lets time pass.
   *
   * @returns The sounds that belong to what has happened meanwhile.
   */
  pass(ms: number): readonly string[] {
    this.#ms += ms;
    this.#open += ms;
    this.#see();
    return this.#listen();
  }

  /**
   * Somebody wants to go on. The first time, that leads to the end of the show.
   *
   * @returns Whether there is nothing more to wait for.
   */
  press(): boolean {
    if (this.#open < EARLY_MS) {
      return false;
    }
    if (this.isStanding) {
      return true;
    }
    this.#jump();
    this.#see();
    return false;
  }

  /** Goes on where everything can be read. Only the fanfare is still to be heard. */
  #jump(): void {
    const { burst, standing } = this.#times;
    this.#heard = Math.max(this.#heard, burst - 1);
    this.#ms = standing;
  }

  #listen(): readonly string[] {
    const { landings, burst } = this.#times;
    const from = this.#heard;
    const to = this.#ms;
    this.#heard = to;
    // In almost every frame there is nothing, and then nothing is made either.
    let sounds = NOTHING;
    if (from < burst) {
      for (const ms of landings) {
        if (from < ms && ms <= to) {
          sounds = [...sounds, LANDING];
        }
      }
      if (to >= burst) {
        sounds = [...sounds, this.isBig ? 'award-grand' : 'award'];
      }
    }
    return sounds;
  }

  /** Works out what there is to see now. */
  #see(): void {
    const { look, motion } = this;
    const ms = this.#ms;
    const { burst, standing, rest, over } = this.#times;
    const isFull = motion === 'full';
    look.veil = motion === 'none' ? 1 : passed(ms, 0, MS.veil);
    look.away = this.#away(ms);
    look.letters = motion === 'none' ? 1 : passed(ms, burst + MS.turn, standing - burst - MS.turn);
    look.rays = motion === 'none' ? 1 : passed(ms, burst, MS.rays) * (1 - passed(ms, over - MS.leave * 2, MS.leave));
    look.turn = isFull ? TURN * slowingDown(passed(ms, burst, rest - burst)) : 0;
    look.ring = isFull ? during(ms, burst, MS.ring) : 0;
    look.glint = isFull ? during(ms, burst + MS.light, MS.glint) : 0;
    look.sparks = isFull ? (during(ms, burst, MS.sparks) * MS.sparks) / 1000 : 0;
    for (let index = 0; index < look.medals.length; index += 1) {
      this.#seeMedal(look.medals[index] as MedalLook, index);
    }
  }

  #away(ms: number): number {
    const { over } = this.#times;
    if (this.motion === 'none') {
      return Number(this.isOver);
    }
    if (this.isBig) {
      return 0;
    }
    const arrived = passed(ms, 0, MS.arrive);
    const coming = this.motion === 'full' ? dropped(arrived) : 1 - slowingDown(arrived);
    return Math.max(coming, passed(ms, over - MS.leave, MS.leave) ** 2);
  }

  #seeMedal(medal: MedalLook, index: number): void {
    const { motion } = this;
    const ms = this.#ms;
    const { landings, burst } = this.#times;
    const landing = landings[index] ?? 0;
    const fallen = landing === 0 ? 1 : passed(ms, landing - MS.fall, MS.fall);
    medal.height = 1 - fallen ** 2;
    if (motion !== 'full') {
      medal.colour = motion === 'none' ? 1 : passed(ms, burst, MS.fade);
      return;
    }
    const isTrembling = ms >= burst - MS.tremble && ms < burst - MS.turn;
    medal.aside = isTrembling ? (TREMBLE[(Math.floor(ms / TREMBLE_MS) + index) % TREMBLE.length] as number) : 0;
    medal.width = passed(Math.abs(ms - burst), 0, MS.turn);
    medal.colour = ms < burst ? 0 : 1;
    medal.light = ms < burst ? 0 : 1 - passed(ms, burst, MS.light);
  }
}
