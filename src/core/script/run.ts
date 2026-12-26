import { addToBag } from '../items/bag';
import { meets, withFlag } from '../state/conditions';
import type { GameEvent, Outcome } from '../state/events';
import { lookup, type Content, type GameState } from '../state/state';

const fillIn = (text: string, state: GameState): string =>
  text.replaceAll('{hero}', state.heroName);

/** Runs lines until one has to wait for the player, or the script ends. */
function runFrom(content: Content, start: GameState, scriptId: string, from: number): Outcome {
  const script = lookup(content.scripts, scriptId, 'script');
  const events: GameEvent[] = [];
  let state = start;
  let line = from;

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
        events.push({ type: 'said', speaker: step.speaker, text: fillIn(step.text, state) });
        return pause();
      case 'ask':
        events.push({
          type: 'asked',
          speaker: step.speaker,
          text: fillIn(step.text, state),
          options: step.options.map(({ label }) => label),
        });
        return pause();
      case 'wait':
        events.push({ type: 'waited', ms: step.ms });
        return pause();
      case 'give': {
        const bag = addToBag(state.bag, lookup(content.items, step.itemId, 'item'), step.count);
        if (bag === null) {
          // Stopping here leaves the `once` flag alone, so the item is never lost.
          events.push({ type: 'bagFull', itemId: step.itemId });
          line = script.length;
          return pause();
        }
        state = { ...state, bag };
        if (step.once !== null) {
          state = { ...state, flags: withFlag(state.flags, step.once, true) };
          events.push({ type: 'flagChanged', flag: step.once, isSet: true });
        }
        events.push({ type: 'itemGained', itemId: step.itemId, count: step.count });
        return pause();
      }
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

/** Goes on after the line that is waiting. Does nothing during a question. */
export function continueScript(content: Content, state: GameState): Outcome {
  if (state.script === null) {
    return { state, events: [] };
  }
  const { scriptId, line } = state.script;
  const waiting = lookup(content.scripts, scriptId, 'script')[line];
  if (waiting?.op === 'ask') {
    return { state, events: [] };
  }
  return runFrom(content, state, scriptId, line + 1);
}

/** Answers the question that is waiting. Ignores answers that do not exist. */
export function chooseOption(content: Content, state: GameState, option: number): Outcome {
  if (state.script === null) {
    return { state, events: [] };
  }
  const { scriptId, line } = state.script;
  const waiting = lookup(content.scripts, scriptId, 'script')[line];
  const chosen = waiting?.op === 'ask' ? waiting.options[option] : undefined;
  return chosen === undefined
    ? { state, events: [] }
    : runFrom(content, state, scriptId, chosen.target);
}
