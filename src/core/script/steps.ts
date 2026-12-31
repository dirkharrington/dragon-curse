import type { Helper, Share } from '../battle/battle';
import type { Condition } from '../state/conditions';
import type { Direction } from '../world/direction';
import type { Position } from '../world/map';
import type { AskOption, Instruction, Script } from './instructions';

/** Lines that are the same whether or not a script is compiled. */
export type PlainLine = Extract<
  Instruction,
  { readonly op: 'learn' | 'join' | 'forge' | 'travel' | 'spell' | 'credits' | 'reforge' | 'chapter' | 'music' | 'walk' | 'look' | 'shake' | 'flash' }
>;

/** One answer as it is written, with everything that comes of it. */
export interface StepOption {
  readonly label: string;
  readonly when?: readonly Condition[];
  readonly steps: readonly Step[];
}

/** One step of a script as it is written, with choices and branches nested. */
export type Step =
  | { readonly kind: 'say'; readonly speaker: string | null; readonly text: string }
  | {
      readonly kind: 'ask';
      readonly speaker: string | null;
      readonly text: string;
      readonly options: readonly StepOption[];
    }
  | {
      readonly kind: 'if';
      readonly when: readonly Condition[];
      readonly then: readonly Step[];
      readonly otherwise: readonly Step[];
    }
  | { readonly kind: 'set'; readonly flag: string; readonly isSet: boolean }
  | {
      readonly kind: 'give';
      readonly itemId: string;
      readonly count: number;
      readonly once: string | null;
    }
  | { readonly kind: 'warp'; readonly to: Position }
  | { readonly kind: 'sound'; readonly soundId: string }
  | { readonly kind: 'wait'; readonly ms: number }
  | { readonly kind: 'face'; readonly actorId: string; readonly direction: Direction }
  | { readonly kind: 'gold'; readonly amount: number }
  | {
      readonly kind: 'pay';
      readonly amount: number;
      readonly then: readonly Step[];
      readonly otherwise: readonly Step[];
    }
  | {
      readonly kind: 'take';
      readonly itemId: string;
      readonly count: number;
      readonly then: readonly Step[];
      readonly otherwise: readonly Step[];
    }
  | { readonly kind: 'line'; readonly line: PlainLine }
  | { readonly kind: 'rest' }
  | { readonly kind: 'shrine' }
  | { readonly kind: 'shop'; readonly shopId: string }
  | {
      readonly kind: 'battle';
      readonly foes: readonly string[];
      readonly background: string;
      readonly rounds: number | null;
      readonly helper?: Helper;
      readonly music?: string;
      readonly more?: readonly (readonly string[])[];
      readonly share?: Share;
      /** With two ways to go on, the battle costs nothing. */
      readonly ways?: { readonly then: readonly Step[]; readonly otherwise: readonly Step[] };
    };

/** Flattens nested steps into a list of lines with jumps between them. */
export function compileSteps(steps: readonly Step[]): Script {
  const lines: Instruction[] = [];

  const reserve = (): number => {
    lines.push({ op: 'jump', target: -1 });
    return lines.length - 1;
  };

  /** One way or the other: `test` makes the line that decides, given where the other way starts. */
  const fork = (
    test: (otherwise: number) => Instruction,
    then: readonly Step[],
    otherwise: readonly Step[],
  ): void => {
    const testLine = reserve();
    then.forEach(emit);
    const exit = otherwise.length > 0 ? reserve() : null;
    lines[testLine] = test(lines.length);
    if (exit !== null) {
      otherwise.forEach(emit);
      lines[exit] = { op: 'jump', target: lines.length };
    }
  };

  const emit = (step: Step): void => {
    switch (step.kind) {
      case 'say':
        lines.push({ op: 'say', speaker: step.speaker, text: step.text });
        break;
      case 'ask': {
        const askLine = reserve();
        const options: AskOption[] = [];
        const exits: number[] = [];
        for (const { steps: chosen, ...option } of step.options) {
          options.push({ ...option, target: lines.length });
          chosen.forEach(emit);
          exits.push(reserve());
        }
        lines[askLine] = { op: 'ask', speaker: step.speaker, text: step.text, options };
        for (const exit of exits) {
          lines[exit] = { op: 'jump', target: lines.length };
        }
        break;
      }
      case 'if':
        fork((target) => ({ op: 'unless', when: step.when, target }), step.then, step.otherwise);
        break;
      case 'pay':
        fork((target) => ({ op: 'pay', amount: step.amount, target }), step.then, step.otherwise);
        break;
      case 'take': {
        const { itemId, count } = step;
        fork((target) => ({ op: 'take', itemId, count, target }), step.then, step.otherwise);
        break;
      }
      case 'line':
        lines.push(step.line);
        break;
      case 'set':
        lines.push({ op: 'set', flag: step.flag, isSet: step.isSet });
        break;
      case 'give':
        lines.push({ op: 'give', itemId: step.itemId, count: step.count, once: step.once });
        break;
      case 'warp':
        lines.push({ op: 'warp', to: step.to });
        break;
      case 'sound':
        lines.push({ op: 'sound', soundId: step.soundId });
        break;
      case 'wait':
        lines.push({ op: 'wait', ms: step.ms });
        break;
      case 'face':
        lines.push({ op: 'face', actorId: step.actorId, direction: step.direction });
        break;
      case 'gold':
        lines.push({ op: 'gold', amount: step.amount });
        break;
      case 'rest':
      case 'shrine':
        lines.push({ op: step.kind });
        break;
      case 'shop':
        lines.push({ op: 'shop', shopId: step.shopId });
        break;
      case 'battle': {
        const { kind: op, ways, ...battle } = step;
        if (ways === undefined) {
          lines.push({ op, ...battle });
        } else {
          fork((otherwise) => ({ op, ...battle, trial: { otherwise } }), ways.then, ways.otherwise);
        }
        break;
      }
    }
  };

  steps.forEach(emit);
  return lines;
}
