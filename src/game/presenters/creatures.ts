import type { Enemy } from '../../core/battle/battle';
import { ELEMENTS, type Element } from '../../core/battle/effects';
import type { GameState } from '../../core/state/state';
import { listed } from './text';

/** What does a creature more harm than usual, and what does it less. */
export function elementsOf({ elements }: Pick<Enemy, 'elements'>): {
  readonly weak: readonly Element[];
  readonly strong: readonly Element[];
} {
  return {
    weak: ELEMENTS.filter((element) => (elements[element] ?? 1) > 1),
    strong: ELEMENTS.filter((element) => (elements[element] ?? 1) < 1),
  };
}

/** What the journal knows about a creature that helps whoever aims at it. */
export function knownOf({ beaten }: Pick<GameState, 'beaten'>, enemy: Enemy): readonly string[] {
  if (!enemy.isListed || beaten[enemy.id] === undefined) {
    return [];
  }
  const { weak, strong } = elementsOf(enemy);
  return [
    ...(weak.length === 0 ? [] : [`weak to ${listed(weak)}`]),
    ...(strong.length === 0 ? [] : [`resists ${listed(strong)}`]),
  ];
}
