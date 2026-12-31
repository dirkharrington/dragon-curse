import type { GameContent } from '../../content/types';
import type { Deed, Enemy, Heats, OrderWord, Phase, Riddle, Riddler, Riser, Thief, Who } from '../../core/battle/battle';
import type { Element, Skill, Status } from '../../core/battle/effects';
import type { GameEvent } from '../../core/state/events';
import { lookup } from '../../core/state/lookup';
import { messageOf } from './field';
import { temperName } from './gear';
import { levelLines } from './party';
import { listed } from './text';

/** Something to see on one of the fighters. */
export interface Look {
  readonly who: Who;
  readonly kind:
    | 'act'
    | 'warn'
    | 'guard'
    | 'hurt'
    | 'critical'
    | 'heal'
    | 'magic'
    | 'curse'
    | 'cure'
    | 'nothing'
    | 'fall'
    | 'rise';
  /** The number that floats up. */
  readonly amount?: number;
}

/** One moment of a battle as it is told. */
export interface Beat {
  readonly lines: readonly string[];
  /** Whether the lines replace what was said before, or go below it. */
  readonly isNew: boolean;
  readonly soundId: string | null;
  readonly look: Look | null;
  /** How long it stays, compared with an ordinary moment. `press` waits for the player. */
  readonly time: number | 'press';
}

const FELL_ILL: Readonly<Record<Status, string>> = {
  poison: 'is poisoned!',
  burn: 'is burning!',
  sleep: 'falls asleep!',
  silence: 'cannot make a sound any more!',
  stun: 'is stunned!',
  frozen: 'is frozen solid!',
  weakened: 'feels weaker!',
  exposed: 'is wide open!',
  bared: 'has a gap in its scales!',
  carried: 'is carried off into the air!',
  unnamed: 'cannot remember who they are!',
  shielded: 'is shielded!',
  roused: 'grows stronger!',
};

const GOT_WELL: Readonly<Record<Status, string>> = {
  poison: 'is no longer poisoned.',
  burn: 'is no longer burning.',
  sleep: 'wakes up.',
  silence: 'can speak again.',
  stun: 'can move again.',
  frozen: 'has thawed.',
  weakened: 'is as strong as before.',
  exposed: 'is on guard again.',
  bared: 'closes its scales again.',
  carried: 'is back on the ground.',
  unnamed: 'has a name again.',
  shielded: 'is no longer shielded.',
  roused: 'calms down.',
};

/** What helps whoever has it. */
const HELPS: ReadonlySet<Status> = new Set<Status>(['shielded', 'roused']);

const LOST_TURN: Partial<Readonly<Record<Status, string>>> = {
  sleep: 'is fast asleep.',
  stun: 'is stunned and cannot move.',
  frozen: 'is frozen and cannot move.',
  carried: 'is high up in the air, and holds on.',
  unnamed: 'waits for somebody to say a name.',
};

/** What the menu calls the order that goes with a word. */
export const ORDER_LABELS: Readonly<Record<OrderWord, string>> = {
  attack: 'Attack',
  skills: 'Skills',
  items: 'Items',
  guard: 'Defend',
};

/** Why a turn came to nothing, after the name of whoever had it. */
const FAILED = {
  silence: 'cannot make a sound.',
  item: 'reaches into the bag, but there is none left.',
  word: 'knows what to do, but not the word for it.',
} as const;

/** What costs health without a blow. */
const COST: Partial<Readonly<Record<Status | 'thorn', string>>> = {
  poison: 'The poison costs',
  burn: 'The fire costs',
  thorn: 'The thorns cost',
};

/** What is told of a skill, with the name of whoever uses it. */
const saidOf = ({ says }: Skill, name: string): string =>
  says.replaceAll('{name}', (_name, place: number) => (place === 0 ? name : amid(name)));

/** What somebody did, as it is told of whoever copies it. */
const copyOf = ({ skills, items }: GameContent, deed: Deed): string => {
  switch (deed.type) {
    case 'skill':
      return `: ${lookup(skills, deed.skillId, 'skill').name}.`;
    case 'item':
      return `: ${lookup(items, deed.itemId, 'item').name}.`;
    case 'guard':
      return ', and stands guard.';
  }
};

