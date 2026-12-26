import { chooseOption, continueScript, startScript } from './script/run';
import type { Command, Outcome } from './state/events';
import { newGame, type Content, type GameState } from './state/state';
import { interact, move } from './world/explore';

/** Starts a new game with its opening scene. The same seed gives the same luck. */
export function beginGame(content: Content, seed: number, heroName: string): Outcome {
  return startScript(content, newGame(content, seed, heroName), content.opening);
}

/**
 * The single way to change the game. Takes the state and a command, and returns
 * the next state with the events that led to it. It never changes its input.
 */
export function perform(content: Content, state: GameState, command: Command): Outcome {
  switch (command.type) {
    case 'move':
      return move(content, state, command.direction);
    case 'interact':
      return interact(content, state);
    case 'continue':
      return continueScript(content, state);
    case 'choose':
      return chooseOption(content, state, command.option);
  }
}
