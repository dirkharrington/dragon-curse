import { startBattle } from '../battle/fight';
import { reforge } from '../forge/forge';
import { takeFromBag } from '../items/bag';
import { gainItem } from '../items/gain';
import { gainXp, joining, rested } from '../party/hero';
import { meets, withFlag } from '../state/conditions';
import type { GameEvent, Outcome } from '../state/events';
import { lookup } from '../state/lookup';
import { leaderOf, MOST_GOLD, type Content, type GameState } from '../state/state';
import type { AskOption } from './instructions';

/** The answers that can be given at the moment. */
const openOptions = ({ flags }: GameState, options: readonly AskOption[]): readonly AskOption[] =>
  options.filter(({ when = [] }) => meets(flags, when));

/** Runs lines until one has to wait for the player, or the script ends. */
export function runFrom(content: Content, start: GameState, scriptId: string, from: number): Outcome {
  const script = lookup(content.scripts, scriptId, 'script');
  const events: GameEvent[] = [];
  let state = start;
  let line = from;

  const leader = lookup(content.heroes, leaderOf(state).id, 'hero');
  const fillIn = (text: string): string => text.replaceAll('{hero}', leader.name);

  const pause = (): Outcome => ({ state: { ...state, script: { scriptId, line } }, events });

  const end = (): Outcome => {
    events.push({ type: 'scriptEnded', scriptId });
    return { state: { ...state, script: null }, events };
  };

  for (;;) {
    const step = script[line];
    if (step === undefined) {
      return end();
    }
    switch (step.op) {
      case 'say':
        events.push({ type: 'said', speaker: step.speaker, text: fillIn(step.text) });
        return pause();
      case 'ask':
        events.push({
          type: 'asked',
          speaker: step.speaker,
          text: fillIn(step.text),
          options: openOptions(state, step.options).map(({ label }) => label),
        });
        return pause();
      case 'wait':
        events.push({ type: 'waited', ms: step.ms });
        return pause();
      case 'give': {
        const gained = gainItem(content, state, step.itemId, step.count);
        if (gained === null) {
          // Stopping here leaves the `once` flag alone, so the item is never lost.
          events.push({ type: 'bagFull', itemId: step.itemId });
          line = script.length;
          return pause();
        }
        state = gained;
        if (step.once !== null) {
          state = { ...state, flags: withFlag(state.flags, step.once, true) };
          events.push({ type: 'flagChanged', flag: step.once, isSet: true });
        }
        events.push({ type: 'itemGained', itemId: step.itemId, count: step.count });
        return pause();
      }
      case 'gold':
        state = { ...state, gold: Math.min(MOST_GOLD, state.gold + step.amount) };
        events.push({ type: 'goldGained', amount: step.amount });
        return pause();
      case 'learn': {
        const grown = state.party.map((hero) => gainXp(content, hero, step.xp));
        state = { ...state, party: grown.map(({ hero }) => hero) };
        events.push(
          { type: 'xpGained', xp: step.xp },
          ...grown.flatMap(({ gains }, index) =>
            gains.map((gain): GameEvent => ({ type: 'levelGained', index, gain })),
          ),
        );
        return pause();
      }
      case 'shop':
        events.push({ type: 'shopOpened', shopId: step.shopId });
        return pause();
      case 'battle': {
        const { op: _op, rounds, ...formation } = step;
        const battle = startBattle(content, state, {
          ...formation,
          canFlee: false,
          ...(rounds === null ? {} : { rounds }),
        });
        state = battle.state;
        events.push(...battle.events);
        return pause();
      }
      case 'forge':
        events.push({ type: 'forgeOpened' });
        return pause();
      case 'travel':
        events.push({ type: 'travelOpened' });
        return pause();
      case 'spell':
        events.push({ type: 'spellOpened' });
        return pause();
      case 'credits':
        events.push({ type: 'creditsBegan' });
        return pause();
      case 'reforge': {
        const made = reforge(state, step.from, step.to);
        state = made.state;
        events.push({ type: 'reforged', piece: made.piece });
        return pause();
      }
      case 'join':
        if (!state.party.some(({ id }) => id === step.heroId)) {
          const hero = joining(content, step.heroId, leaderOf(state));
          state = { ...state, party: [...state.party, hero] };
          events.push({ type: 'joined', heroId: step.heroId });
          return pause();
        }
        line += 1;
        break;
      case 'chapter':
        state = { ...state, chapter: step.chapter };
        events.push({ type: 'chapterBegan', chapter: step.chapter });
        return pause();
      case 'walk':
        events.push({ type: 'actorWalked', actorId: step.actorId, way: step.way });
        return pause();
      case 'take': {
        const bag = takeFromBag(state.bag, step.itemId, step.count);
        if (bag === null) {
          line = step.target;
        } else {
          state = { ...state, bag };
          events.push({ type: 'itemTaken', itemId: step.itemId, count: step.count });
          line += 1;
        }
        break;
      }
      case 'pay':
        if (state.gold >= step.amount) {
          state = { ...state, gold: state.gold - step.amount };
          events.push({ type: 'goldPaid', amount: step.amount });
          line += 1;
        } else {
          line = step.target;
        }
        break;
      case 'rest':
        state = { ...state, party: state.party.map((hero) => rested(content, hero)) };
        events.push({ type: 'rested' });
        line += 1;
        break;
      case 'shrine':
        state = { ...state, shrine: state.position };
        line += 1;
        break;
      case 'jump':
        line = step.target;
        break;
      case 'unless':
        line = meets(state.flags, step.when) ? line + 1 : step.target;
        break;
      case 'set':
        state = { ...state, flags: withFlag(state.flags, step.flag, step.isSet) };
        events.push({ type: 'flagChanged', flag: step.flag, isSet: step.isSet });
        line += 1;
        break;
      case 'warp':
        state = { ...state, position: step.to };
        events.push({ type: 'mapChanged', to: step.to });
        line += 1;
        break;
      case 'sound':
        events.push({ type: 'soundPlayed', soundId: step.soundId });
        line += 1;
        break;
      case 'music':
        events.push({ type: 'musicChanged', songId: step.songId });
        line += 1;
        break;
      case 'look':
        events.push({ type: 'looked', way: step.way });
        line += 1;
        break;
      case 'shake':
        events.push({ type: 'shook', ms: step.ms });
        line += 1;
        break;
      case 'flash':
        events.push({ type: 'flashed', ms: step.ms });
        line += 1;
        break;
      case 'face':
        events.push({ type: 'actorTurned', actorId: step.actorId, direction: step.direction });
        line += 1;
        break;
    }
  }
}

