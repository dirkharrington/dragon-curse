import { isMarked, type Mark, type TemperPlan } from '../../core/forge/forge';
import type { TemperId } from '../../core/forge/tempers';
import type { Content } from '../../core/state/state';
import { gearOf, type GearPiece } from '../../core/party/hero';

/** What a piece of gear is called, with its level as soon as it has one. */
export function pieceName({ items }: Pick<Content, 'items'>, piece: GearPiece): string {
  const { name } = gearOf(items, piece);
  return piece.level === 0 ? name : `${name} +${piece.level}`;
}

/** What a temper is called. */
export const temperName = ({ forge }: Pick<Content, 'forge'>, temper: TemperId): string =>
  (forge.tempers.find(({ id }) => id === temper) as TemperPlan).name;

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
