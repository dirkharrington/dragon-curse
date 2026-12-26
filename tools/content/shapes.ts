import { z } from 'zod';

import type { Condition } from '../../src/core/state/conditions';
import { DIRECTIONS } from '../../src/core/world/direction';
import type { Position } from '../../src/core/world/map';

/** A flag that must be set, or with a leading `!`, one that must not be. */
const condition = z
  .string()
  .regex(/^!?[a-z0-9-]+$/, 'must be a flag such as met-elder or !met-elder')
  .transform(
    (text): Condition =>
      text.startsWith('!') ? { flag: text.slice(1), isSet: false } : { flag: text, isSet: true },
  );

/** One condition, or a list that must all hold. */
export const conditions = z.union([
  condition.transform((one) => [one]),
  z.array(condition).min(1),
]);

/** Written as [map, x, y, facing]. */
export const position = z
  .tuple([z.string().min(1), z.int().min(0), z.int().min(0), z.enum(DIRECTIONS)])
  .transform(([mapId, x, y, facing]): Position => ({ mapId, x, y, facing }));

/** Turns a failed check into readable lines that name the file and the place. */
export function problemsOf(file: string, error: z.ZodError): string {
  return error.issues
    .map((issue) => `${file}: ${issue.path.join(' > ') || 'file'}: ${issue.message}`)
    .join('\n');
}
