import { countOf, type Item, type Potion } from '../../../core/items/bag';
import { worksIn } from '../../../core/items/use';
import { gearOf, GEAR_SLOTS, type GearSlot } from '../../../core/party/hero';
import { lookup } from '../../../core/state/lookup';
import { sound, type PageRow, type PageSignal } from './page';
import { UsingPage } from './using';

const KINDS = ['potion', 'gear', 'key'] as const satisfies readonly Item['kind'][];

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
    return ['Potions', 'Gear', 'Keepsakes'];
  }

  protected rows(): readonly PageRow[] {
    const kind = KINDS[this.tab];
    return kind === 'gear' ? this.#gearRows() : this.#bagRows(kind);
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    const item = lookup(this.session.content.items, id, 'item');
    if (item.kind !== 'potion') {
      // There is nothing to do with it but look. Gear says where it goes already.
      if (item.kind === 'key') {
        this.say(`${item.description} It cannot be used from the bag.`);
      }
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
    const pieces = state.armoury.map((piece) => gearOf(content.items, piece));
    return GEAR_SLOTS.flatMap((slot) =>
      pieces
        .filter((gear) => gear.slot === slot)
        .map((gear) => ({
          id: gear.id,
          label: gear.name,
          value: SLOT_WORDS[slot],
          detail: `${gear.description} Put it on under Equipment.`,
        })),
    );
  }
}
