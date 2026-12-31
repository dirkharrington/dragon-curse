import { parse } from 'yaml';
import { z } from 'zod';

import { compileSteps, type PlainLine, type Step } from '../../src/core/script/steps';
import type { Script } from '../../src/core/script/instructions';
import { DIRECTIONS, type Direction } from '../../src/core/world/direction';
import { conditions, position, problemsOf } from './shapes';

/** Words with a meaning of their own. Any other word before a colon is a speaker. */
const KEYWORDS = [
  ...['ask', 'if', 'set', 'clear', 'give', 'warp', 'sound', 'wait', 'face'],
  ...['gold', 'pay', 'take', 'rest', 'shrine', 'shop', 'forge', 'reforge', 'battle', 'join'],
  ...['chapter', 'music', 'walk', 'look', 'shake', 'flash', 'travel', 'spell', 'credits', 'learn'],
] as const;

const id = z.string().min(1);
/** More than nothing, and at most all of it. */
const part = z.number().gt(0).max(1);
const nested = z.lazy(() => z.array(stepShape).min(1));

const time = z.int().min(1);

/** A step that becomes one line as it is. */
const plain = (line: PlainLine): Step => ({ kind: 'line', line });

/** Part of a walk, such as `left` or `down 3`. */
const leg = z
  .string()
  .regex(new RegExp(`^(${DIRECTIONS.join('|')})( [1-9]| 1[0-9])?$`), 'must be a direction such as left or down 3')
  .transform((text): readonly Direction[] => {
    const [direction, count] = text.split(' ') as [Direction, string | undefined];
    return Array.from({ length: Number(count ?? 1) }, () => direction);
  });

const speech = z
  .record(z.string(), z.string().min(1))
  .refine(
    (step) =>
      Object.keys(step).length === 1 && !KEYWORDS.some((word) => Object.hasOwn(step, word)),
    { error: 'is not a step. Write "Speaker: words", or one of the keywords.' },
  )
  .transform((step): Step => {
    const [speaker, text] = Object.entries(step)[0] as [string, string];
    return { kind: 'say', speaker, text };
  });