const QUIET: Beat = { lines: [], isNew: false, soundId: null, look: null, time: 0 };

/** A name in the middle of a sentence, where "The Drowned Keeper" begins with a small letter. */
export const amid = (name: string): string => name.replace(/^The /, 'the ');

const appearing = (content: GameContent, foes: readonly string[], names: readonly string[]): string => {
  const { lesson } = lookup(content.enemies, foes[0] as string, 'enemy');
  if (lesson !== undefined) {
    return lesson.begins;
  }
  const [name = '', ...others] = names;
  const all = listed([name, ...others.map(amid)]);
  if (foes.some((id) => lookup(content.enemies, id, 'enemy').isBoss)) {
    return `${all} ${names.length === 1 ? 'blocks' : 'block'} the way!`;
  }
  return names.length === 1
    ? `${/^[AEIOU]/.test(name) ? 'An' : 'A'} ${name} appears!`
    : `${all} appear!`;
};

const soundOf = ({ effects }: Skill, blade?: Element): string | null => {
  if (effects.some(({ type }) => type === 'windUp')) {
    return 'warning';
  }
  const burns = effects.some(
    (effect) =>
      (effect.type === 'blast' && effect.element === 'fire') ||
      (effect.type === 'strike' && (effect.element ?? blade) === 'fire'),
  );
  return burns ? 'flame' : null;
};

/**
 * Tells an event of a battle in words, sounds and pictures.
 *
 * @param nameOf Finds the name of a fighter.
 * @param enemyOf Finds out what somebody is, if that is an enemy.
 */
