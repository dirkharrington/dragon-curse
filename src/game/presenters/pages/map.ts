import { knownQuests, type QuestEntry } from '../../../core/journal/journal';
import { lookup } from '../../../core/state/lookup';
import type { Point } from '../../../core/world/direction';
import { knownPlaces, marksOn, OFFERS, placeOf, regionOf, type Mark, type Offer, type Region } from '../../../core/world/chart';
import { isUnseen } from '../../../core/world/sight';
import type { Session } from '../session';
import { capitalised } from '../text';
import { Page, sound, type PageRow, type PageSignal, type SideView } from './page';

/** What a mark is called, on its own and as one of several things. */
const OFFER_WORDS: Readonly<Record<Offer, readonly [name: string, one: string]>> = {
  shrine: ['Shrine', 'a shrine'],
  inn: ['Inn', 'a bed for the night'],
  anvil: ['Anvil', 'an anvil'],
  shop: ['Shop', 'a shop'],
};

/** What a place is called that nobody has been to yet. */
const NEW_PLACE = 'Not on the map yet';

/** The second tab. */
const EVERYWHERE = 1;

/** Closer than this, there is no need to say in which direction something lies. */
const BESIDE = 1.5;
/** This much further one way than the other counts as straight on. */
const STRAIGHT = 2.5;

/** In which direction something lies from the party. */
export function bearing(from: Point, to: Point): string {
  const [x, y] = [to.x - from.x, to.y - from.y];
  if (Math.max(Math.abs(x), Math.abs(y)) <= BESIDE) {
    return 'Right beside you.';
  }
  const upDown = Math.abs(x) > Math.abs(y) * STRAIGHT ? '' : y < 0 ? 'north' : 'south';
  const across = Math.abs(y) > Math.abs(x) * STRAIGHT ? '' : x < 0 ? 'west' : 'east';
  return `${capitalised([upDown, across].filter(Boolean).join('-'))} of you.`;
}

/** Several things in a sentence of their own. */
const sentenceOf = (offers: readonly Offer[]): string => {
  const words = offers.map((offer) => OFFER_WORDS[offer][1]);
  const [last] = words.slice(-1);
  return words.length < 2
    ? words.map((word) => `${capitalised(word)}.`).join('')
    : `${capitalised(words.slice(0, -1).join(', '))} and ${last}.`;
};

/** The place where the party is, and all the places where it has been. */
export class MapPage extends Page {
  protected readonly title = 'Map';
  /** The region whose places are listed, or null while the regions themselves are. */
  #region: Region | null = null;

  constructor(private readonly session: Session) {
    super();
  }

  protected override tabs(): readonly string[] {
    // Inside a region, left and right must not leave it.
    return this.#region === null ? ['Here', 'Everywhere'] : [this.#region.name];
  }

  protected override corner(): string {
    return (this.#isHere ? this.#homeRegion?.name : undefined) ?? '';
  }

  protected override empty(): string {
    return this.session.content.unmapped[this.#mapId] ?? 'As far as you can see, there is nothing to mark here.';
  }

  protected rows(): readonly PageRow[] {
    if (this.#isHere) {
      return this.#marks.map((mark) => this.#rowOf(mark));
    }
    return this.#region === null ? this.#regions() : this.#places(this.#region);
  }

  protected side(row: PageRow | null): SideView | null {
    if (this.#isHere) {
      const selected = this.#marks.findIndex(({ id }) => id === row?.id);
      return this.#isUnmapped(this.#mapId) ? null : this.#chart(this.#mapId, selected);
    }
    if (row === null) {
      return null;
    }
    const { id } = row;
    return this.#region === null
      ? {
          kind: 'facts',
          title: id,
          facts: this.#questsIn(id).map(({ quest }) => ({ label: 'Quest', value: quest.name })),
        }
      : this.#chart(id, -1);
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    if (this.#isHere || this.#region !== null) {
      // There is nothing to do here but look.
      return [sound('bump')];
    }
    this.#region = this.session.content.regions.find(({ name }) => name === id) as Region;
    this.tab = 0;
    this.startOver();
    return [sound('confirm')];
  }

  protected override back(): readonly PageSignal[] {
    if (this.#region === null) {
      return super.back();
    }
    const { name } = this.#region;
    this.#region = null;
    this.tab = EVERYWHERE;
    this.startOver(this.#regions().findIndex(({ id }) => id === name));
    return [sound('cancel')];
  }

  /** Every list of places begins where the party is. */
  protected override startOver(line?: number): void {
    const here = this.#region === null ? this.#homeRegion?.name : this.#homePlace;
    super.startOver(line ?? Math.max(0, this.rows().findIndex(({ id }) => id === here)));
  }

  get #isHere(): boolean {
    return this.#region === null && this.tab !== EVERYWHERE;
  }

  get #mapId(): string {
    return this.session.state.position.mapId;
  }

  get #homeRegion(): Region | undefined {
    return regionOf(this.session.content, this.#mapId);
  }

  /** The place in the list that the party is in, even if it is inside a house there. */
  get #homePlace(): string | undefined {
    return placeOf(this.session.content, this.#mapId);
  }

  get #marks(): readonly Mark[] {
    return this.#isUnmapped(this.#mapId) ? [] : marksOn(this.session.content, this.session.state, this.#mapId);
  }

