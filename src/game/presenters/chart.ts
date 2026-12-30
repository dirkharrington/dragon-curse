import { visibleProps } from '../../core/world/explore';
import { terrainAt } from '../../core/world/map';
import { isSeen } from '../../core/world/sight';
import { lookup } from '../../core/state/lookup';
import type { Content, GameState } from '../../core/state/state';
import { showsFront } from './tiles';

/** A colour as a number, or null where nothing is. */
export type Dot = number | null;

/** What everything looks like from so far away that each square is a single dot. */
export interface DotSheet {
  /** For every terrain its colour, and for a wall that of its front and that of its top. */
  readonly ground: Readonly<Record<string, readonly [Dot, Dot?]>>;
  /** Rows of dots for every prop. The last row is the lowest one of its base. */
  readonly props: Readonly<Record<string, readonly (readonly Dot[])[]>>;
}

/** A map drawn with one dot for each square, row by row. Whatever nobody has seen is null. */
export function planChart(
  content: Content,
  { flags, seen }: Pick<GameState, 'flags' | 'seen'>,
  { ground, props }: DotSheet,
  mapId: string,
): readonly (readonly Dot[])[] {
  const map = lookup(content.maps, mapId, 'map');
  const rows = Array.from({ length: map.height }, (_row, y) =>
    Array.from({ length: map.width }, (_column, x): Dot => {
      const [front, top = front] = lookup(ground, terrainAt(map, { x, y }) as string, 'colour');
      return showsFront(map, { x, y }) ? front : top;
    }),
  );
  const heightOf = (prop: string): number => content.props[prop]?.height ?? 1;
  const isFlat = (prop: string): boolean => content.props[prop]?.flat === true;
  // As on the field, whatever stands further down stands in front, and people walk on a rug.
  const depthOf = ({ prop, y }: { readonly prop: string; readonly y: number }): number =>
    isFlat(prop) ? -1 : y + heightOf(prop);
  const placed = visibleProps(map, flags).toSorted((a, b) => depthOf(a) - depthOf(b));
  for (const { prop, x, y } of placed) {
    const dots = lookup(props, prop, 'picture');
    const width = content.props[prop]?.width ?? 1;
    dots.forEach((row, down) => {
      row.forEach((dot, across) => {
        const line = rows[y + heightOf(prop) - dots.length + down];
        const column = x + across - (row.length - width) / 2;
        if (dot !== null && line?.[column] !== undefined) {
          line[column] = dot;
        }
      });
    });
  }
  return rows.map((row, y) => row.map((dot, x) => (isSeen(map, seen[mapId], { x, y }) ? dot : null)));
}
