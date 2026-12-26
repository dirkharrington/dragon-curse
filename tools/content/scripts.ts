import { parse } from 'yaml';
import { z } from 'zod';

import { compileSteps, type Step } from '../../src/core/script/steps';
import type { Script } from '../../src/core/script/instructions';
import { conditions, position, problemsOf } from './shapes';

/** Words with a meaning of their own. Any other word before a colon is a speaker. */
const KEYWORDS = [
  ...['ask', 'if', 'set', 'clear', 'give', 'warp', 'sound', 'wait', 'face'],
  ...['gold', 'pay', 'rest', 'shrine', 'shop', 'battle'],
] as const;

const id = z.string().min(1);
const nested = z.lazy(() => z.array(stepShape).min(1));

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
      options: z.array(z.strictObject({ label: id, then: nested })).min(2),
    })
    .transform(
      ({ ask, by, options }): Step => ({
        kind: 'ask',
        speaker: by ?? null,
        text: ask,
        options: options.map(({ label, then }) => ({ label, steps: then })),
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
  z.strictObject({ wait: z.int().min(1) }).transform((step): Step => ({ kind: 'wait', ms: step.wait })),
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
  z.strictObject({ rest: z.literal('everyone') }).transform((): Step => ({ kind: 'rest' })),
  z.strictObject({ shrine: z.literal('here') }).transform((): Step => ({ kind: 'shrine' })),
  z.strictObject({ shop: id }).transform((step): Step => ({ kind: 'shop', shopId: step.shop })),
  z
    .strictObject({ battle: z.array(id).min(1).max(6), background: id })
    .transform((step): Step => ({ kind: 'battle', foes: step.battle, background: step.background })),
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