export function beatOf(
  content: GameContent,
  event: GameEvent,
  nameOf: (who: Who) => string,
  enemyOf: (who: Who) => Enemy | undefined = () => undefined,
): Beat {
  const at = (who: Who, kind: Look['kind'], amount?: number): Look =>
    amount === undefined ? { who, kind } : { who, kind, amount };
  switch (event.type) {
    case 'battleStarted':
      return {
        ...QUIET,
        lines: [appearing(content, event.formation.foes, event.names)],
        isNew: true,
        time: 1.5,
      };
    case 'foesCame':
      return { ...QUIET, lines: [appearing(content, event.foes, event.names)], isNew: true, time: 1.8 };
    case 'skillUsed': {
      const skill = lookup(content.skills, event.skillId, 'skill');
      const isWarning = skill.effects.some(({ type }) => type === 'windUp');
      return {
        lines: [saidOf(skill, nameOf(event.who))],
        isNew: true,
        soundId: soundOf(skill, event.blade),
        look: at(event.who, isWarning ? 'warn' : 'act'),
        time: isWarning ? 2.2 : 0.9,
      };
    }
    case 'copied':
      return {
        ...QUIET,
        lines: [`${nameOf(event.who)} does what ${nameOf(event.of)} did${copyOf(content, event.deed)}`],
        isNew: true,
        look: at(event.who, event.deed.type === 'guard' ? 'guard' : 'act'),
        time: 1.2,
      };
    case 'helped': {
      const skill = lookup(content.skills, event.skillId, 'skill');
      return {
        ...QUIET,
        lines: [saidOf(skill, lookup(content.enemies, event.enemyId, 'enemy').name)],
        isNew: true,
        soundId: soundOf(skill),
        time: 1.2,
      };
    }
    case 'helpNears':
      return {
        ...QUIET,
        lines: [event.says],
        isNew: true,
        soundId: event.side === 'foes' ? 'warning' : null,
        time: 1.8,
      };
    case 'wordNears':
    case 'wordTaken':
    case 'wordReturned': {
      const { words, returns } = lookup(content.enemies, event.enemyId, 'enemy').thief as Thief;
      const { nears, goes } = words[event.word];
      return {
        ...QUIET,
        lines: [event.type === 'wordNears' ? nears : event.type === 'wordTaken' ? goes : returns],
        isNew: true,
        soundId: event.type === 'wordNears' ? 'warning' : event.type === 'wordTaken' ? 'curse' : null,
        time: event.type === 'wordReturned' ? 1.5 : 2.2,
      };
    }
    case 'borrowed':
      return {
        lines: [
          `${nameOf(event.who)} borrows a temper from ${nameOf(event.from)}: ${temperName(content, event.temper)}.`,
        ],
        isNew: false,
        soundId: 'curse',
        look: at(event.from, 'curse'),
        time: 1.5,
      };
    case 'gaveBack':
      return {
        lines: [`${nameOf(event.to)} has it back: ${temperName(content, event.temper)}.`],
        isNew: false,
        soundId: 'break',
        look: at(event.to, 'cure'),
        time: 1.2,
      };
    case 'itemUsed': {
      const { name } = lookup(content.items, event.itemId, 'item');
      return {
        ...QUIET,
        lines: [`${nameOf(event.who)} uses: ${name}.`],
        isNew: true,
        look: at(event.who, 'act'),
        time: 0.9,
      };
    }
    case 'guarded':
      return {
        lines: [`${nameOf(event.who)} stands guard.`],
        isNew: true,
        soundId: 'guard',
        look: at(event.who, 'guard'),
        time: 0.8,
      };
    case 'turnLost':
      return {
        ...QUIET,
        lines: [`${nameOf(event.who)} ${LOST_TURN[event.status] ?? 'cannot move.'}`],
        isNew: true,
        soundId: 'no-effect',
        time: 1,
      };
    case 'orderFailed':
      return {
        ...QUIET,
        lines: [`${nameOf(event.who)} ${FAILED[event.why]}`],
        isNew: true,
        soundId: 'no-effect',
        time: 1,
      };
    case 'hurt': {
      const name = nameOf(event.who);
      if (event.by !== null) {
        return {
          lines: [`${COST[event.by] ?? 'It costs'} ${amid(name)} ${event.amount} HP.`],
          // Thorns answer a blow, so whose blow it was stays above.
          isNew: event.by !== 'thorn',
          soundId: 'hurt',
          look: at(event.who, 'hurt', event.amount),
          time: 1,
        };
      }
      const remark = event.isCritical
        ? 'A critical hit! '
        : event.match === 'weak'
          ? 'That hurts a lot! '
          : event.match === 'strong'
            ? 'That barely hurts. '
            : '';
      return {
        lines: [`${remark}${name} takes ${event.amount} damage.`],
        isNew: false,
        soundId: event.isCritical ? 'critical' : event.who.side === 'foes' ? 'hit' : 'hurt',
        look: at(event.who, event.isCritical ? 'critical' : 'hurt', event.amount),
        time: 1,
      };
    }
    case 'healed':
      if (event.by === 'hearth') {
        return { ...QUIET, look: at(event.who, 'heal', event.amount) };
      }
      return {
        lines: [
          event.by === 'tide'
            ? `The tide brings ${amid(nameOf(event.who))} ${event.amount} HP.`
            : event.by === 'shared'
              ? `${nameOf(event.who)} feels better as well: ${event.amount} HP.`
              : event.by === 'fed'
                ? `${nameOf(event.who)} likes that, and recovers ${event.amount} HP.`
                : `${nameOf(event.who)} recovers ${event.amount} HP.`,
        ],
        isNew: false,
        soundId: 'heal',
        look: at(event.who, 'heal', event.amount),
        time: 1,
      };
    case 'magicRestored':
      if (event.by !== undefined) {
        // It comes back every round, or with every blow. The number is enough.
        return { ...QUIET, look: at(event.who, 'magic', event.amount) };
      }
      return {
        lines: [`${nameOf(event.who)} recovers ${event.amount} MP.`],
        isNew: false,
        soundId: 'heal',
        look: at(event.who, 'magic', event.amount),
        time: 1,
      };
    case 'revived':
      return {
        lines: [`${nameOf(event.who)} gets up again!`],
        isNew: false,
        soundId: 'heal',
        look: at(event.who, 'rise'),
        time: 1,
      };
    case 'afflicted':
      return {
        lines: [`${nameOf(event.who)} ${FELL_ILL[event.status]}`],
        isNew: false,
        soundId: HELPS.has(event.status) ? 'guard' : 'curse',
        look: at(event.who, HELPS.has(event.status) ? 'guard' : 'curse'),
        time: 1,
      };
    case 'cured':
      return {
        lines: [`${nameOf(event.who)} ${GOT_WELL[event.status]}`],
        isNew: false,
        soundId: null,
        look: at(event.who, 'cure'),
        time: 0.8,
      };
    case 'unaffected':
      return {
        lines: [`Nothing happens to ${amid(nameOf(event.who))}.`],
        isNew: false,
        soundId: 'no-effect',
        look: at(event.who, 'nothing'),
        time: 1,
      };
    case 'regrew':
      return {
        lines: [`${nameOf(event.who)} grows back, and recovers ${event.amount} HP.`],
        isNew: true,
        soundId: 'heal',
        look: at(event.who, 'heal', event.amount),
        time: 1.2,
      };
    case 'regrowthStopped':
      return {
        lines: [`The burnt parts of ${amid(nameOf(event.who))} do not grow back.`],
        isNew: true,
        soundId: null,
        look: at(event.who, 'nothing'),
        time: 1.2,
      };
    case 'phaseBegan':
    case 'phaseNears': {
      const { phases } = lookup(content.enemies, event.enemyId, 'enemy');
      const { begins, nears } = phases?.list[event.phase] as Phase;
      return {
        ...QUIET,
        lines: [event.type === 'phaseBegan' ? begins : nears],
        isNew: true,
        soundId: 'warning',
        time: 2,
      };
    }
    case 'coverRaised':
      return { ...QUIET, soundId: 'guard', look: at(event.who, 'guard'), time: 0.4 };
    case 'coverHeld':
      return {
        lines: [event.left > 1 ? 'The shield holds.' : 'The shield is about to break!'],
        isNew: false,
        soundId: 'guard',
        look: null,
        time: 0.8,
      };
    case 'coverBroken':
      return {
        lines: [`The shield breaks, and ${amid(nameOf(event.who))} stumbles!`],
        isNew: false,
        soundId: 'break',
        look: at(event.who, 'critical'),
        time: 1.2,
      };
    case 'plateLost':
      return {
        lines: [`${event.left === 0 ? 'The last' : 'A'} plate breaks off ${amid(nameOf(event.who))}!`],
        isNew: false,
        soundId: 'break',
        look: at(event.who, 'critical'),
        time: 1.2,
      };
    case 'plateMended':
      return {
        lines: [`A plate is back on ${amid(nameOf(event.who))}.`],
        isNew: false,
        soundId: 'forge',
        look: at(event.who, 'guard'),
        time: 1.2,
      };
    case 'ate':
      return {
        ...QUIET,
        lines: [
          event.itemId === null
            ? 'There is nothing left to eat.'
            : `One less in the bag: ${lookup(content.items, event.itemId, 'item').name}.`,
        ],
        soundId: event.itemId === null ? 'no-effect' : 'curse',
        time: 1.4,
      };
    case 'rose':
      return {
        lines: [(enemyOf(event.who)?.rises as Riser).says],
        isNew: true,
        soundId: 'warning',
        look: at(event.who, 'rise'),
        time: 2.2,
      };
    case 'heated':
    case 'cooled': {
      const { grows, cools } = enemyOf(event.who)?.heats as Heats;
      return {
        lines: [event.type === 'heated' ? grows : cools],
        isNew: event.type === 'heated',
        soundId: event.type === 'heated' ? 'flame' : null,
        look: at(event.who, event.type === 'heated' ? 'guard' : 'cure'),
        time: 1.2,
      };
    }
    case 'broughtDown':
      return {
        lines: [`${nameOf(event.who)} is brought down, and lies there stunned!`],
        isNew: false,
        soundId: 'break',
        look: at(event.who, 'critical'),
        time: 1.5,
      };
    case 'outOfReach':
      return {
        lines: [`${nameOf(event.who)} is too high up for that.`],
        isNew: false,
        soundId: 'no-effect',
        look: at(event.who, 'nothing'),
        time: 1,
      };
    case 'echoed':
      return {
        ...QUIET,
        lines: ['The blade rings on, and strikes again!'],
        soundId: null,
        look: at(event.who, 'act'),
        time: 0.7,
      };
    case 'withstood':
      return {
        lines: [`${nameOf(event.who)} was ready for the cold.`],
        isNew: false,
        soundId: 'guard',
        look: at(event.who, 'guard'),
        time: 1,
      };
    case 'missed':
      return {
        lines: [`${nameOf(event.who)} is not where the blow lands.`],
        isNew: false,
        soundId: 'no-effect',
        look: at(event.who, 'nothing'),
        time: 1,
      };
    case 'endured':
      return {
        lines: [`${nameOf(event.who)} should fall, and does not.`],
        isNew: false,
        soundId: 'guard',
        look: at(event.who, 'guard'),
        time: 1.2,
      };
    case 'shrugged':
      return {
        lines: [`${nameOf(event.who)}'s shield turns it away.`],
        isNew: false,
        soundId: 'guard',
        look: at(event.who, 'guard'),
        time: 1,
      };
    case 'riddleAsked':
    case 'riddleAnswered': {
      const { list, right, wrong } = lookup(content.enemies, event.enemyId, 'enemy').riddles as Riddler;
      if (event.type === 'riddleAsked') {
        const { question } = list[event.riddle] as Riddle;
        return { ...QUIET, lines: [question], isNew: true, soundId: 'warning', time: 1.5 };
      }
      return {
        ...QUIET,
        lines: [(event.isRight ? right : wrong).says],
        isNew: true,
        soundId: event.isRight ? 'secret' : 'no-effect',
        time: 1.5,
      };
    }
    case 'fell': {
      const yields = enemyOf(event.who)?.yields;
      if (yields !== undefined) {
        return { ...QUIET, lines: [yields], isNew: true, time: 2.5 };
      }
      return {
        lines: [`${nameOf(event.who)} ${event.who.side === 'foes' ? 'is beaten!' : 'falls!'}`],
        isNew: false,
        soundId: event.who.side === 'foes' ? 'foe-falls' : 'hero-falls',
        look: at(event.who, 'fall'),
        time: 1,
      };
    }
    case 'fleeFailed':
      return { ...QUIET, lines: ['There is no way past!'], isNew: true, soundId: 'no-effect', time: 1 };
    case 'battleWon': {
      // Nobody cheers when somebody has given in.
      const isQuiet = enemyOf({ side: 'foes', index: 0 })?.yields !== undefined;
      const { xp, gold } = event;
      return {
        ...QUIET,
        lines: [isQuiet ? 'It is over.' : 'Victory!', gold === 0 ? `${xp} XP.` : `${xp} XP and ${gold} gold.`],
        isNew: true,
        soundId: isQuiet ? null : 'victory',
        time: 'press',
      };
    }
    case 'levelGained':
      return {
        ...QUIET,
        lines: levelLines(content, nameOf({ side: 'party', index: event.index }), event.gain),
        isNew: true,
        soundId: 'level-up',
        time: 'press',
      };
    case 'battleLost':
      return {
        ...QUIET,
        lines: [
          'Everything goes dark...',
          event.isTrial === true
            ? 'Then it is light again, and nothing is missing.'
            : event.gold > 0
              ? `Someone carries you back to where you last rested. ${event.gold} gold is missing.`
              : 'Someone carries you back to where you last rested.',
        ],
        isNew: true,
        soundId: 'defeat',
        time: 'press',
      };
    case 'battleEnded':
      return event.result === 'fled'
        ? { ...QUIET, lines: ['You get away!'], isNew: true, soundId: 'flee', time: 1 }
        : QUIET;
    case 'itemGained':
    case 'bagFull':
      return {
        ...QUIET,
        lines: [(messageOf(event, content) as { text: string }).text],
        isNew: true,
        soundId: event.type === 'bagFull' ? 'no-effect' : 'item',
        time: 'press',
      };
    default:
      return QUIET;
  }
}
