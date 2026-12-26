import { countOf, type Item, type Potion } from '../../../core/items/bag';
import { worksIn } from '../../../core/items/use';
import { gearOf, GEAR_SLOTS, type GearSlot } from '../../../core/party/hero';
import { lookup } from '../../../core/state/lookup';
import { pieceName, pieceWords } from '../gear';
import { sound, type PageRow, type PageSignal } from './page';
import { UsingPage } from './using';

const KINDS = ['potion', 'material', 'gear', 'key'] as const satisfies readonly Item['kind'][];

/** What the four places for gear are called. */
export const SLOT_WORDS: Readonly<Record<GearSlot, string>> = {
  weapon: 'Weapon',
  armour: 'Armour',
  shield: 'Shield',
  charm: 'Charm',
};

/** Everything the party carries. Potions can be used here. */
export class ItemsPage extends UsingPage {
  protected readonly title = 'Items';

  protected override tabs(): readonly string[] {
    return ['Potions', 'Materials', 'Gear', 'Keepsakes'];
  }

  protected rows(): readonly PageRow[] {
    const kind = KINDS[this.tab];
    return kind === 'gear' ? this.#gearRows() : this.#bagRows(kind);
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (KINDS[this.tab] === 'gear') {
      // It says already where to put it on.
      return [sound('bump')];
    }
    const item = lookup(this.session.content.items, id, 'item');
    if (item.kind !== 'potion') {
      const why = item.kind === 'material' ? 'A smith can use it.' : 'It cannot be used from the bag.';
      this.say(`${item.description} ${why}`);
      return [sound('bump')];
    }
    return this.use(
      item.target,
      0,
      (target) => ({ type: 'useItem', itemId: id, target }),
      () => countOf(this.session.state.bag, id) > 0,
    );
  }

  #bagRows(kind: Item['kind'] | undefined): readonly PageRow[] {
    const { content, state } = this.session;
    return Object.values(content.items)
      .filter((item) => item.kind === kind && countOf(state.bag, item.id) > 0)
      .map((item) => ({
        id: item.id,
        label: item.name,
        value: String(countOf(state.bag, item.id)),
        detail: item.description,
        ...(item.kind === 'potion' && !worksIn(item satisfies Potion, 'field')
          ? { reason: `${item.description} It only helps in battle.` }
          : {}),
      }));
  }

  /** The pieces nobody wears, sorted by where they go. */
  #gearRows(): readonly PageRow[] {
    const { content, state } = this.session;
    const pieces = state.armoury.map((piece, index) => ({ piece, id: String(index) }));
    return GEAR_SLOTS.flatMap((slot) =>
      pieces
        .filter(({ piece }) => gearOf(content.items, piece).slot === slot)
        .map(({ piece, id }) => ({
          id,
          label: pieceName(content, piece),
          value: SLOT_WORDS[slot],
          detail: `${pieceWords(content, piece)} Put it on under Equipment.`,
        })),
    );
  }
}
