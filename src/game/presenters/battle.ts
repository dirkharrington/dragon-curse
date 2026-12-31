import type {
  Battle,
  Foe,
  Enemy,
  LessonRound,
  OpenRiddle,
  Order,
  OrderWord,
  Phases,
  Plates,
  Riddle,
  Who,
} from '../../core/battle/battle';
import type { Difficulty } from '../../core/battle/difficulty';
import { dueIn } from '../../core/battle/fight';
import { ATTACK, type Skill, type Status, type Target } from '../../core/battle/effects';
import { countOf, type Potion } from '../../core/items/bag';
import { worksIn } from '../../core/items/use';
import { skillsOf, type Hero } from '../../core/party/hero';
import type { GameEvent } from '../../core/state/events';
import { lookup } from '../../core/state/lookup';
import type { Direction } from '../../core/world/direction';
import { amid, beatOf, ORDER_LABELS, type Look } from './battleWords';
import { knownOf } from './creatures';
import { temperName } from './gear';
import { MenuModel, wrapAround, type MenuItem } from './menu';
import { canReach, isAwake, sameAgain, type Orders } from './orders';
import { cardOf, cardWords, STATUS_WORDS, type HeroCard } from './party';
import type { Session } from './session';
import { capitalised, listed } from './text';

/** What the player is pressing. */
export interface BattleInput {
  readonly cursor: Direction | null;
  readonly confirm: boolean;
  readonly cancel: boolean;
  /** Whether the button is held down, so that everything goes by quicker. */
  readonly isHurrying: boolean;
}

/** Something the screen or the speakers have to do. */
export type BattleSignal =
  | { readonly type: 'sound'; readonly soundId: string }
  | { readonly type: 'look'; readonly look: Look }
  /** The battle was decided, so its music stops. */
  | { readonly type: 'decided' }
  /** Back to the field, with what is left to show there. */
  | { readonly type: 'over'; readonly events: readonly GameEvent[] };

/** An enemy as it should be drawn. */
export interface FoeView {
  readonly name: string;
  readonly enemyId: string;
  /** Its picture. There is another one for every plate that has come off, and one for the air. */
  readonly picture: string;
  readonly isStanding: boolean;
  /** Whether it is about to do something terrible. */
  readonly isPreparing: boolean;
  /** Whether it has raised a shield. */
  readonly isCovered: boolean;
  /** Whether it is in the air. */
  readonly isHigh: boolean;
  readonly ailments: readonly string[];
}

/** Who can be picked at the moment, and who the cursor is on. */
export interface Picking {
  readonly side: Who['side'];
  readonly index: number;
}

type MenuKind = 'root' | 'skills' | 'items' | 'answers';

/** The line of the menu with which the whole party strikes at once. */
const ALL_ATTACK = 'all-attack';

/** The line with which everybody does the same as in the last round. */
const SAME_AGAIN = 'same-again';

/** How much quicker a battle goes by while the button is held down. */
const HURRY = 3;

/** What stands next to an enemy that has left the ground. */
const IN_THE_AIR = 'In the air';

/** What stands next to an enemy whose blows grow from round to round, and once they do not any more. */
const HOT = { grows: 'Hot', most: 'Red hot' } as const;

interface OpenMenu {
  readonly kind: MenuKind;
  readonly model: MenuModel<BattleItem>;
}

interface BattleItem extends MenuItem {
  readonly detail: string;
}

interface OpenPicking {
  readonly side: Who['side'];
  readonly choices: readonly number[];
  at: number;
  readonly make: (target: number) => Order;
}

/** What is known about a fighter so far. The rules are always further on than the story. */
interface Told {
  readonly name: string;
  isStanding: boolean;
  isPreparing: boolean;
  isCovered: boolean;
  /** The plates that are left of its armour, and whether any have come off. */
  plates: number;
  isBattered: boolean;
  /** Its way of fighting, if there are several, and whether that is one in the air. */
  phase: number;
  isHigh: boolean;
  /** What it has taken from the heroes, or is about to take. */
  holds: string | null;
  /** How hot it is, in words. */
  heat: string | null;
  readonly ailments: Set<Status>;
}

const untold = ({
  name,
  hp,
  plates = 0,
  phase = -1,
}: {
  readonly name: string;
  readonly hp: number;
  readonly plates?: number;
  readonly phase?: number;
}): Told => ({
  name,
  isStanding: hp > 0,
  isPreparing: false,
  isCovered: false,
  plates,
  isBattered: false,
  phase,
  isHigh: false,
  holds: null,
  heat: null,
  ailments: new Set(),
});