  #isUnmapped(mapId: string): boolean {
    return Object.hasOwn(this.session.content.unmapped, mapId);
  }

  #nameOf(mapId: string): string {
    return lookup(this.session.content.maps, mapId, 'map').name;
  }

  #rowOf(mark: Mark): PageRow {
    const { id, offers, to, shopId, isDoor } = mark;
    const [first] = offers;
    // One thing alone stands at the end of the line already.
    const what = offers.length > 1 ? `${sentenceOf(offers)} ` : '';
    const { shops } = this.session.content;
    const detail = what + bearing(this.session.state.position, mark);
    if (to === undefined) {
      const name = OFFER_WORDS[first as Offer][0];
      const label = shopId === undefined ? name : lookup(shops, shopId, 'shop').name;
      return { id, label, ...(label === name ? {} : { value: name }), detail };
    }
    return {
      id,
      label: to === null ? NEW_PLACE : this.#nameOf(to),
      value: first === undefined ? (isDoor === true ? 'Door' : 'Way') : OFFER_WORDS[first][0],
      detail,
    };
  }

  #questsIn(region: string): readonly QuestEntry[] {
    const { content, state } = this.session;
    return knownQuests(state.flags, content.quests).filter((entry) => !entry.isDone && entry.region === region);
  }

  /** Where the party has been, and where somebody waits for it. */
  #regions(): readonly PageRow[] {
    const { content, state } = this.session;
    return content.regions.flatMap((region) => {
      const { name, about } = region;
      const { length: quests } = this.#questsIn(name);
      const isHome = region === this.#homeRegion;
      const isNew = knownPlaces(state, region).length === 0;
      if (isNew && quests === 0 && !isHome) {
        return [];
      }
      return {
        id: name,
        label: name,
        ...(quests === 0 ? {} : { value: `${quests} ${quests === 1 ? 'quest' : 'quests'}` }),
        detail: about,
        // The reason stands alone: what it is like somewhere is for those who have been there.
        ...(isNew ? { reason: 'The map does not know any place there yet.' } : {}),
      };
    });
  }

  #places(region: Region): readonly PageRow[] {
    const { content, state } = this.session;
    return knownPlaces(state, region).map((id) => {
      const offered = marksOn(content, state, id).flatMap(({ offers }) => offers);
      const offers = sentenceOf(OFFERS.filter((offer) => offered.includes(offer)));
      const isNew = isUnseen(lookup(content.maps, id, 'map'), state.seen[id] as string);
      const about = isNew
        ? 'You know its shrine. The map fills in when you go there.'
        : offers || 'No shrine, no bed, no anvil and no shop, as far as you know.';
      return {
        id,
        label: this.#nameOf(id),
        ...(id === this.#homePlace ? { value: 'Here' } : {}),
        detail: content.unmapped[id] ?? about,
      };
    });
  }

  #chart(mapId: string, selected: number): SideView {
    const { content, state } = this.session;
    const isMapped = !this.#isUnmapped(mapId);
    const { x, y } = state.position;
    return {
      kind: 'map',
      title: this.#nameOf(mapId),
      mapId: isMapped ? mapId : null,
      marks: isMapped
        ? marksOn(content, state, mapId).map((mark) => ({ x: mark.x, y: mark.y, picture: mark.offers[0] ?? 'way' }))
        : [],
      you: isMapped && mapId === this.#mapId ? { x, y } : null,
      selected: selected < 0 ? null : selected,
    };
  }
}
