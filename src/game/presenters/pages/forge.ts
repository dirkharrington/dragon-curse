import {
  canPay,
  gearPlaces,
  isMarked,
  missingFor,
  nextUpgrade,
  pieceAt,
  TEMPER_FROM,
  tempersFor,
  type GearPlace,
  type Mark,
  type Price,
  type TemperPlan,
} from '../../../core/forge/forge';
import { countOf, type Material } from '../../../core/items/bag';
import { bonusOf, type GearPiece, type Power } from '../../../core/party/hero';
import { lookup } from '../../../core/state/lookup';
import { leaderOf } from '../../../core/state/state';
import { markOf, pieceName, pieceWords, temperName } from '../gear';
import { STAT_WORDS } from '../party';
import type { Session } from '../session';
import { listed } from '../text';
import { goldWords } from './mainMenu';
import { Page, sound, type Fact, type PageRow, type PageSignal, type SideView } from './page';

const TEMPER_TAB = 1;

const better = (piece: GearPiece): GearPiece => ({ ...piece, level: piece.level + 1 });

/** Making gear better, at the forge that a script has opened. */
export class ForgePage extends Page {
  protected readonly title = 'Forge';
  /** The piece that a temper is being chosen for, or null while looking at all of them. */
  #chosen: number | null = null;

  constructor(private readonly session: Session) {
    super();
  }

  protected override tabs(): readonly string[] {
    // While choosing, left and right must not leave the piece.
    return this.#chosen === null
      ? ['Upgrade', 'Temper']
      : [pieceName(this.session.content, this.#pieceIn(this.#chosen))];
  }

  protected override corner(): string {
    return goldWords(this.session);
  }

  protected override empty(): string {
    return 'You have no gear to work on.';
  }

  protected rows(): readonly PageRow[] {
    if (this.#chosen !== null) {
      const piece = this.#pieceIn(this.#chosen);
      return this.#tempers(piece).map((plan) => this.#temperRow(plan, piece));
    }
    return this.#places.map((place, index) => this.#pieceRow(place, index));
  }

  protected side(row: PageRow | null): SideView | null {
    if (row === null) {
      return null;
    }
    if (this.#chosen !== null) {
      const { name, price } = this.#planOf(row.id);
      return { kind: 'facts', title: name, facts: this.#priceFacts(price) };
    }
    const { content } = this.session;
    const piece = this.#pieceIn(Number(row.id));
    const title = pieceName(content, piece);
    if (this.tab === TEMPER_TAB) {
      const value = piece.temper === null ? 'None' : temperName(content, piece.temper);
      const temper = { label: 'Temper', value };
      return { kind: 'facts', title, facts: [...this.#gearFacts(piece, piece), temper] };
    }
    const price = nextUpgrade(content, piece);
    return {
      kind: 'facts',
      title,
      facts:
        price === null
          ? this.#gearFacts(piece, piece)
          : [...this.#gearFacts(piece, better(piece)), ...this.#priceFacts(price)],
    };
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (this.#chosen !== null) {
      this.#askToTemper(this.#chosen, this.#planOf(id));
    } else if (this.tab === TEMPER_TAB) {
      this.#chosen = Number(id);
      this.tab = 0;
      this.startOver();
    } else {
      this.#askToUpgrade(Number(id));
    }
    return [sound('confirm')];
  }

  protected override back(): readonly PageSignal[] {
    if (this.#chosen === null) {
      return super.back();
    }
    this.#leave(this.#chosen);
    return [sound('cancel')];
  }

  /** Goes back from the tempers to the list of all gear. */
  #leave(index: number): void {
    this.#chosen = null;
    this.tab = TEMPER_TAB;
    this.startOver(index);
  }

  get #places(): readonly GearPlace[] {
    return gearPlaces(this.session.state);
  }

  #pieceIn(index: number): GearPiece {
    const { state } = this.session;
    return pieceAt(state, this.#places[index] as GearPlace) as GearPiece;
  }

  #tempers(piece: GearPiece): readonly TemperPlan[] {
    return tempersFor(this.session.content, this.session.state, piece);
  }

  #planOf(id: string): TemperPlan {
    return this.session.content.forge.tempers.find((plan) => plan.id === id) as TemperPlan;
  }

  #askToUpgrade(index: number): void {
    const { content, state } = this.session;
    const piece = this.#pieceIn(index);
    const price = nextUpgrade(content, piece) as Price;
    const mark = this.#markOn(better(piece));
    const smith = lookup(content.heroes, leaderOf(state).id, 'hero').name;
    const promise =
      mark === null ? '' : ` It will bear ${smith}'s mark. ${mark.name}: ${mark.description}`;
    this.ask(`Forge it? That takes ${this.#words(price)}.${promise}`, 'Forge it', 'Not now', () => {
      this.session.do({ type: 'upgrade', place: this.#places[index] as GearPlace });
      const done = `Done: ${pieceName(content, this.#pieceIn(index))}.`;
      this.say(mark === null ? done : `${done} ${smith} has put his mark on it.`);
      return [sound('hammer')];
    });
  }

  #askToTemper(index: number, { id, name, price }: TemperPlan): void {
    const { content } = this.session;
    const { temper } = this.#pieceIn(index);
    const loss = temper === null ? '' : ` ${temperName(content, temper)} will be lost.`;
    this.ask(`Temper it? That takes ${this.#words(price)}.${loss}`, 'Temper it', 'Not now', () => {
      this.session.do({ type: 'temper', place: this.#places[index] as GearPlace, temper: id });
      this.#leave(index);
      this.say(`Done: ${pieceName(content, this.#pieceIn(index))} is tempered with ${name}.`);
      return [sound('hammer')];
    });
  }

  #pieceRow(place: GearPlace, index: number): PageRow {
    const { content, state } = this.session;
    const piece = this.#pieceIn(index);
    const wearer = 'hero' in place ? state.party[place.hero]?.id : undefined;
    const reason = this.tab === TEMPER_TAB ? this.#whyNoTemper(piece) : this.#whyNoUpgrade(piece);
    const promise = this.tab === TEMPER_TAB ? null : this.#promiseOf(piece);
    return {
      id: String(index),
      label: pieceName(content, piece),
      ...(wearer === undefined ? {} : { value: lookup(content.heroes, wearer, 'hero').name }),
      detail: promise ?? pieceWords(content, piece),
      // There is no room for its temper and a reason. The other tab tells the temper anyway.
      ...(reason === null
        ? {}
        : { reason: `${promise ?? pieceWords(content, { ...piece, temper: null })} ${reason}` }),
    };
  }

  #temperRow({ id, name, description, price }: TemperPlan, piece: GearPiece): PageRow {
    const isDone = piece.temper === id;
    const reason = isDone ? 'It is tempered like that already.' : this.#whyNot(price);
    return {
      id,
      label: name,
      ...(isDone ? { value: 'Now' } : {}),
      detail: description,
      ...(reason === null ? {} : { reason: `${description} ${reason}` }),
    };
  }

  #whyNoUpgrade(piece: GearPiece): string | null {
    const price = nextUpgrade(this.session.content, piece);
    return price === null ? 'This is as good as it gets.' : this.#whyNot(price);
  }

  #whyNoTemper(piece: GearPiece): string | null {
    if (piece.level < TEMPER_FROM) {
      return `Only gear from +${TEMPER_FROM} on can be tempered.`;
    }
    return this.#tempers(piece).length === 0 ? 'Nobody knows how to temper this.' : null;
  }

