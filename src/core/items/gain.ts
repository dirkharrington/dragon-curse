import { newPiece } from '../party/hero';
import { lookup } from '../state/lookup';
import type { Content, GameState } from '../state/state';
import { addToBag } from './bag';

/** The state with an item added to the bag or the armoury, or null when it does not fit. */
export function gainItem(
  content: Content,
  state: GameState,
  itemId: string,
  count: number,
): GameState | null {
  const item = lookup(content.items, itemId, 'item');
  if (item.kind === 'gear') {
    const pieces = Array.from({ length: count }, () => newPiece(itemId));
    return { ...state, armoury: [...state.armoury, ...pieces] };
  }
  const bag = addToBag(state.bag, item, count);
  return bag === null ? null : { ...state, bag };
}
