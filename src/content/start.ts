import type { Position } from '../core/world/map';

/** Where a new game begins, and the script that opens it. */
export const START: { readonly start: Position; readonly opening: string } = {
  start: { mapId: 'smithy', x: 10, y: 4, facing: 'left' },
  opening: 'opening',
};