/** What can be said of an enemy that is up to something. */
const stance = ({ isCovered, isPreparing, isHigh, plates }: Told): readonly string[] => [
  ...(isHigh ? ['in the air'] : []),
  ...(isCovered ? ['behind a shield'] : []),
  ...(plates > 0 ? [plates === 1 ? 'behind its last plate' : `behind ${plates} plates`] : []),
  ...(isPreparing ? ['getting ready for something terrible'] : []),
];

/** Makes a sentence of what there is to say, if there is anything. */
const sentence = (parts: readonly string[]): readonly string[] => {
  const text = listed(parts);
  return text === '' ? [] : [`${capitalised(text)}.`];
};

/** What is wrong with somebody. */
const troubles = ({ ailments }: Told): readonly string[] => [...ailments].map((status) => STATUS_WORDS[status]);

/** The same in the middle of a sentence. */
const inSentence = (told: Told): readonly string[] => troubles(told).map((word) => word.toLowerCase());

/** Everything that stands beside somebody in a battle. */
const words = (told: Told): readonly string[] => [
  ...troubles(told),
  ...(told.heat === null ? [] : [told.heat]),
  ...(told.holds === null ? [] : [told.holds]),
];

/** What stands below somebody who takes words, in the words of the menu. */
const takenWord = ({ type, word }: Extract<GameEvent, { type: 'wordNears' | 'wordTaken' }>): string =>
  `${type === 'wordNears' ? 'Next' : 'Has'}: ${ORDER_LABELS[word]}`;

/**
 * Tells a battle moment by moment, and collects the orders for the next round
 * in between.
 */
export class BattleModel {
  #enemyIds: readonly string[] = [];
  #foes: readonly Told[] = [];
  /** How many groups of enemies have come so far. */
  #wave = 0;
  readonly #heroes: readonly Told[];
  #cards: HeroCard[];
  #background: string;
  #queue: GameEvent[];
  #lines: readonly string[] = [];
  /** What the latest event added to the lines. */
  #news: readonly string[] = [];
  /** How long the current moment still lasts. `press` waits for the player. */
  #left: number | 'press' = 0;
  #isEnding = false;
  #isOver = false;
  #orders: (Order | null)[] = [];
  /** What everybody did the last time they could do anything. */
  #last: Orders = [];
  /** Whether most orders of this round are those of the last one, and only a few are asked. */
  #isRepeating = false;
  #hero = 0;
  #menus: OpenMenu[] = [];
  #picking: OpenPicking | null = null;
  /** Whether the player has been told how the hero is who waits for an order. */
  #isIntroduced = false;
  /** Whether nobody has an order for this round yet. Then the player is told how everybody is. */
  #isRoundNew = true;
  /** The latest round of a lesson that the teacher has talked about. */
  #taught = 0;

  constructor(
    private readonly session: Session,
    start: GameEvent,
    /** How hard the enemies hit. */
    private readonly difficulty: Difficulty = 'normal',
  ) {
    const { content, state } = session;
    const battle = this.#battle;
    this.#cards = state.party.map((hero) => cardOf(content, hero));
    this.#heroes = this.#cards.map(untold);
    this.#background = battle.formation.background;
    this.#meet(battle.foes);
    this.#queue = [start];
  }