/** Starts a script and runs it up to the first line that waits. */
export function startScript(content: Content, state: GameState, scriptId: string): Outcome {
  const outcome = runFrom(content, state, scriptId, 0);
  return {
    state: outcome.state,
    events: [{ type: 'scriptStarted', scriptId }, ...outcome.events],
  };
}

/** Goes on after the line that is waiting. Does nothing during a question, or while a word is missing. */
export function continueScript(content: Content, state: GameState): Outcome {
  if (state.script === null || state.battle !== null) {
    return { state, events: [] };
  }
  const { scriptId, line } = state.script;
  const waiting = lookup(content.scripts, scriptId, 'script')[line];
  if (waiting?.op === 'ask' || waiting?.op === 'spell') {
    return { state, events: [] };
  }
  return runFrom(content, state, scriptId, line + 1);
}

/** Answers the question that is waiting. Ignores answers that do not exist. */
export function chooseOption(content: Content, state: GameState, option: number): Outcome {
  if (state.script === null || state.battle !== null) {
    return { state, events: [] };
  }
  const { scriptId, line } = state.script;
  const waiting = lookup(content.scripts, scriptId, 'script')[line];
  const chosen = waiting?.op === 'ask' ? openOptions(state, waiting.options)[option] : undefined;
  return chosen === undefined
    ? { state, events: [] }
    : runFrom(content, state, scriptId, chosen.target);
}