const stepShape: z.ZodType<Step> = z.union([
  z
    .string()
    .min(1)
    .transform((text): Step => ({ kind: 'say', speaker: null, text })),
  z
    .strictObject({
      ask: z.string().min(1),
      by: id.optional(),
      options: z.array(z.strictObject({ label: id, when: conditions.optional(), then: nested })).min(2),
    })
    .transform(
      ({ ask, by, options }): Step => ({
        kind: 'ask',
        speaker: by ?? null,
        text: ask,
        options: options.map(({ label, when, then }) => ({
          label,
          ...(when === undefined ? {} : { when }),
          steps: then,
        })),
      }),
    ),
  z
    .strictObject({ if: conditions, then: nested, else: nested.optional() })
    .transform(
      (step): Step => ({ kind: 'if', when: step.if, then: step.then, otherwise: step.else ?? [] }),
    ),
  z.strictObject({ set: id }).transform((step): Step => ({ kind: 'set', flag: step.set, isSet: true })),
  z
    .strictObject({ clear: id })
    .transform((step): Step => ({ kind: 'set', flag: step.clear, isSet: false })),
  z
    .strictObject({ give: id, count: z.int().min(1).default(1), once: id.optional() })
    .transform(
      (step): Step => ({
        kind: 'give',
        itemId: step.give,
        count: step.count,
        once: step.once ?? null,
      }),
    ),
  z.strictObject({ warp: position }).transform((step): Step => ({ kind: 'warp', to: step.warp })),
  z.strictObject({ sound: id }).transform((step): Step => ({ kind: 'sound', soundId: step.sound })),
  z.strictObject({ wait: time }).transform((step): Step => ({ kind: 'wait', ms: step.wait })),
  z
    .strictObject({ face: z.tuple([id, z.enum(['up', 'down', 'left', 'right'])]) })
    .transform(
      (step): Step => ({ kind: 'face', actorId: step.face[0], direction: step.face[1] }),
    ),
  z.strictObject({ gold: z.int().min(1) }).transform((step): Step => ({ kind: 'gold', amount: step.gold })),
  z
    .strictObject({ pay: z.int().min(1), then: nested, else: nested })
    .transform(
      (step): Step => ({ kind: 'pay', amount: step.pay, then: step.then, otherwise: step.else }),
    ),
  z
    .strictObject({ take: id, count: z.int().min(1).default(1), then: nested, else: nested.optional() })
    .transform(
      (step): Step => ({
        kind: 'take',
        itemId: step.take,
        count: step.count,
        then: step.then,
        otherwise: step.else ?? [],
      }),
    ),
  z.strictObject({ forge: z.literal('open') }).transform(() => plain({ op: 'forge' })),
  z.strictObject({ travel: z.literal('open') }).transform(() => plain({ op: 'travel' })),
  z
    .strictObject({
      spell: z.string().regex(/^[A-Z]{2,}$/, 'must be a word in capital letters'),
      notes: z.array(id),
      hints: z.array(id).min(1),
    })
    .refine(({ spell, notes }) => spell.length === notes.length, { error: 'needs one note for every letter' })
    .transform(({ spell, notes, hints }) => plain({ op: 'spell', word: spell, notes, hints })),
  z.strictObject({ credits: z.literal('roll') }).transform(() => plain({ op: 'credits' })),
  z
    .strictObject({ reforge: z.tuple([id, id]) })
    .transform(({ reforge: [from, to] }) => plain({ op: 'reforge', from, to })),
  z.strictObject({ learn: z.int().min(1) }).transform((step) => plain({ op: 'learn', xp: step.learn })),
  z.strictObject({ join: id }).transform(({ join }) => plain({ op: 'join', heroId: join })),
  z
    .strictObject({ chapter: z.int().min(1).max(7) })
    .transform(({ chapter }) => plain({ op: 'chapter', chapter })),
  z
    .strictObject({ music: id })
    .transform(({ music }) => plain({ op: 'music', songId: music === 'none' ? null : music })),
  z
    .strictObject({ walk: z.tuple([id], leg) })
    .transform(({ walk: [actorId, ...way] }) => plain({ op: 'walk', actorId, way: way.flat() })),
  z
    .strictObject({ look: z.union([z.literal('hero').transform((): readonly Direction[] => []), leg]) })
    .transform((step) => plain({ op: 'look', way: step.look })),
  z.strictObject({ shake: time }).transform((step) => plain({ op: 'shake', ms: step.shake })),
  z.strictObject({ flash: time }).transform((step) => plain({ op: 'flash', ms: step.flash })),
  z.strictObject({ rest: z.literal('everyone') }).transform((): Step => ({ kind: 'rest' })),
  z.strictObject({ shrine: z.literal('here') }).transform((): Step => ({ kind: 'shrine' })),
  z.strictObject({ shop: id }).transform((step): Step => ({ kind: 'shop', shopId: step.shop })),
  z
    .strictObject({
      battle: z.array(id).min(1).max(6),
      background: id,
      rounds: z.int().min(1).optional(),
      music: id.optional(),
      helper: z
        .strictObject({ enemy: id, side: z.enum(['party', 'foes']), every: z.int().min(1), nears: id })
        .transform(({ enemy, ...helper }) => ({ enemyId: enemy, ...helper }))
        .optional(),
      more: z.array(z.array(id).min(1).max(6)).min(1).optional(),
      share: z.strictObject({ health: part, blows: part }).optional(),
      then: nested.optional(),
      else: nested.optional(),
    })
    .refine((step) => (step.then === undefined) === (step.else === undefined), {
      error: 'needs a way on for whoever wins, and one for whoever loses',
    })
    .refine((step) => step.then !== undefined || (step.more ?? step.share) === undefined, {
      error: 'can only have more foes, or weaker ones, if it costs nothing',
    })
    .transform(
      ({ battle, background, rounds, music, helper, more, share, then, else: otherwise }): Step => ({
        kind: 'battle',
        foes: battle,
        background,
        rounds: rounds ?? null,
        ...(music === undefined ? {} : { music }),
        ...(helper === undefined ? {} : { helper }),
        ...(more === undefined ? {} : { more }),
        ...(share === undefined ? {} : { share }),
        ...(then === undefined || otherwise === undefined ? {} : { ways: { then, otherwise } }),
      }),
    ),
  speech,
]);

const fileShape = z.record(id, z.array(stepShape).min(1));

/** Reads a file of scripts. Throws with the file name and the place of each mistake. */
export function parseScripts(file: string, text: string): Record<string, Script> {
  const result = fileShape.safeParse(parse(text));
  if (!result.success) {
    throw new Error(problemsOf(file, result.error));
  }
  return Object.fromEntries(
    Object.entries(result.data).map(([scriptId, steps]) => [scriptId, compileSteps(steps)]),
  );
}
