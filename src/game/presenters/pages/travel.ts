import { isHere, travelPlaces } from '../../../core/world/travel';
import type { Session } from '../session';
import { Page, sound, type PageRow, type PageSignal, type SideView } from './page';

/** Going from shrine to shrine, at one where a script has opened the list. */
export class TravelPage extends Page {
  protected readonly title = 'Travel';

  constructor(private readonly session: Session) {
    super();
    // What is near in the story is near in the list as well.
    this.startOver(Math.max(0, this.#places.findIndex((place) => isHere(session.state, place))));
  }

  get #places(): ReturnType<typeof travelPlaces> {
    return travelPlaces(this.session.content, this.session.state);
  }

  protected rows(): readonly PageRow[] {
    return this.#places.map((place) => ({
      id: place.id,
      label: place.name,
      detail: place.about,
      ...(isHere(this.session.state, place)
        ? { value: 'Here', reason: `${place.about} You are here.` }
        : {}),
    }));
  }

  protected side(row: PageRow | null): SideView | null {
    return this.#places
      .filter(({ id }) => id === row?.id)
      .map(({ name, region }): SideView => ({
        kind: 'facts',
        title: name,
        facts: [{ label: 'Region', value: region }],
      }))[0] ?? null;
  }

  protected pick({ id }: PageRow): readonly PageSignal[] {
    this.session.do({ type: 'travel', placeId: id });
    return [sound('shrine'), { type: 'closed' }];
  }
}
