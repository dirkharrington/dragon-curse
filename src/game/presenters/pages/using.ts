import type { Who } from '../../../core/battle/battle';
import type { Target } from '../../../core/battle/effects';
import type { Command, GameEvent } from '../../../core/state/events';
import { beatOf } from '../battleWords';
import { partyCards, type HeroCard } from '../party';
import type { Session } from '../session';
import { Page, sound, type PageSignal, type SideView } from './page';

const isWho = (event: GameEvent): event is GameEvent & { readonly who: Who } => 'who' in event;

/** A page from which something can be used on the party. */
export abstract class UsingPage extends Page {
  constructor(protected readonly session: Session) {
    super();
  }

  protected side(): SideView {
    const { content, state } = this.session;
    return { kind: 'party', heroes: partyCards(content, state), cursor: null };
  }

  /**
   * Uses something, after asking on whom if that matters.
   *
   * @param isLeft Tells whether it could be used once more.
   */
  protected use(
    target: Target,
    user: number,
    make: (target: number) => Command,
    isLeft: () => boolean,
  ): readonly PageSignal[] {
    const go = (hero: number): readonly PageSignal[] => {
      const isUseful = this.#do(make(hero));
      if (!isLeft()) {
        this.stopAsking();
      }
      return [sound(isUseful ? 'heal' : 'no-effect')];
    };
    if (target !== 'one-ally') {
      return go(user);
    }
    this.askHero(user, this.session.state.party.length, go);
    return [sound('confirm')];
  }

  /** Changes the game and says what came of it. Tells whether anything did. */
  #do(command: Command): boolean {
    const { content } = this.session;
    const before = this.session.state;
    const cards = partyCards(content, before);
    const words = this.session
      .do(command)
      .filter(isWho)
      .flatMap((event) => beatOf(content, event, ({ index }) => (cards[index] as HeroCard).name).lines);
    const isUseful = this.session.state !== before;
    this.say(
      words.length > 0
        ? words.join(' ')
        : isUseful
          ? 'The smell is terrible. Wild creatures will stay away for a while.'
          : 'That would do nothing right now.',
    );
    return isUseful;
  }
}
