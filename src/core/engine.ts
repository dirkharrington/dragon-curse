import { answer, fight, flee } from './battle/fight';
import { temper, upgrade } from './forge/forge';
import { equip, useItem, useSkill } from './items/use';
import { chooseOption, continueScript, startScript } from './script/run';
import { spell } from './script/spelling';
import { buy, sell, sellGear } from './shop/shop';
import type { Command, Outcome } from './state/events';
import { newGame, type Content, type GameState } from './state/state';
import { interact, move } from './world/explore';
import { travel } from './world/travel';

/** Starts a new game with its opening scene. The same seed gives the same luck. */
export function beginGame(content: Content, seed: number): Outcome {
  return startScript(content, newGame(content, seed), content.opening);
}

/**
 * The single way to change the game. Takes the state and a command, and returns
 * the next state with the events that led to it. It never changes its input.
 * A command that does not fit the moment does nothing.
 */
export function perform(content: Content, state: GameState, command: Command): Outcome {
  switch (command.type) {
    case 'move':
      return move(content, state, command.direction, command.encounterRate);
    case 'interact':
      return interact(content, state);
    case 'continue':
      return continueScript(content, state);
    case 'choose':
      return chooseOption(content, state, command.option);
    case 'fight':
      return fight(content, state, command.orders, command.difficulty);
    case 'flee':
      return flee(content, state, command.difficulty);
    case 'answer':
      return answer(content, state, command.option);
    case 'useItem':
      return useItem(content, state, command.itemId, command.target);
    case 'useSkill':
      return useSkill(content, state, command.user, command.skillId, command.target);
    case 'equip':
      return equip(content, state, command.hero, command.slot, command.piece);
    case 'buy':
      return buy(content, state, command.itemId, command.count);
    case 'sell':
      return sell(content, state, command.itemId, command.count);
    case 'sellGear':
      return sellGear(content, state, command.piece);
    case 'upgrade':
      return upgrade(content, state, command.place);
    case 'temper':
      return temper(content, state, command.place, command.temper);
    case 'spell':
      return spell(content, state, command.word);
    case 'travel':
      return travel(content, state, command.placeId);
  }
}
