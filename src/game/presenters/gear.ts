import { isMarked, type Mark } from '../../core/forge/forge';
import type { Content } from '../../core/state/state';
import { gearOf, type GearPiece } from '../../core/party/hero';

/** What a piece of gear is called, with its level as soon as it has one. */
export function pieceName({ items }: Pick<Content, 'items'>, piece: GearPiece): string {
  const { name } = gearOf(items, piece);
  return piece.level === 0 ? name : `${name} +${piece.level}`;
}

/** What the temper of a piece is called, or null if it has none. */
export function temperName({ forge }: Content, { temper }: GearPiece): string | null {
  return forge.tempers.find(({ id }) => id === temper)?.name ?? null;
}

/** The mark that a smith puts on a piece like this once it is finished. */
export function markOf({ items, forge }: Content, piece: GearPiece): Mark {
  return forge.marks[gearOf(items, piece).slot];
}

/**
 * What there is to say about a piece, and about what a smith has done to it. Once that is
 * all that can be done, there is no room left for what it was like before.
 */
export function pieceWords(content: Content, piece: GearPiece): string {
  const { description } = gearOf(content.items, piece);
  const plan = content.forge.tempers.find(({ id }) => id === piece.temper);
  const gifts = [plan, isMarked(piece) ? markOf(content, piece) : undefined]
    .filter((gift) => gift !== undefined)
    .map((gift) => `${gift.name}: ${gift.description}`);
  return (gifts.length === 2 ? gifts : [description, ...gifts]).join(' ');
}