  /** What the party is short of, and where to look for what is rare. It is null if the party can pay. */
  #whyNot(price: Price): string | null {
    const { state } = this.session;
    return canPay(state, price)
      ? null
      : `You still need ${this.#words(missingFor(state, price), ({ foundIn }) =>
          foundIn === undefined ? '' : ` from ${foundIn}`,
        )}.`;
  }

  /** A price in words, such as "60 gold and 3 Iron Scrap". */
  #words({ gold, materials }: Price, hintOf: (material: Material) => string = () => ''): string {
    return listed([
      ...(gold > 0 ? [`${gold} gold`] : []),
      ...Object.entries(materials).map(([itemId, count]) => {
        const material = this.#material(itemId);
        const { name, plural = name } = material;
        return `${count} ${count === 1 ? name : plural}${hintOf(material)}`;
      }),
    ]);
  }

  #material(itemId: string): Material {
    return lookup(this.session.content.items, itemId, 'item') as Material;
  }

  /** The mark on a piece, or null as long as it has none. */
  #markOn(piece: GearPiece): Mark | null {
    return isMarked(piece) ? markOf(this.session.content, piece) : null;
  }

  /** What the mark will do that a piece gets with its next level, or null if it gets none. */
  #promiseOf(piece: GearPiece): string | null {
    const mark = this.#markOn(piece) === null ? this.#markOn(better(piece)) : null;
    return mark && `With its next level it bears a mark. ${mark.name}: ${mark.description}`;
  }

  /** What a piece does for its wearer, and what it would do, with the mark that is on it by then. */
  #gearFacts(now: GearPiece, then: GearPiece): readonly Fact[] {
    const mark = this.#markOn(then);
    const fact: readonly Fact[] =
      mark === null
        ? []
        : this.#markOn(now) === null
          ? [{ label: 'Mark', value: 'None', next: mark.name, trend: 'up' }]
          : [{ label: 'Mark', value: mark.name }];
    return [...this.#bonusFacts(now, then), ...fact];
  }

  #bonusFacts(now: GearPiece, then: GearPiece): readonly Fact[] {
    const { items } = this.session.content;
    const after = bonusOf(items, then);
    return (Object.entries(bonusOf(items, now)) as [keyof Power, number][]).map(([stat, amount]) => {
      const fact = { label: STAT_WORDS[stat], value: String(amount) };
      return after[stat] === amount ? fact : { ...fact, next: String(after[stat]), trend: 'up' };
    });
  }

  /** What some work costs, and how much of it the party has. */
  #priceFacts(price: Price): readonly Fact[] {
    const { bag, gold } = this.session.state;
    const fact = (label: string, value: string, isEnough: boolean): Fact => ({
      label,
      value,
      ...(isEnough ? {} : { trend: 'down' }),
    });
    return [
      fact('Gold', String(price.gold), gold >= price.gold),
      ...Object.entries(price.materials).map(([itemId, count]) => {
        const had = countOf(bag, itemId);
        const left = had > count ? `, ${had - count} left` : '';
        return fact(this.#material(itemId).name, `${Math.min(had, count)} of ${count}${left}`, had >= count);
      }),
    ];
  }
}
