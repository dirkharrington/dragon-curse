import { countOf, type Gear } from '../../../core/items/bag';
import { canWear } from '../../../core/items/use';
import { gearOf, newPiece, powerOf, powerWith, type GearPiece, type Power } from '../../../core/party/hero';
import { mostToBuy, openShop, sellingPrice, type Shop } from '../../../core/shop/shop';
import { lookup } from '../../../core/state/lookup';
import { pieceName, pieceWords } from '../gear';
import { STAT_WORDS } from '../party';
import type { Session } from '../session';
import { goldWords } from './mainMenu';
import {
  listOf,
  Page,
  sound,
  type Fact,
  type PageRow,
  type PageSignal,
  type SideView,
  type Table,
  type TableRow,
} from './page';

/** Marks the lines for single pieces of gear, which are not in the bag. */
const PIECE = 'piece-';
/** For how many heroes there is room for a line about every stat. */
const LISTED = 3;

/** Buying and selling, in the shop that a script has opened. */
export class ShopPage extends Page {
  protected readonly title: string;
  readonly #shop: Shop;

  constructor(private readonly session: Session) {
    super();
    const shop = openShop(session.content, session.state);
    if (shop === null) {
      throw new Error('No shop is open');
    }
    this.#shop = shop;
    this.title = shop.name;
  }

  protected override tabs(): readonly string[] {
    return ['Buy', 'Sell'];
  }

  protected override corner(): string {
    return goldWords(this.session);
  }

  protected override empty(): string {
    return 'Nothing to sell.';
  }

  protected rows(): readonly PageRow[] {
    return this.tab === 0 ? this.#stock() : this.#belongings();
  }

  protected side(row: PageRow | null): SideView | null {
    if (row === null) {
      return null;
    }
    const { content, state } = this.session;
    const piece = this.#pieceOf(row.id);
    const item = lookup(content.items, piece.itemId, 'item');
    const owned =
      item.kind === 'gear'
        ? `${state.armoury.filter((one) => this.#isLike(one, piece)).length}`
        : `${countOf(state.bag, item.id)} of ${item.limit}`;
    const inBag: Fact = { label: 'In the bag', value: owned };
    const about = { kind: 'facts', title: row.label } as const;
    if (item.kind !== 'gear') {
      return { ...about, facts: [inBag] };
    }
    const wearers = this.#wearers(item, piece);
    return state.party.length > LISTED
      ? { ...about, facts: [inBag], table: wearers }
      : { ...about, facts: [inBag, ...listOf(wearers)] };
  }

  protected pick({ id, label }: PageRow): readonly PageSignal[] {
    const { content, state } = this.session;
    const item = lookup(content.items, this.#pieceOf(id).itemId, 'item');
    if (this.tab === 0) {
      const { count } = mostToBuy(content, state, id);
      this.askCount(`Buy ${label}`, count, item.price as number, (chosen) => {
        this.session.do({ type: 'buy', itemId: id, count: chosen });
        this.say(
          item.kind === 'gear' ? 'Bought! You can put it on under Equipment in the menu.' : 'Bought!',
        );
        return [sound('coin')];
      });
      return [sound('confirm')];
    }
    const price = sellingPrice(item) as number;
    const sell = (count: number): readonly PageSignal[] => {
      this.session.do(
        id.startsWith(PIECE)
          ? { type: 'sellGear', piece: Number(id.slice(PIECE.length)) }
          : { type: 'sell', itemId: id, count },
      );
      this.say('Sold!');
      return [sound('coin')];
    };
    this.askCount(`Sell ${label}`, id.startsWith(PIECE) ? 1 : countOf(state.bag, id), price, sell);
    return [sound('confirm')];
  }

  /** Whether two pieces are the same thing: one off the shelf is, whatever a smith has done to it since. */
  #isLike(one: GearPiece, piece: GearPiece): boolean {
    return one.itemId === piece.itemId && (this.tab === 0 || one.level === piece.level);
  }

  /** What a line stands for. Everything but gear from the armoury is as good as new. */
  #pieceOf(id: string): GearPiece {
    return id.startsWith(PIECE)
      ? (this.session.state.armoury[Number(id.slice(PIECE.length))] as GearPiece)
      : newPiece(id);
  }

  #stock(): readonly PageRow[] {
    const { content, state } = this.session;
    return this.#shop.stock.map((id) => {
      const { name, description, price } = lookup(content.items, id, 'item');
      const { count, limit } = mostToBuy(content, state, id);
      return {
        id,
        label: name,
        value: String(price),
        detail: description,
        ...(count > 0
          ? {}
          : {
              reason: `${description} ${limit === 'gold' ? 'You cannot afford that.' : 'You cannot carry any more.'}`,
            }),
      };
    });
  }

  #belongings(): readonly PageRow[] {
    const { content, state } = this.session;
    const potions = Object.values(content.items).flatMap((item) => {
      const price = sellingPrice(item);
      return price !== null && countOf(state.bag, item.id) > 0
        ? [{ id: item.id, label: item.name, value: String(price), detail: item.description }]
        : [];
    });
    const pieces = state.armoury.flatMap((piece, index) => {
      const gear = gearOf(content.items, piece);
      const price = sellingPrice(gear);
      return price === null
        ? []
        : [
            {
              id: `${PIECE}${index}`,
              label: pieceName(content, piece),
              value: String(price),
              detail: pieceWords(content, piece),
            },
          ];
    });
    return [...potions, ...pieces];
  }

  /** Who could wear a piece, and what it would change. */
  #wearers(gear: Gear, piece: GearPiece): Table {
    const { content, state } = this.session;
    const stats = purposes(gear);
    const rows = state.party.map((hero): TableRow => {
      const { name: label } = lookup(content.heroes, hero.id, 'hero');
      if (!canWear(hero, gear)) {
        return { label, values: [], note: 'cannot use it' };
      }
      const now = powerOf(content, hero);
      const then = powerWith(content, hero.id, hero.xp, {
        ...hero.gear,
        [gear.slot]: piece,
      });
      const values = stats.map((stat): TableRow['values'][number] => {
        const [before, after] = [now[stat], then[stat]];
        const value = String(before);
        return before === after
          ? { value }
          : { value, next: String(after), trend: after > before ? 'up' : 'down' };
      });
      return { label, values };
    });
    return { heads: stats.map((stat) => STAT_WORDS[stat]), rows };
  }
}

/** The stats that a piece of gear is there for. What it costs is told on the page for equipment. */
const purposes = ({ bonus }: Gear): readonly (keyof Power)[] =>
  (Object.entries(bonus) as [keyof Power, number][]).flatMap(([stat, amount]) => (amount > 0 ? [stat] : []));
