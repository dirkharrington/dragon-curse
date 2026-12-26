import { canWear } from '../../../core/items/use';
import {
  GEAR_SLOTS,
  gearOf,
  levelAt,
  MAX_LEVEL,
  powerOf,
  powerWith,
  xpForLevel,
  type GearSlot,
  type Hero,
  type Power,
} from '../../../core/party/hero';
import { pieceName, pieceWords } from '../gear';
import { partyCards, STAT_WORDS } from '../party';
import type { Session } from '../session';
import { SLOT_WORDS } from './items';
import { Page, sound, type Fact, type PageRow, type PageSignal, type SideView } from './page';

const NOTHING = 'nothing';

/** Every stat with what it would become. */
export function compare(now: Power, then: Power | null): readonly Fact[] {
  return (Object.keys(STAT_WORDS) as (keyof Power)[]).map((stat): Fact => {
    const fact = { label: STAT_WORDS[stat], value: String(now[stat]) };
    return then === null || then[stat] === now[stat]
      ? fact
      : { ...fact, next: String(then[stat]), trend: then[stat] > now[stat] ? 'up' : 'down' };
  });
}

/** What everyone wears, and what they could wear instead. */
export class EquipmentPage extends Page {
  protected readonly title = 'Equipment';
  /** The place that is being changed, or null while looking at all four. */
  #slot: GearSlot | null = null;
  /** Whose gear is being changed, because the tab shows the place meanwhile. */
  #heroIndex = 0;

  constructor(private readonly session: Session) {
    super();
  }

  protected override tabs(): readonly string[] {
    // While choosing, left and right must not change the hero.
    return this.#slot === null
      ? partyCards(this.session.content, this.session.state).map(({ name }) => name)
      : [SLOT_WORDS[this.#slot]];
  }

  protected override empty(): string {
    return `There is no ${this.#slot as GearSlot} to put on.`;
  }

  protected rows(): readonly PageRow[] {
    return this.#slot === null ? this.#slotRows() : this.#choiceRows(this.#slot);
  }

  protected side(row: PageRow | null): SideView {
    const { content } = this.session;
    const hero = this.#hero;
    const now = powerOf(content, hero);
    const then =
      this.#slot === null || row === null
        ? null
        : powerWith(content, hero.id, hero.xp, {
            ...hero.gear,
            [this.#slot]: this.session.state.armoury[Number(row.id)] ?? null,
          });
    const level = levelAt(hero.xp);
    const toNext = level === MAX_LEVEL ? '-' : String(xpForLevel(level + 1) - hero.xp);
    return {
      kind: 'facts',
      title: `Level ${level}`,
      facts: [{ label: 'XP to next level', value: toNext }, ...compare(now, then)],
    };
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    const slot = this.#slot;
    if (slot === null) {
      this.#open(id as GearSlot);
      return [sound('confirm')];
    }
    this.session.do({
      type: 'equip',
      hero: this.#heroIndex,
      slot,
      piece: id === NOTHING ? null : Number(id),
    });
    this.#close(slot);
    return [sound('equip')];
  }

  protected override back(): readonly PageSignal[] {
    if (this.#slot === null) {
      return super.back();
    }
    this.#close(this.#slot);
    return [sound('cancel')];
  }

  get #hero(): Hero {
    const index = this.#slot === null ? this.tab : this.#heroIndex;
    return this.session.state.party[index] as Hero;
  }

  #open(slot: GearSlot): void {
    this.#slot = slot;
    this.#heroIndex = this.tab;
    this.tab = 0;
    this.startOver();
  }

  #close(slot: GearSlot): void {
    this.#slot = null;
    this.tab = this.#heroIndex;
    this.startOver(GEAR_SLOTS.indexOf(slot));
  }

  #slotRows(): readonly PageRow[] {
    const { content } = this.session;
    const { gear } = this.#hero;
    return GEAR_SLOTS.map((slot) => {
      const piece = gear[slot];
      return {
        id: slot,
        label: SLOT_WORDS[slot],
        value: piece === null ? 'Empty' : pieceName(content, piece),
        detail: piece === null ? 'Nothing here.' : pieceWords(content, piece),
      };
    });
  }

  #choiceRows(slot: GearSlot): readonly PageRow[] {
    const { content, state } = this.session;
    const hero = this.#hero;
    const choices = state.armoury.flatMap((piece, index) => {
      const gear = gearOf(content.items, piece);
      return gear.slot === slot && canWear(hero, gear)
        ? [{ id: String(index), label: pieceName(content, piece), detail: pieceWords(content, piece) }]
        : [];
    });
    if (hero.gear[slot] === null) {
      return choices;
    }
    const detail = choices.length === 0 ? `There is no other ${slot}. Go without?` : 'Go without.';
    return [...choices, { id: NOTHING, label: 'Take it off', detail }];
  }
}