  /** What is being told, or what the player has to know to give an order. */
  get lines(): readonly string[] {
    if (this.#picking !== null) {
      const { side, index } = this.picking as Picking;
      if (side === 'party') {
        const { name } = this.#cards[index] as HeroCard;
        return [`For ${name}?`, ...sentence(inSentence(this.#heroes[index] as Told))];
      }
      const foe = this.#foes[index] as Told;
      const known = this.#knownOf(index);
      const facts = [
        ...sentence([...inSentence(foe), ...stance(foe)]),
        ...[foe.heat, foe.holds].flatMap((words) => (words === null ? [] : [`${words}.`])),
        ...(known.length === 0 ? [] : [`${capitalised(known.join(', '))}.`]),
      ];
      return [`Aim at ${amid(foe.name)}?`, ...(facts.length === 0 ? [] : [facts.join(' ')])];
    }
    const menu = this.#menus.at(-1);
    if (menu === undefined) {
      return this.#lines;
    }
    const { reason, detail } = menu.model.selected;
    return [reason ?? detail];
  }

  /** The menu that is open, if it is time for orders. */
  get menu(): MenuModel | null {
    return this.#picking === null ? (this.#menus.at(-1)?.model ?? null) : null;
  }

  /** The menus to draw, from the first to the latest. Only the first stays while a target is picked. */
  get menus(): readonly MenuModel[] {
    const models = this.#menus.map(({ model }) => model);
    return this.#picking === null ? models : models.slice(0, 1);
  }

  /** Whether there is a choice that can be taken back. */
  get canGoBack(): boolean {
    return (
      this.#picking !== null ||
      this.#menus.length > 1 ||
      (this.activeHero !== null && (this.#isRepeating || this.#before >= 0))
    );
  }

  /** Who the cursor for targets is on. */
  get picking(): Picking | null {
    const picking = this.#picking;
    return picking === null
      ? null
      : { side: picking.side, index: picking.choices[picking.at] as number };
  }

  /** The hero who is waiting for an order. */
  get activeHero(): number | null {
    return this.#menus.length === 0 || this.isAsking ? null : this.#hero;
  }

  /** Whether the menu holds the answers to a riddle, which is meant for everyone. */
  get isAsking(): boolean {
    return this.#menus[0]?.kind === 'answers';
  }

  /** Whether the story waits for a button. */
  get isWaiting(): boolean {
    return this.#left === 'press';
  }

  /** The party, as far as the story has been told. */
  get heroes(): readonly HeroCard[] {
    return this.#cards;
  }

  /** Which group of enemies is there, from 0, as far as the story has been told. */
  get wave(): number {
    return this.#wave;
  }

  /** What is seen behind the fighters, as far as the story has been told. */
  get background(): string {
    return this.#background;
  }

  /** The enemies, as far as the story has been told. */
  get foes(): readonly FoeView[] {
    return this.#foes.map((foe, index) => ({
      name: foe.name,
      enemyId: this.#enemyIds[index] as string,
      picture: `${this.#lookOf(index)}${foe.isBattered ? `-${foe.plates}` : ''}${foe.isHigh ? '-high' : ''}`,
      isStanding: foe.isStanding,
      isPreparing: foe.isPreparing,
      isCovered: foe.isCovered,
      isHigh: foe.isHigh,
      ailments: [...(foe.isHigh ? [IN_THE_AIR] : []), ...words(foe)],
    }));
  }

  /** What is new on the screen in words, for people who cannot see it. */
  get words(): string {
    if (this.#picking !== null) {
      return this.#pickedName;
    }
    const menu = this.#menus.at(-1);
    if (menu === undefined) {
      return this.#news.join(' ');
    }
    const { id, label, value, reason, detail } = menu.model.selected;
    const line = value === undefined ? label : `${label}: ${value}`;
    if (menu.kind === 'answers') {
      return this.#isIntroduced ? line : `${detail} ${line}`;
    }
    // The question that stands above the other lines of the first menu goes without saying.
    if (menu.kind !== 'root' || id === ALL_ATTACK || (id === SAME_AGAIN && this.#isIntroduced)) {
      return `${line}. ${reason ?? detail}`;
    }
    // In a lesson nobody knows yet what there is to do, so it is said, unless the line does.
    const task = this.#due === undefined || this.#isIntroduced || reason !== undefined ? [] : [detail.replace(/\.$/, '')];
    // Whose turn it is comes last, right before what they can do.
    const others = this.#isRoundNew ? this.#cards.filter((_card, index) => index !== this.#hero) : [];
    const cards = this.#isIntroduced ? [] : [...others, this.#cards[this.#hero] as HeroCard];
    const isOwn = id === SAME_AGAIN || (id === 'flee' && this.#battle.formation.trial !== undefined);
    const more = reason ?? (isOwn ? detail : null);
    return [...cards.map((card) => cardWords(card)), ...task, line, ...(more === null ? [] : [more])].join('. ');
  }

  /** What the new words belong to, for whoever reads them: a riddle, or the hero who is waiting for an order. */
  get about(): string {
    const menu = this.#menus.at(-1);
    if (menu === undefined) {
      return '';
    }
    const { id, detail } = menu.model.selected;
    if (menu.kind === 'answers') {
      return this.#isIntroduced ? detail : '';
    }
    const card = this.#cards[this.#hero] as HeroCard;
    if (this.#picking !== null) {
      return card.name;
    }
    const isForAll = id === ALL_ATTACK || id === SAME_AGAIN;
    return menu.kind === 'root' && (isForAll || !this.#isIntroduced) ? '' : cardWords(card);
  }

  /** Puts the cursor on an enemy, a hero or a line of the menu. Tells whether it moved. */
  point(part: 'foe' | 'hero' | 'row', index: number): boolean {
    if (part === 'row') {
      const hasMoved = this.menu?.select(index) ?? false;
      this.#isIntroduced ||= hasMoved;
      return hasMoved;
    }
    const picking = this.#picking;
    const at = picking?.side === (part === 'foe' ? 'foes' : 'party') ? picking.choices.indexOf(index) : -1;
    if (picking === null || at < 0 || at === picking.at) {
      return false;
    }
    picking.at = at;
    return true;
  }

  /**
   * Lets time pass and reacts to the player.
   *
   * @param beatMs How long an ordinary moment lasts.
   */
  update(ms: number, input: BattleInput, beatMs: number): readonly BattleSignal[] {
    const signals: BattleSignal[] = [];
    if (this.#isOver) {
      return signals;
    }
    if (this.#picking !== null) {
      this.#pick(this.#picking, input, signals);
    } else if (this.#menus.length > 0) {
      this.#useMenu(input, signals);
    } else {
      const isPressed = input.confirm || input.cancel;
      if (isPressed) {
        this.#left = 0;
      } else if (this.#left !== 'press') {
        this.#left -= ms * (input.isHurrying ? HURRY : 1);
      }
    }
    if (this.#menus.length === 0) {
      this.#tell(signals, beatMs);
    }
    return signals;
  }

  get #battle(): Battle {
    const { battle } = this.session.state;
    if (battle === null) {
      throw new Error('There is no battle to show');
    }
    return battle;
  }

  /** What the next round is about, if the battle is a lesson. */
  get #due(): LessonRound | undefined {
    return dueIn(this.session.content, this.#battle);
  }

  /** What somebody is, if that is an enemy. */
  readonly #enemyOf = ({ side, index }: Who): Enemy | undefined =>
    side === 'foes'
      ? lookup(this.session.content.enemies, this.#enemyIds[index] as string, 'enemy')
      : undefined;

  /** The picture of an enemy, as long as nothing has happened to it. */
  #lookOf(index: number): string {
    const { phase } = this.#foes[index] as Told;
    const { id, drawnAs = id, phases } = this.#enemyOf({ side: 'foes', index }) as Enemy;
    return phases?.list[phase]?.picture ?? drawnAs;
  }

  /** Shows enemies who have not done anything yet. */
  #meet(foes: readonly Pick<Foe, 'enemyId' | 'name' | 'hp' | 'plates' | 'phase'>[]): void {
    this.#enemyIds = foes.map(({ enemyId }) => enemyId);
    this.#foes = foes.map(untold);
    foes.forEach(({ phase }, index) => {
      this.#enter(index, phase);
    });
  }

  /** Shows an enemy in one of its ways of fighting, and the light that belongs to it. */
  #enter(index: number, phase: number): void {
    const foe = this.#foes[index] as Told;
    const { background, high } = this.#enemyOf({ side: 'foes', index })?.phases?.list[phase] ?? {};
    foe.phase = phase;
    foe.isHigh = high !== undefined;
    this.#background = background ?? this.#background;
  }

  get #pickedName(): string {
    const { side, index } = this.picking as Picking;
    if (side === 'party') {
      return cardWords(this.#cards[index] as HeroCard);
    }
    const foe = this.#foes[index] as Told;
    return [foe.name, ...words(foe), ...stance(foe), ...this.#knownOf(index)].join(', ');
  }

  /** What the journal knows about an enemy. */
  #knownOf(index: number): readonly string[] {
    return knownOf(this.session.state, this.#enemyOf({ side: 'foes', index }) as Enemy);
  }

  // Telling

  #tell(signals: BattleSignal[], beatMs: number): void {
    while (this.#left !== 'press' && this.#left <= 0) {
      if (this.#isEnding) {
        // The last word has been said. What is left belongs to the field.
        this.#isOver = true;
        signals.push({ type: 'over', events: this.#queue });
        return;
      }
      const event = this.#queue.shift();
      if (event === undefined) {
        const { riddle, round } = this.#battle;
        const due = this.#due;
        if (due !== undefined && this.#taught < round) {
          this.#taught = round;
          this.#lines = [due.says];
          this.#news = this.#lines;
          this.#left = 'press';
        } else if (riddle === null) {
          this.#askForOrders();
        } else {
          this.#askRiddle(riddle);
        }
        if (this.#menus.length > 0) {
          return;
        }
        continue;
      }
      this.#show(event, signals, beatMs);
      this.#isEnding = event.type === 'battleEnded';
    }
  }

  #show(event: GameEvent, signals: BattleSignal[], beatMs: number): void {
    this.#apply(event);
    const beat = beatOf(this.session.content, event, (who) => this.#told(who).name, this.#enemyOf);
    if (beat.isNew) {
      this.#lines = beat.lines;
    } else if (beat.lines.length > 0) {
      // Who did it stays in the first line, and what came of it goes below.
      this.#lines = [...this.#lines.slice(0, 1), ...beat.lines];
    }
    if (beat.lines.length > 0) {
      // Which order is meant only stands below whoever takes it, so it is read out as well.
      const isAboutWord = event.type === 'wordNears' || event.type === 'wordTaken';
      this.#news = isAboutWord ? [...beat.lines, `${takenWord(event)}.`] : beat.lines;
    }
    if (event.type === 'battleWon' || event.type === 'battleLost') {
      signals.push({ type: 'decided' });
    }
    if (beat.soundId !== null) {
      signals.push({ type: 'sound', soundId: beat.soundId });
    }
    if (beat.look !== null) {
      signals.push({ type: 'look', look: beat.look });
    }
    this.#left = beat.time === 'press' ? 'press' : beat.time * beatMs;
  }

  #told({ side, index }: Who): Told {
    return (side === 'foes' ? this.#foes : this.#heroes)[index] as Told;
  }

  /** Brings what is shown one event further. */
  #apply(event: GameEvent): void {
    switch (event.type) {
      case 'hurt':
      case 'healed':
      case 'revived':
        this.#told(event.who).isStanding = true;
        this.#refreshCard(event.who, { hp: event.hp });
        break;
      case 'magicSpent':
      case 'magicRestored':
        this.#refreshCard(event.who, { mp: event.mp });
        break;
      case 'afflicted':
        this.#told(event.who).ailments.add(event.status);
        this.#refreshCard(event.who, {});
        break;
      case 'cured':
        this.#told(event.who).ailments.delete(event.status);
        this.#refreshCard(event.who, {});
        break;
      case 'fell':
        this.#told(event.who).ailments.clear();
        this.#told(event.who).isStanding = false;
        this.#told(event.who).isPreparing = false;
        this.#told(event.who).isCovered = false;
        // Nobody stays up there who is beaten, or keeps what was taken.
        this.#told(event.who).isHigh = false;
        this.#told(event.who).holds = null;
        this.#told(event.who).heat = null;
        this.#refreshCard(event.who, {});
        break;
      case 'rose':
        // Whatever was planned, or wrong, is over.
        this.#told(event.who).ailments.clear();
        this.#told(event.who).isPreparing = false;
        this.#told(event.who).isCovered = false;
        break;
      case 'foesCame': {
        const { enemies } = this.session.content;
        this.#wave += 1;
        this.#background = this.#battle.formation.background;
        this.#meet(
          event.foes.map((enemyId, index) => {
            const { hp, plates, phases } = lookup(enemies, enemyId, 'enemy');
            const phase = phases === undefined ? -1 : 0;
            return { enemyId, name: event.names[index] as string, hp, plates: plates?.count ?? 0, phase };
          }),
        );
        break;
      }
      case 'heated':
        this.#told(event.who).heat =
          event.heat === this.#enemyOf(event.who)?.heats?.most ? HOT.most : HOT.grows;
        break;
      case 'cooled':
        this.#told(event.who).heat = null;
        break;
      case 'coverRaised':
        this.#told(event.who).isCovered = true;
        break;
      case 'coverBroken':
        // What was planned behind the shield is off as well.
        this.#told(event.who).isCovered = false;
        this.#told(event.who).isPreparing = false;
        this.#told(event.who).ailments.add('stun');
        break;
      case 'plateLost':
      case 'plateMended':
        this.#told(event.who).plates = event.left;
        this.#told(event.who).isBattered = event.left < (this.#enemyOf(event.who)?.plates as Plates).count;
        break;
      case 'skillUsed':
        this.#told(event.who).isPreparing = lookup(
          this.session.content.skills,
          event.skillId,
          'skill',
        ).effects.some(({ type }) => type === 'windUp');
        break;
      case 'phaseBegan':
        this.#enemyIds.forEach((id, index) => {
          if (id === event.enemyId) {
            this.#enter(index, event.phase);
          }
        });
        break;
      case 'broughtDown': {
        const { index } = event.who;
        const { list } = this.#enemyOf(event.who)?.phases as Phases;
        this.#enter(index, ((this.#foes[index] as Told).phase + 1) % list.length);
        this.#told(event.who).isPreparing = false;
        this.#told(event.who).ailments.add('stun');
        break;
      }
      case 'wordNears':
      case 'wordTaken':
        this.#hold(event.enemyId, takenWord(event));
        break;
      case 'wordReturned':
        this.#hold(event.enemyId, null);
        break;
      case 'borrowed':
        this.#told(event.who).holds = `Has: ${temperName(this.session.content, event.temper)}`;
        break;
      case 'gaveBack':
        this.#told(event.who).holds = null;
        break;
      case 'levelGained': {
        const hero = this.session.state.party[event.index] as Hero;
        this.#cards[event.index] = cardOf(this.session.content, hero);
        break;
      }
      default:
        break;
    }
  }

  /** Shows what somebody has taken, on whoever of that kind is there. */
  #hold(enemyId: string, holds: string | null): void {
    this.#foes.forEach((foe, index) => {
      foe.holds = this.#enemyIds[index] === enemyId ? holds : foe.holds;
    });
  }

  #refreshCard({ side, index }: Who, changes: Partial<HeroCard>): void {
    if (side === 'party') {
      const card = this.#cards[index] as HeroCard;
      const told = this.#heroes[index] as Told;
      const ailments = troubles(told).filter((word) => word !== STATUS_WORDS.shielded);
      this.#cards[index] = {
        ...card,
        ailments,
        isShielded: told.ailments.has('shielded'),
        isFrozen: told.ailments.has('frozen'),
        ...changes,
      };
    }
  }

  // Giving orders

  /** Whether a hero can do anything this round. */
  #isAwake(index: number): boolean {
    return isAwake(this.session.state, this.#battle, index);
  }

  /** What everybody would do who does the same again. Nobody has an order if there is nothing to repeat. */
  get #same(): Orders {
    const { content, state } = this.session;
    return this.#due === undefined ? sameAgain(content, state, this.#battle, this.#last) : [];
  }

  /** Lets the player answer what somebody has asked. The question stands above the answers. */
  #askRiddle({ foe, index }: OpenRiddle): void {
    const enemy = lookup(this.session.content.enemies, this.#enemyIds[foe] as string, 'enemy');
    const { question, answers } = enemy.riddles?.list[index] as Riddle;
    const items = answers.map((label, option) => ({ id: String(option), label, detail: question }));
    this.#isIntroduced = false;
    this.#menus = [{ kind: 'answers', model: new MenuModel(items) }];
  }

  #askForOrders(): void {
    this.#orders = this.session.state.party.map(() => null);
    this.#isRoundNew = true;
    this.#isRepeating = false;
    this.#next(0);
  }

  /** Asks the next hero who can act and has no order yet, or plays the round when everyone has one. */
  #next(from: number): void {
    const { party } = this.session.state;
    const next = party.findIndex(
      (_hero, index) => index >= from && this.#orders[index] === null && this.#isAwake(index),
    );
    this.#menus = [];
    if (next < 0) {
      this.#last = this.#orders.map((order, index) => order ?? this.#last[index] ?? null);
      this.#queue.push(
        ...this.session.do({
          type: 'fight',
          orders: this.#orders.map((order) => order ?? { type: 'guard' }),
          difficulty: this.difficulty,
        }),
      );
      return;
    }
    this.#hero = next;
    this.#isIntroduced = false;
    this.#menus = [{ kind: 'root', model: new MenuModel(this.#rootItems()) }];
  }

  /** Why an order cannot be given, because it is not its time in a lesson or somebody has the word for it. */
  #missing(word: OrderWord | 'flee'): string | undefined {
    const due = this.#due;
    if (due !== undefined && due.due !== word) {
      return `Not now. ${due.how}`;
    }
    const { gone, left } = this.#battle.words;
    return gone === word
      ? `The word for that is gone, for ${left === 1 ? 'one more round' : `${left} more rounds`}.`
      : undefined;
  }

  #rootItems(): readonly BattleItem[] {
    const { name } = this.#cards[this.#hero] as HeroCard;
    const due = this.#due;
    const detail = due?.how ?? `What will ${name} do?`;
    const { canFlee, trial } = this.#battle.formation;
    const awake = this.session.state.party.filter((_hero, index) => this.#isAwake(index));
    const isFirst = this.#before < 0 && !this.#isRepeating;
    const canAllAttack = isFirst && awake.length > 1;
    const same = isFirst ? this.#same : [];
    const blow = lookup(this.session.content.skills, ATTACK, 'skill');
    const isFirstHigh = this.#firstFoe.lift > 0;
    const canAnyReach = this.#battle.conditions.some(
      (_conditions, index) => this.#isAwake(index) && this.#canReach(index, blow, [this.#firstFoe]),
    );
    return [
      ...(same.some((order) => order !== null)
        ? [{ id: SAME_AGAIN, label: 'Same again', detail: this.#sameWords(same) }]
        : []),
      {
        id: ATTACK,
        label: ORDER_LABELS.attack,
        detail,
        reason:
          this.#missing('attack') ??
          (this.#canReach(this.#hero, blow) ? undefined : `${name} cannot reach that high.`),
      },
      ...(canAllAttack
        ? [
            {
              id: ALL_ATTACK,
              label: 'All attack',
              detail: isFirstHigh
                ? 'Whoever can reach the first enemy strikes. The others defend.'
                : 'Everyone strikes the first enemy still standing.',
              reason: this.#missing('attack') ?? (canAnyReach ? undefined : 'Nobody can reach that high.'),
            },
          ]
        : []),
      {
        id: 'skills',
        label: ORDER_LABELS.skills,
        detail,
        reason:
          this.#missing('skills') ??
          (this.#skillItems().length === 0 ? `${name} has not learned any skills yet.` : undefined),
      },
      {
        id: 'items',
        label: ORDER_LABELS.items,
        detail,
        reason:
          this.#missing('items') ??
          (this.#bagItems().length === 0 ? 'Nothing in the bag would help here.' : undefined),
      },
      { id: 'guard', label: ORDER_LABELS.guard, detail, reason: this.#missing('guard') },
      {
        id: 'flee',
        label: 'Flee',
        detail: trial === undefined ? detail : 'You can leave at any time. It costs nothing.',
        reason:
          due !== undefined
            ? this.#missing('flee')
            : canFlee || trial !== undefined
              ? undefined
              : 'There is no way out of this fight.',
      },
    ];
  }

  /** Says who will do what, and who has to be asked. */
  #sameWords(orders: Orders): string {
    const { content } = this.session;
    const names = this.#cards.map(({ name }) => name);
    const deeds = orders.flatMap((order, index) => {
      if (order === null) {
        return [];
      }
      const deed =
        order.type === 'guard'
          ? ORDER_LABELS.guard
          : order.type === 'item'
            ? lookup(content.items, order.itemId, 'item').name
            : order.skillId === ATTACK
              ? ORDER_LABELS.attack
              : lookup(content.skills, order.skillId, 'skill').name;
      return [`${names[index] as string}: ${deed}.`];
    });
    const asked = names.filter((_name, index) => orders[index] === null && this.#isAwake(index));
    return [...deeds, ...(asked.length === 0 ? [] : [`${listed(asked)} will be asked.`])].join(' ');
  }

  #skillItems(): readonly BattleItem[] {
    const { content, state } = this.session;
    const hero = state.party[this.#hero] as Hero;
    const isSilenced = this.#battle.conditions[this.#hero]?.silence !== undefined;
    return skillsOf(content, hero)
      .map((id) => lookup(content.skills, id, 'skill'))
      .filter((skill) => worksIn(skill, 'battle'))
      .map((skill) => ({
        id: skill.id,
        label: skill.name,
        value: `${skill.cost} MP`,
        detail: skill.description,
        reason: isSilenced
          ? `${skill.description} Silent: skills do not work.`
          : skill.cost > hero.mp
            ? `${skill.description} Not enough MP.`
            : this.#canReach(this.#hero, skill)
              ? undefined
              : `${skill.description} It does not get up there.`,
      }));
  }

  /** The first enemy that still stands. */
  get #firstFoe(): Foe {
    return this.#battle.foes.find(({ hp }) => hp > 0) as Foe;
  }

  /** Whether a skill of a hero gets to any of the enemies, or is not meant for them. */
  #canReach(index: number, skill: Skill, foes = this.#battle.foes): boolean {
    const { content, state } = this.session;
    return canReach(content, state, this.#battle, index, skill, foes);
  }

  /** How many of an item are left after what the others have been told to use. */
  #remaining(itemId: string): number {
    const planned = this.#orders.filter((order) => order?.type === 'item' && order.itemId === itemId);
    return countOf(this.session.state.bag, itemId) - planned.length;
  }

  #bagItems(): readonly BattleItem[] {
    return Object.values(this.session.content.items)
      .filter(
        (item): item is Potion =>
          item.kind === 'potion' && this.#remaining(item.id) > 0 && worksIn(item, 'battle'),
      )
      .map(({ id, name, description }) => ({
        id,
        label: name,
        value: String(this.#remaining(id)),
        detail: description,
      }));
  }

  #useMenu({ cursor, confirm, cancel }: BattleInput, signals: BattleSignal[]): void {
    const { kind, model } = this.#menus.at(-1) as OpenMenu;
    if ((cursor === 'up' || cursor === 'down') && model.move(cursor === 'up' ? -1 : 1)) {
      this.#isIntroduced = true;
      signals.push({ type: 'sound', soundId: 'cursor' });
    }
    if (confirm) {
      const { id, reason } = model.selected;
      signals.push({ type: 'sound', soundId: reason === undefined ? 'confirm' : 'bump' });
      if (reason === undefined) {
        this.#isIntroduced = true;
        this.#choose(kind, id);
      }
    } else if (cancel && this.#goBack(kind)) {
      signals.push({ type: 'sound', soundId: 'cancel' });
    }
  }

  #choose(kind: MenuKind, id: string): void {
    const { content } = this.session;
    if (kind === 'answers') {
      this.#menus = [];
      this.#queue.push(...this.session.do({ type: 'answer', option: Number(id) }));
    } else if (kind === 'skills') {
      const { target } = lookup(content.skills, id, 'skill');
      this.#aim(target, (index) => ({ type: 'skill', skillId: id, target: index }));
    } else if (kind === 'items') {
      const { target } = lookup(content.items, id, 'item') as Potion;
      this.#aim(target, (index) => ({ type: 'item', itemId: id, target: index }));
    } else if (id === 'skills') {
      this.#menus.push({ kind: 'skills', model: new MenuModel(this.#skillItems()) });
    } else if (id === 'items') {
      this.#menus.push({ kind: 'items', model: new MenuModel(this.#bagItems()) });
    } else if (id === 'flee') {
      this.#menus = [];
      this.#queue.push(...this.session.do({ type: 'flee', difficulty: this.difficulty }));
    } else if (id === SAME_AGAIN) {
      this.#orders = [...this.#same];
      this.#isRepeating = true;
      this.#isRoundNew = false;
      this.#next(0);
    } else if (id === ALL_ATTACK) {
      const target = this.#foes.findIndex(({ isStanding }) => isStanding);
      const blow = lookup(content.skills, ATTACK, 'skill');
      this.#orders = this.#orders.map((_order, index): Order | null =>
        !this.#isAwake(index)
          ? null
          : this.#canReach(index, blow, [this.#firstFoe]) || this.#missing('guard') !== undefined
            ? { type: 'skill', skillId: ATTACK, target }
            : { type: 'guard' },
      );
      this.#next(this.#orders.length);
    } else if (id === 'guard') {
      this.#order({ type: 'guard' });
    } else {
      this.#aim('one-foe', (index) => ({ type: 'skill', skillId: ATTACK, target: index }));
    }
  }

  #aim(target: Target, make: OpenPicking['make']): void {
    if (target === 'one-foe') {
      const choices = this.#foes.flatMap(({ isStanding }, index) => (isStanding ? [index] : []));
      this.#picking = { side: 'foes', choices, at: 0, make };
    } else if (target === 'one-ally') {
      const choices = this.#cards.map((_card, index) => index);
      this.#picking = { side: 'party', choices, at: this.#hero, make };
    } else {
      this.#order(make(this.#hero));
    }
  }

  #pick(picking: OpenPicking, { cursor, confirm, cancel }: BattleInput, signals: BattleSignal[]): void {
    if (cursor !== null) {
      const by = cursor === 'left' || cursor === 'up' ? -1 : 1;
      const at = wrapAround(picking.at + by, picking.choices.length);
      if (at !== picking.at) {
        picking.at = at;
        signals.push({ type: 'sound', soundId: 'cursor' });
      }
    }
    if (confirm) {
      signals.push({ type: 'sound', soundId: 'confirm' });
      this.#picking = null;
      this.#order(picking.make(picking.choices[picking.at] as number));
    } else if (cancel) {
      signals.push({ type: 'sound', soundId: 'cancel' });
      this.#picking = null;
    }
  }

  #order(order: Order): void {
    this.#orders[this.#hero] = order;
    this.#isRoundNew = false;
    this.#next(this.#hero + 1);
  }

  /** The latest hero before this one who could give an order, or -1. */
  get #before(): number {
    return this.#orders.findLastIndex((order, index) => index < this.#hero && order !== null);
  }

  /** One step back: to the menu before, or to the hero before, or to the beginning. Tells whether there was one. */
  #goBack(kind: MenuKind): boolean {
    if (kind === 'answers') {
      return false;
    }
    if (kind !== 'root') {
      this.#menus.pop();
      return true;
    }
    if (this.#isRepeating) {
      this.#askForOrders();
      return true;
    }
    const before = this.#before;
    if (before < 0) {
      return false;
    }
    this.#orders[before] = null;
    this.#next(before);
    return true;
  }
}
