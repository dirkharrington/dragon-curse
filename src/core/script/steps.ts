import type { Condition } from '../state/conditions';
import type { Direction } from '../world/direction';
import type { Position } from '../world/map';
import type { AskOption, Instruction, Script } from './instructions';

/** One step of a script as it is written, with choices and branches nested. */
export type Step =
  | { readonly kind: 'say'; readonly speaker: string | null; readonly text: string }
  | {
      readonly kind: 'ask';
      readonly speaker: string | null;
      readonly text: string;
      readonly options: readonly { readonly label: string; readonly steps: readonly Step[] }[];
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
  | { readonly kind: 'face'; readonly actorId: string; readonly direction: Direction };

/** Flattens nested steps into a list of lines with jumps between them. */
export function compileSteps(steps: readonly Step[]): Script {
  const lines: Instruction[] = [];

  const reserve = (): number => {
    lines.push({ op: 'jump', target: -1 });
    return lines.length - 1;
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
        for (const option of step.options) {
          options.push({ label: option.label, target: lines.length });
          option.steps.forEach(emit);
          exits.push(reserve());
        }
        lines[askLine] = { op: 'ask', speaker: step.speaker, text: step.text, options };
        for (const exit of exits) {
          lines[exit] = { op: 'jump', target: lines.length };
        }
        break;
      }
      case 'if': {
        const testLine = reserve();
        step.then.forEach(emit);
        const exit = step.otherwise.length > 0 ? reserve() : null;
        lines[testLine] = { op: 'unless', when: step.when, target: lines.length };
        if (exit !== null) {
          step.otherwise.forEach(emit);
          lines[exit] = { op: 'jump', target: lines.length };
        }
        break;
      }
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
    }
  };

  steps.forEach(emit);
  return lines;
}
