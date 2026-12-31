import type { Enemy, Formation } from '../../core/battle/battle';
import { lookup } from '../../core/state/lookup';
import type { Content } from '../../core/state/state';
import type { WorldMap } from '../../core/world/map';

/** The sheet with everything that can be needed at any time. The others come and go. */
export const COMMON = 'sprites';

/** The name of the picture of something that stands on a map. */
export const propPicture = (prop: string): string => `prop/${prop}`;

/** The name of a picture of an enemy, for one of its looks. */
export const foePicture = (look: string): string => `enemy/${look}`;

/** The name of the picture behind a battle. */
export const backdropOf = (background: string): string => `backdrop/${background}`;

/** Every picture that is needed to draw the things on a map, whether they are there yet or not. */
export const mapPictures = ({ props }: Pick<WorldMap, 'props'>): readonly string[] =>
  props.map(({ prop }) => propPicture(prop));

/**
 * Everything that an enemy can look like in a battle: as it is, in another way of fighting,
 * with some of its plates gone, or in the air. Whoever is brought down from there looks for a
 * moment as if it had never flown.
 */
export function looksOf({ id, drawnAs, phases, plates }: Pick<Enemy, 'id' | 'drawnAs' | 'phases' | 'plates'>): readonly string[] {
  const own = drawnAs ?? id;
  const worn = ['', ...Array.from({ length: plates?.count ?? 0 }, (_plate, left) => `-${left}`)];
  const looks = (phases?.list ?? []).flatMap(({ picture = own, high }) =>
    worn.flatMap((wear) => [`${picture}${wear}`, ...(high === undefined ? [] : [`${picture}${wear}-high`])]),
  );
  return [...new Set([...worn.map((wear) => `${own}${wear}`), ...looks])];
}

/** Every picture that a battle can need from its beginning to its end, except for another light in the middle of it. */
export function battlePictures({ enemies }: Content, { foes, more = [], background }: Formation): readonly string[] {
  const looks = [foes, ...more].flat().flatMap((id) => looksOf(lookup(enemies, id, 'enemy')));
  return [...new Set([backdropOf(background), ...looks.map(foePicture)])];
}
