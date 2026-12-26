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

/** What there is to say about a piece, and about what a smith has done to it. */
export function pieceWords(content: Content, piece: GearPiece): string {
  const { description } = gearOf(content.items, piece);
  const plan = content.forge.tempers.find(({ id }) => id === piece.temper);
  return plan === undefined ? description : `${description} ${plan.name}: ${plan.description}`;
}
