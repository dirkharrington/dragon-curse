import type { Formation } from '../battle/battle';
import { powerOf } from '../party/hero';
import type { Command, GameEvent } from '../state/events';
import { lookup } from '../state/lookup';
import { everybody, type Content, type GameState } from '../state/state';

/** Something that leaves no trace in a game. It has to be seen while it happens. */
export type FeatId =
  /** A boss was beaten, and nobody of several fell. */
  | 'nobody-fell'
  /** A boss was beaten with nothing from the bag. */
  | 'bag-shut'
  /** A boss was beaten in a few rounds. */
  | 'short-fight'
  /** Somebody who asks riddles was beaten, and heard no wrong answer. */
  | 'no-wrong-answer'
  /** Nobody had a weapon in hand, and they won. */
  | 'bare-hands'
  /** All four ran away from a single enemy. */
  | 'ran-from-one'
  | 'was-beaten'
  /** Somebody paid for a bed, and nobody needed one. */
  | 'wide-awake'
  /** Something from the bag was meant for somebody who needed nothing. */
  | 'needless-potion';

/** The most rounds of a short fight. */
export const SHORT_FIGHT = 5;

/** As many as there can be. */
const FULL_PARTY = 4;

/** What has happened in a battle so far. */
interface FightNotes {
  readonly formation: Formation;
  readonly rounds: number;
  readonly hasFallen: boolean;
  readonly hasUsedBag: boolean;
  readonly right: number;
  readonly wrong: number;
}

/** What has to be remembered between two commands. */
export interface FeatNotes {
  /** The battle that is being fought, or the last one there was. */
  readonly fight: FightNotes;
  /** Whether somebody has been paid since the script began. */
  readonly hasPaid: boolean;
}

const begin = (formation: Formation): FightNotes => ({
  formation,
  rounds: 0,
  hasFallen: false,
  hasUsedBag: false,
  right: 0,
  wrong: 0,
});

/** What to remember before anything has happened. */
export const NO_NOTES: FeatNotes = {
  fight: begin({ foes: [], background: '', canFlee: false }),
  hasPaid: false,
};

const everyFoe = ({ foes, more = [] }: Formation): readonly string[] => [foes, ...more].flat();

/** What there is to say about a battle that was won. */
const victory = (content: Content, fight: FightNotes, { party }: GameState): readonly FeatId[] => {
  const { formation, rounds, hasFallen, hasUsedBag, right, wrong } = fight;
  const isBoss = everyFoe(formation).some((id) => lookup(content.enemies, id, 'enemy').isBoss);
  const found: readonly (readonly [FeatId, boolean])[] = [
    ['nobody-fell', isBoss && party.length > 1 && !hasFallen],
    ['bag-shut', isBoss && !hasUsedBag],
    ['short-fight', isBoss && rounds <= SHORT_FIGHT],
    ['no-wrong-answer', right > 0 && wrong === 0],
    ['bare-hands', party.every(({ gear }) => gear.weapon === null)],
  ];
  return found.filter(([, isTrue]) => isTrue).map(([feat]) => feat);
};

/** Whether nobody could be any better. */
const areAllFresh = (content: Content, state: GameState): boolean =>
  everybody(state).every((hero) => {
    const { maxHp, maxMp } = powerOf(content, hero);
    return hero.hp === maxHp && hero.mp === maxMp;
  });

/**
 * Looks on while somebody plays, and recognises feats. It only ever looks, and cannot
 * change a game.
 *
 * @param before The game as it was before the command.
 * @param events What came of the command.
 */
export function watchFeats(
  content: Content,
  notes: FeatNotes,
  before: GameState,
  command: Command,
  events: readonly GameEvent[],
): { readonly notes: FeatNotes; readonly feats: readonly FeatId[] } {
  let { fight, hasPaid } = notes;
  const feats: FeatId[] = [];
  if (events.length > 0 && (command.type === 'fight' || command.type === 'flee')) {
    fight = { ...fight, rounds: fight.rounds + 1 };
  }
  for (const event of events) {
    switch (event.type) {
      case 'battleStarted':
        fight = begin(event.formation);
        break;
      case 'fell':
        if (event.who.side === 'party') {
          fight = { ...fight, hasFallen: true };
        }
        break;
      case 'itemUsed':
        fight = { ...fight, hasUsedBag: true };
        break;
      case 'riddleAnswered':
        fight = event.isRight ? { ...fight, right: fight.right + 1 } : { ...fight, wrong: fight.wrong + 1 };
        break;
      case 'battleWon':
        feats.push(...victory(content, fight, before));
        break;
      case 'battleLost':
        if (event.isTrial !== true) {
          feats.push('was-beaten');
        }
        break;
      case 'battleEnded':
        if (
          event.result === 'fled' &&
          before.battle?.kept === undefined &&
          before.party.length === FULL_PARTY &&
          everyFoe(fight.formation).length === 1
        ) {
          feats.push('ran-from-one');
        }
        break;
      case 'goldPaid':
        hasPaid = true;
        break;
      case 'rested':
        if (hasPaid && areAllFresh(content, before)) {
          feats.push('wide-awake');
        }
        break;
      case 'scriptEnded':
        hasPaid = false;
        break;
      case 'hadNoEffect':
        if (command.type === 'useItem') {
          feats.push('needless-potion');
        }
        break;
      default:
        // Nothing else is a feat, or leads to one.
        break;
    }
  }
  return { notes: { fight, hasPaid }, feats };
}
